import { listarVitrines } from './produto-service.js';
import { UNIDADE_EXIBICAO } from '../core/vitrine-config.js';
import { lerArmazenado, gravarArmazenado } from '../core/armazenamento.js';

// v2: o carrinho passou a guardar o _id do produto na API (a v1 usava "categoria:nome").
export const CHAVE_CARRINHO = 'caseirinhos:carrinho:v2';

const QUANTIDADE_MAXIMA = 99;

async function obterCatalogo() {
  const vitrines = await listarVitrines();
  return new Map(
    vitrines.flatMap((vitrine) => vitrine.produtos.map((produto) => [
      produto.id,
      { produto, categoria: vitrine.titulo, slug: vitrine.slug },
    ])),
  );
}

// O carrinho guarda só { produtoId, quantidade }; nome, preço e imagem vêm sempre do catálogo.
export async function obterCarrinho() {
  const catalogo = await obterCatalogo();
  const registros = lerRegistros();
  const validos = registros.filter((registro) => catalogo.has(registro.produtoId));

  // Produto que saiu do catálogo é removido do carrinho (se o catálogo vier vazio, não mexe em nada).
  if (catalogo.size > 0 && validos.length !== registros.length) salvarRegistros(validos);

  return validos.map((registro) => {
    const cadastro = catalogo.get(registro.produtoId);
    const precoCentavos = Math.round(cadastro.produto.preco * 100);
    return {
      id: registro.produtoId,
      produto: cadastro.produto,
      categoria: cadastro.categoria,
      unidade: UNIDADE_EXIBICAO[cadastro.slug] || '',
      quantidade: registro.quantidade,
      precoCentavos,
      subtotalCentavos: precoCentavos * registro.quantidade,
    };
  });
}

// Síncrona de propósito: o contador do cabeçalho não precisa esperar o catálogo.
export function obterQuantidadeCarrinho() {
  return lerRegistros().reduce((total, registro) => total + registro.quantidade, 0);
}

export async function obterResumoCarrinho() {
  const itens = await obterCarrinho();
  return {
    itens,
    quantidadeItens: itens.reduce((total, item) => total + item.quantidade, 0),
    subtotalCentavos: itens.reduce((total, item) => total + item.subtotalCentavos, 0),
  };
}

export function adicionarAoCarrinho(produtoId, quantidade = 1) {
  validarQuantidade(quantidade);
  if (typeof produtoId !== 'string' || !produtoId) throw new RangeError('Produto inválido.');

  const registros = lerRegistros();
  const existente = registros.find((registro) => registro.produtoId === produtoId);
  if (existente) {
    existente.quantidade = Math.min(QUANTIDADE_MAXIMA, existente.quantidade + quantidade);
  } else {
    registros.push({ produtoId, quantidade });
  }
  salvarRegistros(registros);
}

export function definirQuantidadeCarrinho(produtoId, quantidade) {
  validarQuantidade(quantidade);
  const registros = lerRegistros();
  const existente = registros.find((registro) => registro.produtoId === produtoId);
  if (!existente) return;

  existente.quantidade = quantidade;
  salvarRegistros(registros);
}

// Soma (ou subtrai) a quantidade atual, respeitando os limites de 1 a 99.
export function alterarQuantidadeCarrinho(produtoId, variacao) {
  const existente = lerRegistros().find((registro) => registro.produtoId === produtoId);
  if (!existente) return;

  const quantidade = existente.quantidade + variacao;
  if (quantidade < 1 || quantidade > QUANTIDADE_MAXIMA) return;
  definirQuantidadeCarrinho(produtoId, quantidade);
}

export function removerDoCarrinho(produtoId) {
  const registros = lerRegistros();
  const restantes = registros.filter((registro) => registro.produtoId !== produtoId);
  if (restantes.length === registros.length) return;
  salvarRegistros(restantes);
}

export function esvaziarCarrinho() {
  salvarRegistros([]);
}

function lerRegistros() {
  const salvos = lerArmazenado(CHAVE_CARRINHO);
  if (!Array.isArray(salvos)) return [];

  return salvos.filter((registro) => (
    registro
    && typeof registro.produtoId === 'string'
    && registro.produtoId
    && Number.isInteger(registro.quantidade)
    && registro.quantidade > 0
    && registro.quantidade <= QUANTIDADE_MAXIMA
  ));
}

function salvarRegistros(registros) {
  gravarArmazenado(CHAVE_CARRINHO, registros);
  window.dispatchEvent(new Event('carrinho:alterado'));
}

function validarQuantidade(quantidade) {
  if (!Number.isInteger(quantidade) || quantidade < 1 || quantidade > QUANTIDADE_MAXIMA) {
    throw new RangeError(`A quantidade deve ser um número inteiro entre 1 e ${QUANTIDADE_MAXIMA}.`);
  }
}
