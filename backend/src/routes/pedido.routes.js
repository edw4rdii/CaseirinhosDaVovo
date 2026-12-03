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

const router = Router();

router.get("/", validarFiltrosPedido, controllerPedidos);                          // GET    /api/pedidos
router.get("/:id", validarId, controllerPedidoPorId);                              // GET    /api/pedidos/:id
router.post("/", validarPedidoLoja, controllerPedidoLojaCreate);                   // POST   /api/pedidos         (loja, pública)
router.post("/painel", validarPedidoPainel, controllerPedidoPainelCreate);         // POST   /api/pedidos/painel  (painel; proteger quando o login existir)
router.put("/:id", validarId, validarPedidoPainel, controllerPedidoUpdate);        // PUT    /api/pedidos/:id
router.patch("/:id/status", validarId, validarStatus, controllerPedidoStatus);     // PATCH  /api/pedidos/:id/status
router.patch("/:id/etapa", validarId, validarEtapa, controllerPedidoEtapa);        // PATCH  /api/pedidos/:id/etapa

export default router;
