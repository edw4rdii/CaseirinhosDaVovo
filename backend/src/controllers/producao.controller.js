import asyncHandler from "../utils/async-handler.js";
import * as producaoService from "../services/producao.service.js";

export const controllerKanban = asyncHandler(async (req, res) => {
  const colunas = await producaoService.kanban();
  res.status(200).json(colunas);
});

export const controllerPainel = asyncHandler(async (req, res) => {
  const painel = await producaoService.painel();
  res.status(200).json(painel);
});
