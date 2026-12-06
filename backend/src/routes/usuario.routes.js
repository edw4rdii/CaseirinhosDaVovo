import { Router } from "express";
import { controllerUsuarioEu } from "../controllers/usuario.controller.js";
import autenticar from "../middlewares/autenticacao.middleware.js";
import { validarUsuarioAutenticado } from "../validators/usuario.validator.js";

const router = Router();

router.get("/eu", autenticar, validarUsuarioAutenticado, controllerUsuarioEu);  // GET /api/usuarios/eu

export default router;
