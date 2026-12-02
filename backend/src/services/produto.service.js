import ErroHttp from "../utils/erro-http.js";
import * as repositorio from "../repositories/produto.repository.js";
import * as categoriaRepositorio from "../repositories/categoria.repository.js";

async function montarFiltro({ categoria, disponivel }) {
  const filtro = {};
  if (disponivel !== undefined) filtro.disponivel = disponivel === "true";
  if (categoria) {
    const encontrada = await categoriaRepositorio.buscarPorSlug(categoria);
    if (!encontrada) return null;
    filtro.categoriaId = encontrada._id;
  }
  return filtro;
}

async function buscarExistente(id) {
  const produto = await repositorio.buscarPorId(id);
  if (!produto) throw new ErroHttp(404, "Produto não encontrado");
  return produto;
}

async function buscarCategoria(categoriaId) {
  const categoria = await categoriaRepositorio.buscarPorId(categoriaId);
  if (!categoria) throw new ErroHttp(400, "Categoria não encontrada");
  return categoria;
}

export async function listar(query) {
  const filtro = await montarFiltro(query);
  return filtro ? repositorio.listar(filtro) : [];
}

export async function buscarPorId(id) {
  return buscarExistente(id);
}

export async function criar(dados) {
  const categoria = await buscarCategoria(dados.categoriaId);
  return repositorio.inserir({
    nome: dados.nome.trim(),
    descricao: dados.descricao ?? "",
    preco: dados.preco,
    categoriaId: categoria._id,
    imagemUrl: dados.imagemUrl ?? "",
    disponivel: dados.disponivel ?? true,
    criadoEm: new Date(),
  });
}

export async function atualizar(id, dados) {
  const existente = await buscarExistente(id);
  const categoria = await buscarCategoria(dados.categoriaId);

  return repositorio.atualizar(id, {
    nome: dados.nome.trim(),
    descricao: dados.descricao ?? existente.descricao,
    preco: dados.preco,
    categoriaId: categoria._id,
    imagemUrl: dados.imagemUrl ?? existente.imagemUrl,
    disponivel: dados.disponivel ?? existente.disponivel,
  });
}

export async function remover(id) {
  const removido = await repositorio.remover(id);
  if (!removido) throw new ErroHttp(404, "Produto não encontrado");
}
