import pg from 'pg';
import 'dotenv/config';
import { readFileSync } from 'node:fs';
//Pool gerencia as conexoes com o banco, e fornecido pelo pacote pg
const { Pool } = pg;

//Carrega o certificado oficial do supabase
const ca = readFileSync(
    new URL('../../certs/prod-ca-2021.crt', import.meta.url),
    'utf8'
);

//cria o conjunto de conexoes com o PostgreSQL
export const pool = new Pool({
    //connectionString recebe as credenciais do supabase
    connectionString: process.env.DATABASE_URL,
    ssl: {
        ca: ca,
        rejectUnauthorized: true
    },
    //bota um limite de 5 conexoes simultaneas
    max: 5,
    //Define um tempo maximo para ter uma conexao em milissegundos, fornecida pelo pg
    connectionTimeoutMillis: 10000,
    //Define um tempo maximo de inatividade em milissegundos, fornecida pelo pg
    idleTimeoutMillis: 30000
});
//Erros inexperados na conexao
pool.on('error', (error) => {
    console.error('Erro inesperado no PostgreSQL: ', error.message);
});

console.log('Configuração do banco de dados Carregada.')