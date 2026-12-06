import asyncHandler from "../utils/async-handler.js";
import * as authService from "../services/auth.service.js";

export const controllerCadastro = asyncHandler(async (req, res) => {
  const usuario = await authService.cadastrar(req.body);
  res.status(201).json(usuario);
});

export const controllerLogin = asyncHandler(async (req, res) => {
  const resposta = await authService.entrar(req.body);
  res.status(200).json(resposta);
});
