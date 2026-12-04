import { PRODUTOS_HOME, UNIDADE_EXIBICAO } from '../../../data/mocks/home.js';
import { lerArmazenado, gravarArmazenado } from '../core/armazenamento.js';

export const CHAVE_CARRINHO = 'caseirinhos:carrinho:v1';

const QUANTIDADE_MAXIMA = 99;
const catalogo = new Map(
  PRODUTOS_HOME.flatMap((vitrine) => vitrine.produtos.map((produto) => {
    const produtoId = obterIdProduto(produto, vitrine.titulo);
    return [produtoId, { produto, categoria: vitrine.titulo }];
  })),
);

export function obterIdProduto(produto, categoria = '') {
  return `${slug(categoria)}:${slug(produto.nome)}`;
}

export function obterCarrinho() {
  return lerRegistros().flatMap((registro) => {
    const cadastro = catalogo.get(registro.produtoId);
    if (!cadastro) return [];

    const precoCentavos = Math.round(cadastro.produto.preco * 100);
    return [{
      id: registro.produtoId,
      produto: cadastro.produto,
      categoria: cadastro.categoria,
      unidade: UNIDADE_EXIBICAO[cadastro.categoria] || '',
      quantidade: registro.quantidade,
      precoCentavos,
      subtotalCentavos: precoCentavos * registro.quantidade,
    }];
  });
}

export function obterQuantidadeCarrinho() {
  return obterCarrinho().reduce((total, item) => total + item.quantidade, 0);
}

export function obterResumoCarrinho() {
  const itens = obterCarrinho();
  return {
    itens,
    quantidadeItens: itens.reduce((total, item) => total + item.quantidade, 0),
    subtotalCentavos: itens.reduce((total, item) => total + item.subtotalCentavos, 0),
  };
}

export function adicionarAoCarrinho(produtoId, quantidade = 1) {
  validarQuantidade(quantidade);
  if (!catalogo.has(produtoId)) throw new RangeError('Produto não encontrado no catálogo.');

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
    && catalogo.has(registro.produtoId)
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

function slug(texto) {
  return texto.toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}
