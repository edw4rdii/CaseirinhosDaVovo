import asyncHandler from "../utils/async-handler.js";
import * as usuarioService from "../services/usuario.service.js";

export const controllerUsuarioEu = asyncHandler(async (req, res) => {
  const usuario = await usuarioService.buscarPorId(req.usuario.id);
  res.status(200).json(usuario);
});
