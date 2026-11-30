import asyncHandler from "../utils/async-handler.js";
import * as produtoService from "../services/produto.service.js";

export const controllerProduto = asyncHandler(async (req, res) => {
  const produtos = await produtoService.listar(req.query);
  res.status(200).json(produtos);
});

export const controllerProdutoPorId = asyncHandler(async (req, res) => {
  const produto = await produtoService.buscarPorId(req.params.id);
  res.status(200).json(produto);
});

export const controllerProdutoPost = asyncHandler(async (req, res) => {
  const produto = await produtoService.criar(req.body);
  res.status(201).json(produto);
});

export const controllerProdutoUpdate = asyncHandler(async (req, res) => {
  const produto = await produtoService.atualizar(req.params.id, req.body);
  res.status(200).json(produto);
});

export const controllerProdutoDelete = asyncHandler(async (req, res) => {
  await produtoService.remover(req.params.id);
  res.status(204).end();
});
