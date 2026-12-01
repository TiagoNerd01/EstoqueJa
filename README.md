# EstoqueJá - Sistema de Controle de Estoque

Sistema web de controle de estoque desenvolvido como projeto acadêmico da OAT2 da disciplina **Desenvolvimento de APIs**. A aplicação permite organizar categorias e produtos, acompanhar a quantidade disponível e registrar movimentações de entrada e saída.

O back-end foi desenvolvido com Node.js e Express, utilizando uma API REST integrada a um banco de dados PostgreSQL hospedado no Supabase. O front-end consome a API com `fetch` e atualiza a interface por meio do DOM.

> **Observação:** os IDs e valores dos exemplos deste documento são ilustrativos. Para executar o projeto, utilize as credenciais do seu próprio projeto Supabase.

## Funcionalidades

- Cadastro, consulta, edição e remoção de categorias.
- Cadastro, consulta, edição e remoção de produtos.
- Associação de produtos às respectivas categorias.
- Controle de preço, quantidade em estoque e estoque mínimo.
- Registro e consulta de movimentações de entrada e saída.
- Atualização automática do estoque após o registro de uma movimentação.
- Consulta de produtos abaixo do estoque mínimo.
- Consulta do histórico de movimentações de um produto.
- Interface web para visualizar e administrar os dados.

## Tecnologias utilizadas

| Camada | Tecnologias |
|---|---|
| Back-end | Node.js, Express.js |
| Banco de dados | PostgreSQL (Supabase) |
| Acesso ao banco | `pg` (node-postgres) |
| Variáveis de ambiente | `dotenv` |
| Front-end | HTML, CSS e JavaScript |
| Comunicação | API REST, JSON e `fetch` |

## Estrutura do projeto

