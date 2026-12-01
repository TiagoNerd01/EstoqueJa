import { pool } from '../config/database.js'

//valida Ids positivos
function validarId(id) {
    return /^[1-9]\d*$/.test(id);
}
// validar os dados de um produto
function validarProduto(body) {
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
        return { erro: 'envie um objeto JSON valido.' };
    }

    const nome = typeof body.nome === 'string' ? body.nome.trim() : '';

    const { preco, quantidade_estoque, id_categoria } = body;

    const estoque_minimo = body.estoque_minimo ?? 0;

    if (!nome) {
        return { erro: 'O nome do produto é obrigatório.' }
    }

    if (!Number.isSafeInteger(quantidade_estoque) || quantidade_estoque < 0) {
        return { erro: 'O estoque minimo deve ser um numero inteiro não negativo'};
    }

    if (!validarId(String(id_categoria ?? ''))) {
        return { erro: 'informe um id de categoria valido.'};
    }
    if ( typeof preco !== 'number' || !Number.isFinite(preco) || preco < 0) {
    return {
        erro: 'O preço deve ser um número válido e não negativo.'
    };
}

    return {
        dados: {
            nome, preco, quantidade_estoque, estoque_minimo, id_categoria
        }
    };
}

// verifica se a categoria ao qual o produto esta vinculado existe
async function categoriaExiste(id_categoria) {
    const resultado = await pool.query(
        `SELECT id_categoria FROM public.categorias WHERE id_categoria = $1`, [id_categoria]
    );
    return resultado.rowCount > 0;
}

// Listar todos os produtos
export async function listarProdutos(req, res) {
    try {
        const { estoqueBaixo } = req.query;
        if (estoqueBaixo !== undefined && !['true', 'false'].includes(estoqueBaixo) )
     {
        return res.status(400).json({
            status: 'erro',
            mensagem: 'O filtro estoqueBaixo deve ser true ou false'
        });
    }
    let filtro = '';
    if (estoqueBaixo === 'true'){
        filtro = `WHERE p.quantidade_estoque < COALESCE(p.estoque_minimo, 0)`;
    }
    else if (estoqueBaixo === 'false') {
        filtro = `WHERE p.quantidade_estoque >= COALESCE(p.estoque_minimo, 0)`;
    }
    const resultado = await pool.query(`
        SELECT p.id_produto, p.nome, p.preco, p.quantidade_estoque, COALESCE(p.estoque_minimo, 0) AS estoque_minimo, p.id_categoria, c.nome AS categoria FROM public.produtos p LEFT JOIN public.categorias c ON p.id_categoria = c.id_categoria ${filtro} ORDER BY p.id_produto ASC
        `);
        return res.status(200).json({
            status: 'sucesso',
            total: resultado.rowCount,
            dados: resultado.rows
        });
    } catch (error) {
        console.error('Erro ao listar produtos', error);
        return res.status(500).json({
            status: 'erro',
            mensagem: 'Erro ao listar produtos'
        });
    }
}

// buscar produtos por id
export async function buscarProdutoPorID(req, res) {
    const {id} = req.params;
    if (!validarId(id)) {
        return res.status(400).json({
            status: 'erro',
            mensagem: 'ID inválido'
        });
    }
    try {
        const resultado = await pool.query(
            `SELECT p.id_produto, p.nome, p.preco, p.quantidade_estoque, COALESCE(p.estoque_minimo, 0) AS estoque_minimo, p.id_categoria, c.nome AS categoria FROM public.produtos p LEFT JOIN public.categorias c ON p.id_categoria = c.id_categoria WHERE p.id_produto = $1`, [id]
        );
        if (resultado.rowCount === 0) {
            return res.status(404).json({
                status: 'erro',
                mensagem: 'Produto não encontrado'
            });
        }
        return res.status(200).json({
            status: 'sucesso',
            data: resultado.rows[0]
        });
    } catch (error) {
        console.error('Erro ao buscar produtos: ', error);
        return res.status(500).json({
            status: 'Erro',
            mensagem: 'Erro ao buscar produto'
        });
    }
}
// POST: Cadastrar produto
export async function cadastrarProduto(req, res) {
    const validacao = validarProduto(req.body);

    if (validacao.erro) {
        return res.status(400).json({
            status: 'erro',
            mensagem: validacao.erro
        });
    }

    const {
        nome,
        preco,
        quantidade_estoque,
        estoque_minimo,
        id_categoria
    } = validacao.dados;

    try {
        const existe = await categoriaExiste(id_categoria);

        if (!existe) {
            return res.status(404).json({
                status: 'erro',
                mensagem: 'Categoria não encontrada.'
            });
        }

        const resultado = await pool.query(`
            INSERT INTO public.produtos
                (nome, preco, quantidade_estoque,
                 estoque_minimo, id_categoria)
            VALUES ($1, $2, $3, $4, $5)
            RETURNING
                id_produto, nome, preco,
                quantidade_estoque, estoque_minimo, id_categoria
        `, [
            nome,
            preco,
            quantidade_estoque,
            estoque_minimo,
            id_categoria
        ]);

        return res.status(201).json({
            status: 'sucesso',
            mensagem: 'Produto cadastrado com sucesso.',
            dados: resultado.rows[0]
        });

    } catch (error) {
    console.error('Erro ao cadastrar produto:', error);

    // Violação de CHECK do PostgreSQL
    if (error.code === '23514') {
        return res.status(400).json({
            status: 'error',
            message: 'Os dados informados violam uma regra de validação.'
        });
    }

    // Violação de chave estrangeira
    if (error.code === '23503') {
        return res.status(400).json({
            status: 'error',
            message: 'A categoria informada não é válida.'
        });
    }

    return res.status(500).json({
        status: 'error',
        message: 'Erro interno ao cadastrar produto.'
    });
}
}

