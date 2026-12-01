
import { pool } from '../config/database.js';

// Valida IDs positivos
function validarId(id) {
    return /^[1-9]\d*$/.test(id);
}

// Valida a data no formato AAAA-MM-DD
function validarData(data) {
    if (data === undefined || data === null) {
        return true;
    }

    if (
        typeof data !== 'string' ||
        !/^\d{4}-\d{2}-\d{2}$/.test(data)
    ) {
        return false;
    }

    const [ano, mes, dia] = data.split('-').map(Number);
    const dataTeste = new Date(Date.UTC(ano, mes - 1, dia));

    return (
        dataTeste.getUTCFullYear() === ano &&
        dataTeste.getUTCMonth() === mes - 1 &&
        dataTeste.getUTCDate() === dia
    );
}

// Valida os dados da movimentação
function validarMovimentacao(body) {
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
        return { erro: 'Envie um objeto JSON válido.' };
    }

    const { id_produto, tipo, quantidade, data } = body;

    if (!validarId(String(id_produto ?? ''))) {
        return { erro: 'Informe um ID de produto válido.' };
    }

    if (!['entrada', 'saida'].includes(tipo)) {
        return {
            erro: 'O tipo deve ser entrada ou saida.'
        };
    }

    if (
        !Number.isSafeInteger(quantidade) ||
        quantidade <= 0
    ) {
        return {
            erro: 'A quantidade deve ser um inteiro maior que zero.'
        };
    }

    if (!validarData(data)) {
        return {
            erro: 'A data deve ser válida e estar no formato AAAA-MM-DD.'
        };
    }

    return {
        dados: {
            id_produto,
            tipo,
            quantidade,
            data: data ?? null
        }
    };
}

// POST: Registrar movimentação
export async function registrarMovimentacao(req, res) {
    const validacao = validarMovimentacao(req.body);

    if (validacao.erro) {
        return res.status(400).json({
            status: 'erro',
            mensagem: validacao.erro
        });
    }

    const {
        id_produto,
        tipo,
        quantidade,
        data
    } = validacao.dados;

    const client = await pool.connect();

    try {
        // Inicia uma transação
        await client.query('BEGIN');

        // Bloqueia o produto durante a movimentação
        const produto = await client.query(
            `SELECT id_produto, nome, quantidade_estoque
             FROM public.produtos
             WHERE id_produto = $1
             FOR UPDATE`,
            [id_produto]
        );

        if (produto.rowCount === 0) {
            await client.query('ROLLBACK');

            return res.status(404).json({
                status: 'erro',
                mensagem: 'Produto não encontrado.'
            });
        }

        const estoqueAtual = BigInt(
            produto.rows[0].quantidade_estoque
        );

        const quantidadeMovimentada = BigInt(quantidade);

        let novoEstoque;

        // Calcula a nova quantidade
        if (tipo === 'entrada') {
            novoEstoque = estoqueAtual + quantidadeMovimentada;
        } else {
            if (quantidadeMovimentada > estoqueAtual) {
                await client.query('ROLLBACK');

                return res.status(400).json({
                    status: 'erro',
                    mensagem: 'Estoque insuficiente para realizar esta saída.',
                    estoqueDisponivel: estoqueAtual.toString()
                });
            }

            novoEstoque = estoqueAtual - quantidadeMovimentada;
        }

        // Verifica o limite do BIGINT do PostgreSQL
        const limiteBigint = 9223372036854775807n;

        if (novoEstoque > limiteBigint) {
            await client.query('ROLLBACK');

            return res.status(400).json({
                status: 'erro',
                mensagem: 'A quantidade ultrapassa o limite permitido.'
            });
        }

        // Atualiza o estoque do produto
        await client.query(
            `UPDATE public.produtos
             SET quantidade_estoque = $1
             WHERE id_produto = $2`,
            [novoEstoque.toString(), id_produto]
        );

        // Registra a movimentação
        const movimentacao = await client.query(
            `INSERT INTO public.movimentacoes
                (id_produto, tipo, quantidade, data)
             VALUES ($1, $2, $3, COALESCE($4::date, CURRENT_DATE))
             RETURNING
                id_movimentacao,
                id_produto,
                tipo,
                quantidade,
                data`,
            [id_produto, tipo, quantidade, data]
        );

        // Confirma as duas operações
        await client.query('COMMIT');

        return res.status(201).json({
            status: 'sucesso',
            mensagem: 'Movimentação registrada com sucesso.',
            dados: {
                movimentacao: movimentacao.rows[0],
                estoque_anterior: estoqueAtual.toString(),
                estoque_atualizado: novoEstoque.toString()
            }
        });

    } catch (error) {
        await client.query('ROLLBACK').catch(() => {});

        console.error('Erro ao registrar movimentação:', error);

        if (error.code === '23514') {
            return res.status(400).json({
                status: 'erro',
                mensagem: 'A movimentação viola uma regra de validação.'
            });
        }

        if (error.code === '23503') {
            return res.status(404).json({
                status: 'erro',
                mensagem: 'Produto não encontrado.'
            });
        }

        if (error.code === '22003' || error.code === '22007') {
            return res.status(400).json({
                status: 'erro',
                mensagem: 'Valor numérico ou data inválida.'
            });
        }

        return res.status(500).json({
            status: 'erro',
            mensagem: 'Erro interno ao registrar movimentação.'
        });

    } finally {
        // Libera a conexão para reutilização
        client.release();
    }
}

// GET: Listar todas as movimentações
export async function listarMovimentacoes(req, res) {
    try {
        const resultado = await pool.query(`
            SELECT
                m.id_movimentacao,
                m.id_produto,
                p.nome AS produto,
                m.tipo,
                m.quantidade,
                m.data
            FROM public.movimentacoes m
            INNER JOIN public.produtos p
                ON m.id_produto = p.id_produto
            ORDER BY m.data DESC, m.id_movimentacao DESC
        `);

        return res.status(200).json({
            status: 'sucesso',
            total: resultado.rowCount,
            dados: resultado.rows
        });

    } catch (error) {
        console.error('Erro ao listar movimentações:', error);

        return res.status(500).json({
            status: 'erro',
            mensagem: 'Erro ao listar movimentações.'
        });
    }
}

// GET: Histórico de movimentações de um produto
export async function listarMovimentacoesProduto(req, res) {
    const { id } = req.params;

    if (!validarId(id)) {
        return res.status(400).json({
            status: 'erro',
            mensagem: 'ID de produto inválido.'
        });
    }

    try {
        const produto = await pool.query(
            `SELECT id_produto, nome
             FROM public.produtos
             WHERE id_produto = $1`,
            [id]
        );

        if (produto.rowCount === 0) {
            return res.status(404).json({
                status: 'erro',
                mensagem: 'Produto não encontrado.'
            });
        }

        const resultado = await pool.query(`
            SELECT
                id_movimentacao,
                id_produto,
                tipo,
                quantidade,
                data
            FROM public.movimentacoes
            WHERE id_produto = $1
            ORDER BY data DESC, id_movimentacao DESC
        `, [id]);

        return res.status(200).json({
            status: 'sucesso',
            produto: produto.rows[0],
            total: resultado.rowCount,
            dados: resultado.rows
        });

    } catch (error) {
        console.error('Erro ao consultar histórico:', error);

        return res.status(500).json({
            status: 'erro',
            mensagem: 'Erro ao consultar histórico de movimentações.'
        });
    }
}
