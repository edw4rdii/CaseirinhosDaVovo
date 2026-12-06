import { Router } from "express";
import {
  controllerPedidos,
  controllerPedidoPorId,
  controllerPedidoLojaCreate,
  controllerPedidoPainelCreate,
  controllerPedidoUpdate,
  controllerPedidoStatus,
  controllerPedidoEtapa,
} from "../controllers/pedido.controller.js";
import {
  validarFiltrosPedido,
  validarPedidoLoja,
  validarPedidoPainel,
  validarStatus,
  validarEtapa,
} from "../validators/pedido.validator.js";
import { validarId } from "../middlewares/validacao.middleware.js";
import autenticar from "../middlewares/autenticacao.middleware.js";
import { somenteAdmin } from "../middlewares/autorizacao.middleware.js";

const router = Router();
const admin = [autenticar, somenteAdmin];

router.get("/", ...admin, validarFiltrosPedido, controllerPedidos);                          // GET    /api/pedidos
router.get("/:id", ...admin, validarId, controllerPedidoPorId);                              // GET    /api/pedidos/:id
router.post("/", validarPedidoLoja, controllerPedidoLojaCreate);                   // POST   /api/pedidos         (loja, pública)
router.post("/painel", ...admin, validarPedidoPainel, controllerPedidoPainelCreate);  // POST   /api/pedidos/painel  (só admin)
router.put("/:id", ...admin, validarId, validarPedidoPainel, controllerPedidoUpdate);        // PUT    /api/pedidos/:id
router.patch("/:id/status", ...admin, validarId, validarStatus, controllerPedidoStatus);     // PATCH  /api/pedidos/:id/status
router.patch("/:id/etapa", ...admin, validarId, validarEtapa, controllerPedidoEtapa);        // PATCH  /api/pedidos/:id/etapa

export default router;
