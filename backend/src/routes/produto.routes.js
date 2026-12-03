import { Router } from "express";
import {
  controllerProduto,
  controllerProdutoPorId,
  controllerProdutoPost,
  controllerProdutoUpdate,
  controllerProdutoDelete
} from "../controllers/produto.controller.js";
import { validarProduto, validarFiltrosProduto } from "../validators/produto.validator.js";
import { validarId } from "../middlewares/validacao.middleware.js";

const router = Router();

router.get("/", validarFiltrosProduto, controllerProduto);                // GET    /api/produtos
router.get("/:id", validarId, controllerProdutoPorId);                    // GET    /api/produtos/:id
router.post("/", validarProduto, controllerProdutoPost);                  // POST   /api/produtos
router.put("/:id", validarId, validarProduto, controllerProdutoUpdate);   // PUT    /api/produtos/:id
router.delete("/:id", validarId, controllerProdutoDelete);                // DELETE /api/produtos/:id

export default router;
