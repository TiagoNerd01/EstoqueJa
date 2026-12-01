import express from 'express';
import 'dotenv/config';
import { pool } from './config/database.js';
import categoriaRoutes from './routes/categoriaRoutes.js';
import produtoRoutes from './routes/produtoRoutes.js';
import movimentacaoRoutes from './routes/movimentacaoRoutes.js';
import path from 'node:path';
import { fileURLToPath } from 'node:url';


//starta o express
const app = express();

//permite json nas requisicoes
app.use(express.json());
//registra as rotas de categorias
app.use('/api/categorias', categoriaRoutes);
//rotas de produtos
app.use('/api/produtos', produtoRoutes);
//rotas de movimentacoes
app.use('/api/movimentacoes', movimentacaoRoutes);
//criei uma rota para verificar se a API esta funcionando
app.get('/api/health', (req, res) => {
    res.status(200).json({
        status: 'sucesso',
        mensagem: 'EstoqueJá API esta positivo e operante'
    });
});
//Rota para ver se a conexao com o PostegreSQL esta funcionando
app.get('/api/health/db', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                current_database() AS database,
                current_user AS usuario,
                (
                    SELECT COUNT(*)
                    FROM information_schema.tables
                    WHERE table_schema = 'public'
                    AND table_type = 'BASE TABLE'
                ) AS quantidade_tabelas;
            `);
            res.status(200).json({
                status: 'sucesso',
                mensagem: 'Tudo tranquilo com a conexao ao banco de dados',
                database: result.rows[0]
            });
    } catch (error) {
    console.error('ERRO NO BANCO:');
    console.error('Mensagem:', error.message);
    console.error('Código:', error.code);

    res.status(500).json({
        status: 'error',
        message: 'Não foi possível conectar ao banco de dados.'
    });
}
});
const __dirname = path.dirname(fileURLToPath(import.meta.url));
//arquivos da interface disponiveis
app.use(express.static(path.join(__dirname, '../public')));
//inicia o servidor
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`EstoqueJá rodando em http://localhost:${PORT}`);
});
