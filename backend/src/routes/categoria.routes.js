import { Router } from "express";
import {
  controllerCategorias,
  controllerCategoriaCreate,
  controllerCategoriaUpdate,
  controllerCategoriaDelete
} from "../controllers/categoria.controller.js";
import { validarCategoria, validarFiltrosCategoria } from "../validators/categoria.validator.js";
import { validarId } from "../middlewares/validacao.middleware.js";
import autenticar from "../middlewares/autenticacao.middleware.js";
import { somenteAdmin } from "../middlewares/autorizacao.middleware.js";

const router = Router();
const admin = [autenticar, somenteAdmin];

router.get("/", validarFiltrosCategoria, controllerCategorias);                 // GET    /api/categorias
router.post("/", ...admin, validarCategoria, controllerCategoriaCreate);                  // POST   /api/categorias
router.put("/:id", ...admin, validarId, validarCategoria, controllerCategoriaUpdate);     // PUT    /api/categorias/:id
router.delete("/:id", ...admin, validarId, controllerCategoriaDelete);                    // DELETE /api/categorias/:id

export default router;
