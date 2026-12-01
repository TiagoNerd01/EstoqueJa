import { pool } from '../config/database.js';

//funcao para validar se o ID recebido e um inteiro positivo
function validarId(id) {
    return /^[1-9]\d*$/.test(id);
};
// valida os dados recebidos por uma categoria
function validarCategoria(body) {
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
        return {erro: 'Envie um objeto JSON válido.'};
    }

    const nome = typeof body.nome === 'string' ? body.nome.trim() : '';
    if (!nome) {
        return {erro: 'O nome da categoria é obrigatório e deve ser uma string não vazia.'};
    }
    if (
        body.descricao !== undefined &&
        body.descricao !== null &&
        typeof body.descricao !== 'string'

    ) {
        return {erro: 'A descrição da categoria deve ser um texto'}
    }
    const descricao = body.descricao?.trim() || null;

    return {
        dados: {nome, descricao}
    };
};

//ao usar id_categoria = $1, o valor de id é passado separadamente, oq proteje contra consultas de SQL injection (IA que me ensinou :>)

//Listar todas as categorias
export async function listarCategorias(req, res) {
    try {
        const resultado = await pool.query(`SELECT id_categoria, nome, descricao FROM public.categorias ORDER BY id_categoria ASC`);
        return res.status(200).json({
            status: 'sucesso',
            dados: resultado.rows
        });
    } catch (error) {
        console.error('Erro ao listar categorias: ', error);
        return res.status(500).json({
            status: 'erro',
            mensagem: 'Não foi possível listar as categorias.'
        });
    }
};
//Buscar categorias por ID
export async function buscarCategoriaPorId(req, res) {
    const { id } = req.params;
    if (!validarId(id)) {
        return res.status(400).json({
            status: 'erro',
            mensagem: 'ID inválido. O ID deve ser um número inteiro positivo'
        });
    }
    try {
        const resultado = await pool.query(`SELECT id_categoria, nome, descricao FROM public.categorias WHERE id_categoria = $1`, [id]);
        if (resultado.rowCount === 0) {
            return res.status(404).json({
                status: 'erro',
                mensagem: 'Categoria não encontrada.'
            });
    }
    return res.status(200).json({
        status: 'sucesso',
        dados: resultado.rows[0]
    });
    } catch (error) {
        console.error('Erro ao buscar categoria por ID: ', error);
        return res.status(500).json({
            status: 'erro',
            mensagem: 'Não foi possível buscar a categoria.'
        });
    }
};
//Cadastrar nova categoria
export async function cadastrarCategoria(req, res) {
    const validacao = validarCategoria(req.body);
    if (validacao.erro) {
        return res.status(400).json({
            status: 'erro',
            mensagem: validacao.erro
        });
    }

    const { nome, descricao } = validacao.dados;
    try {
        const resultado = await pool.query(`INSERT INTO public.categorias (nome, descricao) VALUES ($1, $2) RETURNING id_categoria, nome, descricao`, [nome, descricao]);
        return res.status(201).json({
            status: 'sucesso',
            mensagem: 'Categoria cadastrada com sucesso.',
            dados: resultado.rows[0]
        });

    } catch (error) {
        console.error('Erro ao cadastrar categoria: ', error);
        if (error.code === '23505') {
            return res.status(409).json({
                status: 'erro',
                mensagem: 'Já existe uma categoria com esses dados'
            });
        }
        return res.status(500).json({
            status: 'error',
            mensagem: 'Erro ao cadastrar categoria'
        });
    }
};
//Atualizar categoria existente
export async function atualizarCategoria(req, res) {
    const {id} = req.params;
    if (!validarId(id)) {
        return res.status(400).json({
            status: 'error',
            mensagem: 'ID invalido'
        });
    }
    const validacao = validarCategoria(req.body);
    if (validacao.erro) {
        return res.status(400).json({
            status: 'erro',
            mensagem: validacao.erro
        });
    }
    const {nome, descricao} = validacao.dados;
    try {
        const resultado = await pool.query(`UPDATE public.categorias SET nome = $1, descricao = $2 WHERE id_categoria = $3 RETURNING id_categoria, nome, descricao`, [nome, descricao, id]);
        if (resultado.rowCount === 0) {
            return res.status(404).json({
                status: 'error',
                mensagem: 'Categoria não encontrada'
            });
        }
        return res.status(200).json({
            status: 'sucesso',
            mensagem: 'Categoria atualizada com sucesso',
            data: resultado.rows[0]
        });
    } catch (error) {
        console.error('Erro ao atualizar categoria', error);
        return res.status(500).json({
            status: 'erro',
            mensagem: 'Erro ao atualizar categoria.'
        });
    }
};
//Exclui uma categoria
export async function excluirCategoria(req, res) {
    const {id} = req.params;
    if (!validarId(id)){
        return res.status(400).json({
            status: 'erro',
            mensagem: 'ID inválida'
        });
    }
    try {
        const resultado = await pool.query(`DELETE FROM public.categorias WHERE id_categoria = $1`, [id]);
        if (resultado.rowCount === 0) {
            return res.status(404).json({
                status: 'erro',
                mensagem: 'categoria não encontrada'
            });
        }
        return res.status(204).send();
    } catch (error) {
        console.error('Erro ao excluir categoria', error);
        //Caso tenha violacao de chave estrangeira
        if (error.code === '23503'){
            return res.status(409).json({
                status: 'erro',
                mensagem: 'Não é possível excluir uma categoria com produtos vinculados a ela'
            });
        }
        return res.status(500).json({
            status: 'erro',
            mensagem: 'Erro ao excluir categoria'
        })
    }
}