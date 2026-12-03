import { Router } from "express";
import {
  controllerCategorias,
  controllerCategoriaCreate,
  controllerCategoriaUpdate,
  controllerCategoriaDelete
} from "../controllers/categoria.controller.js";
import { validarCategoria, validarFiltrosCategoria } from "../validators/categoria.validator.js";
import { validarId } from "../middlewares/validacao.middleware.js";

const router = Router();

router.get("/", validarFiltrosCategoria, controllerCategorias);                 // GET    /api/categorias
router.post("/", validarCategoria, controllerCategoriaCreate);                  // POST   /api/categorias
router.put("/:id", validarId, validarCategoria, controllerCategoriaUpdate);     // PUT    /api/categorias/:id
router.delete("/:id", validarId, controllerCategoriaDelete);                    // DELETE /api/categorias/:id

export default router;
