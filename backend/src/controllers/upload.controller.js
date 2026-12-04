import asyncHandler from "../utils/async-handler.js";
import * as uploadService from "../services/upload.service.js";

// POST /api/uploads → 201 { id, url, tipo, tamanho }
export const controllerUploadCreate = asyncHandler(async (req, res) => {
  const arquivo = await uploadService.salvar(req.file);
  // URL completa (com o domínio do backend), pronta para usar em <img src="...">
  const url = `${req.protocol}://${req.get("host")}/api/uploads/${arquivo._id}`;
  res.status(201).json({ id: arquivo._id, url, tipo: arquivo.tipo, tamanho: arquivo.tamanho });
});

// GET /api/uploads/:id → os bytes da imagem
export const controllerUploadPorId = asyncHandler(async (req, res) => {
  const { conteudo, tipo } = await uploadService.buscar(req.params.id);
  res.set("Content-Type", tipo);
  res.set("Cache-Control", "public, max-age=31536000, immutable");
  res.send(conteudo);
});
