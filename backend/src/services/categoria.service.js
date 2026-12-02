import ErroHttp from "../utils/erro-http.js";
import * as repositorio from "../repositories/categoria.repository.js";
import * as produtoRepositorio from "../repositories/produto.repository.js";

// "Doces Tradicionais" → "doces-tradicionais"
function gerarSlug(nome) {
  return nome
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

async function montarSlugUnico(nome, idAtual = null) {
  const slug = gerarSlug(nome);
  if (!slug) throw new ErroHttp(400, "nome deve conter letras ou números");

  const mesmoSlug = await repositorio.buscarPorSlug(slug);
  if (mesmoSlug && !(idAtual && mesmoSlug._id.equals(idAtual))) {
    throw new ErroHttp(400, "Já existe uma categoria com esse nome");
  }
  return slug;
}

export async function listar({ ativa }) {
  const filtro = {};
  if (ativa !== undefined) filtro.ativa = ativa === "true";
  return repositorio.listar(filtro);
}

export async function criar(dados) {
  const nome = dados.nome.trim();
  return repositorio.inserir({
    nome,
    slug: await montarSlugUnico(nome),
    ordem: dados.ordem ?? 0,
    ativa: dados.ativa ?? true,
  });
}

export async function atualizar(id, dados) {
  const existente = await repositorio.buscarPorId(id);
  if (!existente) throw new ErroHttp(404, "Categoria não encontrada");

  const nome = dados.nome.trim();
  return repositorio.atualizar(id, {
    nome,
    slug: await montarSlugUnico(nome, existente._id),
    ordem: dados.ordem ?? existente.ordem,
    ativa: dados.ativa ?? existente.ativa,
  });
}

export async function remover(id) {
  const produtos = await produtoRepositorio.contarPorCategoria(id);
  if (produtos > 0) {
    throw new ErroHttp(400, `Categoria possui ${produtos} produto(s); mova-os para outra categoria ou desative a categoria`);
  }

  const removida = await repositorio.remover(id);
  if (!removida) throw new ErroHttp(404, "Categoria não encontrada");
}
