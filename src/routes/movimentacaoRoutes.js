import { Router } from "express";
import {
    registrarMovimentacao,
    listarMovimentacoes
} from '../controllers/movimentacaoController.js';

const router = Router();

router.get('/', listarMovimentacoes);
router.post('/', registrarMovimentacao);

export default router;