```text
EstoqueJa/
├── src/
│   ├── config/
│   │   └── database.js
│   ├── controllers/
│   │   ├── categoriaController.js
│   │   ├── produtoController.js
│   │   └── movimentacaoController.js
│   ├── routes/
│   │   ├── categoriaRoutes.js
│   │   ├── produtoRoutes.js
│   │   └── movimentacaoRoutes.js
│   └── server.js
├── public/
│   ├── css/
│   │   └── style.css
│   ├── js/
│   │   └── app.js
│   └── index.html
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

## Requisitos para executar

- Node.js instalado (versão 18 ou superior recomendada).
- npm, instalado junto com o Node.js.
- Projeto PostgreSQL criado no Supabase e com as tabelas utilizadas pela aplicação configuradas.
- Credenciais de conexão com o banco de dados.

## Instalação e execução

### 1. Clonar o repositório

```bash
git clone https://github.com/TiagoNerd01/EstoqueJa.git
cd EstoqueJa
```

### 2. Instalar as dependências

```bash
npm install
```

### 3. Configurar as variáveis de ambiente

Na raiz do projeto, crie um arquivo chamado `.env`, utilizando o `.env.example` como referência. Preencha as variáveis com os dados de conexão do seu banco Supabase.

No PowerShell do Windows, você pode copiar o arquivo de exemplo com:

```powershell
Copy-Item .env.example .env
```

Depois, abra o `.env` e preencha os valores necessários. Os nomes das variáveis devem ser os mesmos utilizados em `src/config/database.js` e indicados no `.env.example`.

**Importante:** não publique o arquivo `.env`, não inclua credenciais reais no código e não compartilhe a senha do banco. O `.env` deve permanecer ignorado pelo Git; somente o `.env.example`, sem valores secretos, deve ser versionado.

### 4. Iniciar o servidor

```bash
npm run dev
```

Com o servidor iniciado, acesse no navegador:

```text
http://localhost:3000
```

A API fica disponível no mesmo endereço, utilizando os caminhos descritos na seção de endpoints. Caso a porta configurada no projeto seja diferente, utilize a porta definida no arquivo `.env`.

## Banco de dados

O projeto utiliza PostgreSQL hospedado no **Supabase**. A API realiza as operações de leitura e escrita diretamente no banco de dados, permitindo que os registros permaneçam armazenados mesmo após o encerramento ou reinício do servidor.

Os principais recursos são:

- **categorias:** classificação dos produtos;
- **produtos:** informações do produto, categoria, preço, quantidade em estoque e estoque mínimo;
- **movimentacoes:** histórico de entradas e saídas vinculadas aos produtos.

As credenciais de acesso são fornecidas por variáveis de ambiente. Não adicione a URL de conexão com senha ao README ou ao repositório.

## Endpoints da API

Todos os endpoints utilizam o prefixo `/api`. As respostas são apresentadas em JSON, salvo quando indicado que a operação não retorna conteúdo. Os exemplos abaixo mostram os campos principais e usam dados fictícios.

### Categorias

| Método | Rota | Descrição | Exemplo de corpo (JSON) | Exemplo de resposta |
|---|---|---|---|---|
| GET | `/api/categorias` | Lista as categorias cadastradas. | Não se aplica. | `200 OK` — `{"data":[{"id_categoria":1,"nome":"Bebidas"}]}` |
| GET | `/api/categorias/:id` | Busca uma categoria pelo ID. | Não se aplica. | `200 OK` — `{"data":{"id_categoria":1,"nome":"Bebidas"}}` |
| POST | `/api/categorias` | Cadastra uma categoria. | `{"nome":"Bebidas"}` | `201 Created` — `{"data":{"id_categoria":1,"nome":"Bebidas"}}` |
| PUT | `/api/categorias/:id` | Atualiza os dados de uma categoria. | `{"nome":"Bebidas e sucos"}` | `200 OK` — `{"data":{"id_categoria":1,"nome":"Bebidas e sucos"}}` |
| DELETE | `/api/categorias/:id` | Remove uma categoria. | Não se aplica. | `204 No Content` — sem corpo de resposta. |

### Produtos

| Método | Rota | Descrição | Exemplo de corpo (JSON) | Exemplo de resposta |
|---|---|---|---|---|
| GET | `/api/produtos` | Lista os produtos cadastrados. | Não se aplica. | `200 OK` — `{"data":[{"id_produto":1,"nome":"Água mineral","id_categoria":1,"preco":3.5,"quantidade_estoque":20,"estoque_minimo":5}]}` |
| GET | `/api/produtos/:id` | Busca um produto pelo ID. | Não se aplica. | `200 OK` — `{"data":{"id_produto":1,"nome":"Água mineral","id_categoria":1,"preco":3.5,"quantidade_estoque":20,"estoque_minimo":5}}` |
| POST | `/api/produtos` | Cadastra um produto. | `{"nome":"Água mineral","id_categoria":1,"preco":3.5,"quantidade_estoque":20,"estoque_minimo":5}` | `201 Created` — `{"data":{"id_produto":1,"nome":"Água mineral","id_categoria":1,"preco":3.5,"quantidade_estoque":20,"estoque_minimo":5}}` |
| PUT | `/api/produtos/:id` | Atualiza os dados de um produto. | `{"nome":"Água mineral 500 ml","id_categoria":1,"preco":4,"quantidade_estoque":20,"estoque_minimo":5}` | `200 OK` — `{"data":{"id_produto":1,"nome":"Água mineral 500 ml","id_categoria":1,"preco":4,"quantidade_estoque":20,"estoque_minimo":5}}` |
| DELETE | `/api/produtos/:id` | Remove um produto. | Não se aplica. | `204 No Content` — sem corpo de resposta. |
| GET | `/api/produtos?estoqueBaixo=true` | Lista somente os produtos com estoque abaixo do mínimo configurado. | Não se aplica. | `200 OK` — `{"data":[{"id_produto":1,"nome":"Água mineral","quantidade_estoque":2,"estoque_minimo":5}]}` |
| GET | `/api/produtos/:id/movimentacoes` | Lista o histórico de movimentações de um produto específico. | Não se aplica. | `200 OK` — `{"data":[{"id_movimentacao":1,"id_produto":1,"tipo":"entrada","quantidade":10,"data":"2026-11-30"}]}` |

### Movimentações

| Método | Rota | Descrição | Exemplo de corpo (JSON) | Exemplo de resposta |
|---|---|---|---|---|
| GET | `/api/movimentacoes` | Lista as movimentações de estoque registradas. | Não se aplica. | `200 OK` — `{"data":[{"id_movimentacao":1,"id_produto":1,"tipo":"entrada","quantidade":10,"data":"2026-11-30"}]}` |
| POST | `/api/movimentacoes` | Registra uma entrada ou saída e atualiza a quantidade do produto no estoque. | `{"id_produto":1,"tipo":"entrada","quantidade":10}` | `201 Created` — `{"data":{"id_movimentacao":1,"id_produto":1,"tipo":"entrada","quantidade":10,"data":"2026-11-30"}}` |

### Regras de negócio e validações

- Uma movimentação de **entrada** aumenta a quantidade disponível do produto.
- Uma movimentação de **saída** diminui a quantidade disponível.
- Uma saída não pode deixar o estoque negativo; a operação deve ser rejeitada com `400 Bad Request`.
- Preço e quantidades não podem ser negativos.
- Cada movimentação deve atualizar automaticamente o estoque do produto correspondente.
- O histórico pode ser consultado de forma geral ou filtrado pelo ID do produto.

### Códigos HTTP

| Código | Significado | Quando pode ocorrer |
|---|---|---|
| `200` | OK | Consulta ou atualização concluída. |
| `201` | Created | Registro criado com sucesso. |
| `204` | No Content | Exclusão concluída sem conteúdo de resposta. |
| `400` | Bad Request | Dados inválidos, valores negativos ou tentativa de saída maior que o estoque disponível. |
| `404` | Not Found | Recurso ou produto não encontrado. |
| `409` | Conflict | Conflito com uma regra ou restrição do banco de dados, quando aplicável. |
| `500` | Internal Server Error | Erro inesperado no servidor. |

## Interface

A interface web permite acessar as áreas de categorias, produtos e movimentações. As operações realizadas pela interface são enviadas à API por requisições `fetch`, e os dados retornados são apresentados na página por meio do DOM.

## Integrantes

- Tiago Santos

## Repositório

[https://github.com/TiagoNerd01/EstoqueJa](https://github.com/TiagoNerd01/EstoqueJa)

---

Projeto acadêmico desenvolvido para a **OAT2 - Parte B (2026.2)** da disciplina **Desenvolvimento de APIs**, do curso de Sistemas de Informação.
