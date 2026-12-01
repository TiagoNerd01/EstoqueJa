import { Router } from "express";
import {
    listarProdutos,
    buscarProdutoPorID,
    cadastrarProduto,
    atualizarProduto,
    excluirProduto
} from '../controllers/produtoController.js';
import { listarMovimentacoesProduto } from "../controllers/movimentacaoController.js";

const router = Router();

router.get('/', listarProdutos);
router.get('/:id/movimentacoes', listarMovimentacoesProduto);
router.get('/:id', buscarProdutoPorID);
router.post('/', cadastrarProduto);
router.put('/:id', atualizarProduto);
router.delete('/:id', excluirProduto);

export default router;