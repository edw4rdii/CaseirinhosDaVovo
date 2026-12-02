import asyncHandler from "../utils/async-handler.js";
import * as categoriaService from "../services/categoria.service.js";

export const controllerCategorias = asyncHandler(async (req, res) => {
  const categorias = await categoriaService.listar(req.query);
  res.status(200).json(categorias);
});

export const controllerCategoriaCreate = asyncHandler(async (req, res) => {
  const categoria = await categoriaService.criar(req.body);
  res.status(201).json(categoria);
});

export const controllerCategoriaUpdate = asyncHandler(async (req, res) => {
  const categoria = await categoriaService.atualizar(req.params.id, req.body);
  res.status(200).json(categoria);
});

export const controllerCategoriaDelete = asyncHandler(async (req, res) => {
  await categoriaService.remover(req.params.id);
  res.status(204).end();
});