// PUT: Atualizar produto
export async function atualizarProduto(req, res) {
    const { id } = req.params;

    if (!validarId(id)) {
        return res.status(400).json({
            status: 'erro',
            mensagem: 'ID inválido.'
        });
    }

    const validacao = validarProduto(req.body);

    if (validacao.erro) {
        return res.status(400).json({
            status: 'erro',
            mensagem: validacao.erro
        });
    }

    const {
        nome,
        preco,
        quantidade_estoque,
        estoque_minimo,
        id_categoria
    } = validacao.dados;

    try {
        const existeCategoria = await categoriaExiste(id_categoria);

        if (!existeCategoria) {
            return res.status(404).json({
                status: 'erro',
                mensagem: 'Categoria não encontrada.'
            });
        }

        const resultado = await pool.query(`
            UPDATE public.produtos
            SET
                nome = $1,
                preco = $2,
                quantidade_estoque = $3,
                estoque_minimo = $4,
                id_categoria = $5
            WHERE id_produto = $6
            RETURNING
                id_produto, nome, preco,
                quantidade_estoque, estoque_minimo, id_categoria
        `, [
            nome,
            preco,
            quantidade_estoque,
            estoque_minimo,
            id_categoria,
            id
        ]);

        if (resultado.rowCount === 0) {
            return res.status(404).json({
                status: 'erro',
                mensagem: 'Produto não encontrado.'
            });
        }

        return res.status(200).json({
            status: 'sucesso',
            mensagem: 'Produto atualizado com sucesso.',
            dados: resultado.rows[0]
        });

    } catch (error) {
    console.error('Erro ao atualizar produto:', error);

    // Violação de CHECK do PostgreSQL
    if (error.code === '23514') {
        return res.status(400).json({
            status: 'erro',
            mensagem: 'Os dados informados violam uma regra de validação.'
        });
    }

    // Violação de chave estrangeira
    if (error.code === '23503') {
        return res.status(400).json({
            status: 'erro',
            mensagem: 'A categoria informada não é válida.'
        });
    }

    return res.status(500).json({
        status: 'erro',
        mensagem: 'Erro interno ao cadastrar produto.'
    });
    }
}

// DELETE: Excluir produto
export async function excluirProduto(req, res) {
    const { id } = req.params;

    if (!validarId(id)) {
        return res.status(400).json({
            status: 'erro',
            mensagem: 'ID inválido.'
        });
    }

    try {
        const resultado = await pool.query(
            `DELETE FROM public.produtos
             WHERE id_produto = $1`,
            [id]
        );

        if (resultado.rowCount === 0) {
            return res.status(404).json({
                status: 'erro',
                mensagem: 'Produto não encontrado.'
            });
        }

        return res.status(204).send();

    } catch (error) {
        console.error('Erro ao excluir produto:', error);

        if (error.code === '23503') {
            return res.status(409).json({
                status: 'erro',
                mensagem: 'Não é possível excluir um produto que possui movimentações vinculadas.'
            });
        }

        return res.status(500).json({
            status: 'erro',
            mensagem: 'Erro ao excluir produto.'
        });
    }
}
