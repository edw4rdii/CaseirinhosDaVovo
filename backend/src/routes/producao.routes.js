import { Router } from "express";
import { controllerKanban, controllerPainel } from "../controllers/producao.controller.js";

const router = Router();

router.get("/kanban", controllerKanban);  // GET /api/producao/kanban
router.get("/painel", controllerPainel);  // GET /api/producao/painel

export default router;
