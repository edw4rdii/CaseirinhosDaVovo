import { Router } from "express";
import { controllerKanban, controllerPainel } from "../controllers/producao.controller.js";
import autenticar from "../middlewares/autenticacao.middleware.js";
import { somenteAdmin } from "../middlewares/autorizacao.middleware.js";

const router = Router();

// Toda a produção é só do administrador.
router.use(autenticar, somenteAdmin);

router.get("/kanban", controllerKanban);  // GET /api/producao/kanban
router.get("/painel", controllerPainel);  // GET /api/producao/painel

export default router;
