import { Router } from "express";
import { controllerCadastro, controllerLogin } from "../controllers/auth.controller.js";
import { validarCadastro, validarLogin } from "../validators/auth.validator.js";

const router = Router();

router.post("/cadastro", validarCadastro, controllerCadastro);  // POST /api/auth/cadastro
router.post("/login", validarLogin, controllerLogin);           // POST /api/auth/login

export default router;
