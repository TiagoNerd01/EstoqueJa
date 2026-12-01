import { Router } from "express";
import {
    listarCategorias,
    buscarCategoriaPorId,
    cadastrarCategoria,
    atualizarCategoria,
    excluirCategoria
} from '../controllers/categoriaController.js';

const router = Router();
//lista todas as categorias
router.get('/', listarCategorias);
//busca categoria por ID
router.get('/:id', buscarCategoriaPorId);
//cadastra uma categoria
router.post('/', cadastrarCategoria);
//atualiza categoria
router.put('/:id', atualizarCategoria);
//exclui categoria
router.delete('/:id', excluirCategoria);
export default router;
