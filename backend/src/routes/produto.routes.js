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
import autenticar from "../middlewares/autenticacao.middleware.js";
import { somenteAdmin } from "../middlewares/autorizacao.middleware.js";

const router = Router();
const admin = [autenticar, somenteAdmin];

router.get("/", validarFiltrosProduto, controllerProduto);                // GET    /api/produtos
router.get("/:id", validarId, controllerProdutoPorId);                    // GET    /api/produtos/:id
router.post("/", ...admin, validarProduto, controllerProdutoPost);                  // POST   /api/produtos
router.put("/:id", ...admin, validarId, validarProduto, controllerProdutoUpdate);   // PUT    /api/produtos/:id
router.delete("/:id", ...admin, validarId, controllerProdutoDelete);                // DELETE /api/produtos/:id

export default router;
