
const API = '/api';

// Elementos de interface
const mensagem = document.getElementById('mensagem');

const categoriaForm = document.getElementById('categoriaForm');
const produtoForm = document.getElementById('produtoForm');
const movimentacaoForm = document.getElementById('movimentacaoForm');

const listaCategorias = document.getElementById('listaCategorias');
const listaProdutos = document.getElementById('listaProdutos');
const listaMovimentacoes = document.getElementById('listaMovimentacoes');

const produtoCategoria = document.getElementById('produtoCategoria');
const movimentacaoProduto = document.getElementById('movimentacaoProduto');

const filtroEstoqueBaixo = document.getElementById('filtroEstoqueBaixo');

let categorias = [];
let todosProdutos = [];

// Verifica se a API retornou uma lista válida
function extrairLista(resultado, endpoint) {
    if (!Array.isArray(resultado?.dados)) {
        console.error(`Resposta inválida da rota ${endpoint}:`, resultado);

        throw new Error(
            `A API ${endpoint} não retornou uma lista válida.`
        );
    }

    return resultado.dados;
}

// Escapa? textos antes de inserir dados na tabela (nao sei oq faz direito, mas achei legal)
function escaparHTML(valor) {
    return String(valor ?? '').replace(/[&<>"']/g, caractere => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    })[caractere]);
}

// Mostra mensagens de sucesso ou erro
function mostrarMensagem(texto, tipo = 'sucesso') {
    mensagem.textContent = texto;
    mensagem.className = `mensagem ${tipo}`;

    setTimeout(() => {
        mensagem.className = 'mensagem';
        mensagem.textContent = '';
    }, 5000);
}

// Centraliza as requisições

async function requisitar(url, opcoes = {}) {
    const resposta = await fetch(`${API}${url}`, {
        ...opcoes,
        headers: {
            ...(opcoes.body ? {
                'Content-Type': 'application/json'
            } : {}),
            ...opcoes.headers
        }
    });

    let dados = null;

    if (resposta.status !== 204) {
        const texto = await resposta.text();

        try {
            dados = texto ? JSON.parse(texto) : null;
        } catch {
            dados = null;
        }
    }

    if (!resposta.ok) {
        console.error('Erro na requisição:', {
            endpoint: url,
            status: resposta.status,
            resposta: dados
        });

        throw new Error(
            `${url} - HTTP ${resposta.status}: ${
                dados?.mensagem || 'Erro na comunicação com a API.'
            }`
        );
    }

    return dados;
}


// Formata valores de dinheiro
function formatarMoeda(valor) {
    return Number(valor).toLocaleString('pt-BR', {
        style: 'currency',
        currency: 'BRL'
    });
}

// Atualiza as informações do dashboard
function atualizarResumo(produtos) {
    const totalUnidades = produtos.reduce(
        (total, produto) => total + Number(produto.quantidade_estoque),
        0
    );

    const totalBaixo = produtos.filter(
        produto =>
            Number(produto.quantidade_estoque) <
            Number(produto.estoque_minimo ?? 0)
    ).length;

    document.getElementById('totalProdutos').textContent =
        produtos.length;

    document.getElementById('totalUnidades').textContent =
        totalUnidades;

    document.getElementById('totalBaixo').textContent =
        totalBaixo;
}

// parte das categorias

async function carregarCategorias() {
    const resultado = await requisitar('/categorias');

    categorias = extrairLista(resultado, '/categorias');

    listaCategorias.innerHTML = categorias.length
        ? categorias.map(categoria => `
            <tr>
                <td>${escaparHTML(categoria.id_categoria)}</td>
                <td>${escaparHTML(categoria.nome)}</td>
                <td>${escaparHTML(categoria.descricao || '-')}</td>
                <td>
                    <button
                        class="pequeno"
                        data-editar-categoria="${escaparHTML(categoria.id_categoria)}"
                    >
                        Editar
                    </button>

                    <button
                        class="pequeno perigo"
                        data-excluir-categoria="${escaparHTML(categoria.id_categoria)}"
                    >
                        Excluir
                    </button>
                </td>
            </tr>
        `).join('')
        : '<tr><td colspan="4" class="vazio">Nenhuma categoria cadastrada.</td></tr>';

    // Atualiza as opções do formulário de produtos
    produtoCategoria.innerHTML = `
        <option value="">Selecione uma categoria</option>
        ${categorias.map(categoria => `
            <option value="${escaparHTML(categoria.id_categoria)}">
                ${escaparHTML(categoria.nome)}
            </option>
        `).join('')}
    `;
}

// Cadastrar ou atualizar categoria
categoriaForm.addEventListener('submit', async evento => {
    evento.preventDefault();

    const id = document.getElementById('categoriaId').value;

    const dados = {
        nome: document.getElementById('categoriaNome').value.trim(),
        descricao: document.getElementById('categoriaDescricao').value.trim()
    };

    try {
        if (id) {
            await requisitar(`/categorias/${id}`, {
                method: 'PUT',
                body: JSON.stringify(dados)
            });

            mostrarMensagem('Categoria atualizada com sucesso.');
        } else {
            await requisitar('/categorias', {
                method: 'POST',
                body: JSON.stringify(dados)
            });

            mostrarMensagem('Categoria cadastrada com sucesso.');
        }

        categoriaForm.reset();
        document.getElementById('categoriaId').value = '';

        document.getElementById('salvarCategoria').textContent =
            'Cadastrar categoria';

        document.getElementById('cancelarCategoria').hidden = true;

        await carregarCategorias();

    } catch (error) {
        mostrarMensagem(error.message, 'erro');
    }
});

// Editar categoria
listaCategorias.addEventListener('click', evento => {
    const botao = evento.target.closest('[data-editar-categoria]');

    if (!botao) return;

    const id = botao.dataset.editarCategoria;

    const categoria = categorias.find(
        item => String(item.id_categoria) === id
    );

    if (!categoria) return;

    document.getElementById('categoriaId').value =
        categoria.id_categoria;

    document.getElementById('categoriaNome').value =
        categoria.nome;

    document.getElementById('categoriaDescricao').value =
        categoria.descricao || '';

    document.getElementById('salvarCategoria').textContent =
        'Salvar alterações';

    document.getElementById('cancelarCategoria').hidden = false;

    categoriaForm.scrollIntoView({ behavior: 'smooth' });
});

// Excluir categoria
listaCategorias.addEventListener('click', async evento => {
    const botao = evento.target.closest('[data-excluir-categoria]');

    if (!botao) return;

    const id = botao.dataset.excluirCategoria;

    if (!confirm('Deseja realmente excluir esta categoria?')) return;

    try {
        await requisitar(`/categorias/${id}`, {
            method: 'DELETE'
        });

        mostrarMensagem('Categoria excluída com sucesso.');

        await carregarCategorias();

    } catch (error) {
        mostrarMensagem(error.message, 'erro');
    }
});

// Cancelar edição de categoria
document.getElementById('cancelarCategoria')
    .addEventListener('click', () => {
        categoriaForm.reset();
        document.getElementById('categoriaId').value = '';

        document.getElementById('salvarCategoria').textContent =
            'Cadastrar categoria';

        document.getElementById('cancelarCategoria').hidden = true;
    });


// parte dos produtos

async function carregarProdutos() {
    // Busca todos para o resumo e para os seletores
    const todos = await requisitar('/produtos');

    todosProdutos = extrairLista(todos, '/produtos');

    // Utiliza o filtro da API quando solicitado
    const resultado = filtroEstoqueBaixo.checked
        ? await requisitar('/produtos?estoqueBaixo=true')
        : todos;

    const produtosVisiveis = extrairLista(
        resultado,
        filtroEstoqueBaixo.checked
            ? '/produtos?estoqueBaixo=true'
            : '/produtos'
    );

    atualizarResumo(todosProdutos);

    atualizarSeletorProdutos();

    listaProdutos.innerHTML = produtosVisiveis.length
        ? produtosVisiveis.map(produto => {
            const estoqueBaixo =
                Number(produto.quantidade_estoque) <
                Number(produto.estoque_minimo);

            return `
                <tr>
                    <td>${escaparHTML(produto.nome)}</td>
                    <td>${escaparHTML(produto.categoria || '-')}</td>
                    <td>${formatarMoeda(produto.preco)}</td>
                    <td>${escaparHTML(produto.quantidade_estoque)}</td>
                    <td>${escaparHTML(produto.estoque_minimo)}</td>

                    <td>
                        <span class="status ${estoqueBaixo ? 'baixo' : 'normal'}">
                            ${estoqueBaixo ? 'Estoque baixo' : 'Normal'}
                        </span>
                    </td>

                    <td>
                        <button
                            class="pequeno"
                            data-editar-produto="${escaparHTML(produto.id_produto)}"
                        >
                            Editar
                        </button>

                        <button
                            class="pequeno perigo"
                            data-excluir-produto="${escaparHTML(produto.id_produto)}"
                        >
                            Excluir
                        </button>
                    </td>
                </tr>
            `;
        }).join('')
        : '<tr><td colspan="7" class="vazio">Nenhum produto encontrado.</td></tr>';
}

// Atualiza o seletor de produtos nas movimentações
function atualizarSeletorProdutos() {
    movimentacaoProduto.innerHTML = `
        <option value="">Selecione um produto</option>
        ${todosProdutos.map(produto => `
            <option value="${escaparHTML(produto.id_produto)}">
                ${escaparHTML(produto.nome)}
                (Estoque: ${escaparHTML(produto.quantidade_estoque)})
            </option>
        `).join('')}
    `;
}

// Cadastrar ou atualizar produto
produtoForm.addEventListener('submit', async evento => {
    evento.preventDefault();

    const id = document.getElementById('produtoId').value;

    const dados = {
        nome: document.getElementById('produtoNome').value.trim(),
        preco: Number(document.getElementById('produtoPreco').value),
        quantidade_estoque: Number(
            document.getElementById('produtoQuantidade').value
        ),
        estoque_minimo: Number(
            document.getElementById('produtoMinimo').value
        ),
        id_categoria: produtoCategoria.value
    };

    try {
        if (id) {
            await requisitar(`/produtos/${id}`, {
                method: 'PUT',
                body: JSON.stringify(dados)
            });

            mostrarMensagem('Produto atualizado com sucesso.');
        } else {
            await requisitar('/produtos', {
                method: 'POST',
                body: JSON.stringify(dados)
            });

            mostrarMensagem('Produto cadastrado com sucesso.');
        }

        produtoForm.reset();
        document.getElementById('produtoId').value = '';

        document.getElementById('salvarProduto').textContent =
            'Cadastrar produto';

        document.getElementById('cancelarProduto').hidden = true;

        await carregarProdutos();

    } catch (error) {
        mostrarMensagem(error.message, 'erro');
    }
});

// Editar produto
listaProdutos.addEventListener('click', evento => {
    const botao = evento.target.closest('[data-editar-produto]');

    if (!botao) return;

    const id = botao.dataset.editarProduto;

    const produto = todosProdutos.find(
        item => String(item.id_produto) === id
    );

    if (!produto) return;

    document.getElementById('produtoId').value = produto.id_produto;
    document.getElementById('produtoNome').value = produto.nome;
    document.getElementById('produtoPreco').value = produto.preco;

    document.getElementById('produtoQuantidade').value =
        produto.quantidade_estoque;

    document.getElementById('produtoMinimo').value =
        produto.estoque_minimo;

    produtoCategoria.value = produto.id_categoria;

    document.getElementById('salvarProduto').textContent =
        'Salvar alterações';

    document.getElementById('cancelarProduto').hidden = false;

    produtoForm.scrollIntoView({ behavior: 'smooth' });
});

// Excluir produto
listaProdutos.addEventListener('click', async evento => {
    const botao = evento.target.closest('[data-excluir-produto]');

    if (!botao) return;

    const id = botao.dataset.excluirProduto;

    if (!confirm('Deseja realmente excluir este produto?')) return;

    try {
        await requisitar(`/produtos/${id}`, {
            method: 'DELETE'
        });

        mostrarMensagem('Produto excluído com sucesso.');

        await carregarProdutos();

    } catch (error) {
        mostrarMensagem(error.message, 'erro');
    }
});

// Cancelar edição do produto
document.getElementById('cancelarProduto')
    .addEventListener('click', () => {
        produtoForm.reset();
        document.getElementById('produtoId').value = '';

        document.getElementById('salvarProduto').textContent =
            'Cadastrar produto';

        document.getElementById('cancelarProduto').hidden = true;
    });

// Filtro de estoque baixo
filtroEstoqueBaixo.addEventListener('change', async () => {
    try {
        await carregarProdutos();
    } catch (error) {
        mostrarMensagem(error.message, 'erro');
    }
});



// parte de movimentacoes


async function carregarMovimentacoes() {
    const resultado = await requisitar('/movimentacoes');

    const movimentacoes = extrairLista(
        resultado,
        '/movimentacoes'
    );

    listaMovimentacoes.innerHTML = movimentacoes.length
        ? movimentacoes.map(movimentacao => `
            <tr>
                <td>${escaparHTML(movimentacao.produto)}</td>

                <td>
                    <span class="status ${
                        movimentacao.tipo === 'entrada'
                            ? 'normal'
                            : 'baixo'
                    }">
                        ${escaparHTML(movimentacao.tipo)}
                    </span>
                </td>

                <td>${escaparHTML(movimentacao.quantidade)}</td>
                <td>${escaparHTML(movimentacao.data)}</td>
            </tr>
        `).join('')
        : '<tr><td colspan="4" class="vazio">Nenhuma movimentação registrada.</td></tr>';
}

// Registrar movimentação
movimentacaoForm.addEventListener('submit', async evento => {
    evento.preventDefault();

    const dados = {
        id_produto: movimentacaoProduto.value,
        tipo: document.getElementById('movimentacaoTipo').value,
        quantidade: Number(
            document.getElementById('movimentacaoQuantidade').value
        )
    };

    try {
        const resultado = await requisitar('/movimentacoes', {
            method: 'POST',
            body: JSON.stringify(dados)
        });

        movimentacaoForm.reset();

        mostrarMensagem(
            `Movimentação registrada! Novo estoque: ${resultado.dados.estoque_atualizado}`
        );

        // Atualiza os dados depois da movimentação
        await carregarProdutos();
        await carregarMovimentacoes();

    } catch (error) {
        mostrarMensagem(error.message, 'erro');
    }
});


// Iniciar

async function iniciarSistema() {
    try {
        await carregarCategorias();
        await carregarProdutos();
        await carregarMovimentacoes();

        mostrarMensagem('EstoqueJá carregado com sucesso.');

    } catch (error) {
    console.error('Erro ao iniciar o sistema:', error);

    mostrarMensagem(error.message, 'erro');
}
}

iniciarSistema();
