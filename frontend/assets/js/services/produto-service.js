import { requisitar } from './api.js';
import { PRECO_ANTIGO } from '../core/vitrine-config.js';

let cache;

// Vitrines = categorias ativas (por ordem) com seus produtos disponíveis.
// O resultado fica em cache: menu, home e carrinho usam a mesma requisição.
export function listarVitrines() {
  cache ??= carregarVitrines().catch((erro) => {
    cache = undefined; // permite tentar de novo na próxima chamada
    throw erro;
  });
  return cache;
}

// Imagens do catálogo são caminhos relativos à raiz do site; imagens enviadas
// pelo painel podem vir como URL completa.
export function resolverImagem(url, prefixo = '') {
  if (!url) return '';
  return /^(?:[a-z][a-z0-9+.-]*:|\/)/i.test(url) ? url : `${prefixo}${url}`;
}

async function carregarVitrines() {
  const [categorias, produtos] = await Promise.all([
    requisitar('/categorias?ativa=true'),
    requisitar('/produtos?disponivel=true'),
  ]);
  if (!Array.isArray(categorias) || !Array.isArray(produtos)) {
    throw new Error('Resposta inválida do catálogo.');
  }

  return [...categorias]
    .sort((a, b) => a.ordem - b.ordem)
    .map((categoria) => ({
      id: String(categoria._id),
      slug: categoria.slug,
      titulo: categoria.nome,
      produtos: produtos
        .filter((produto) => String(produto.categoriaId) === String(categoria._id))
        .map(paraProdutoDaVitrine),
    }))
    .filter((vitrine) => vitrine.produtos.length > 0);
}

function paraProdutoDaVitrine(produto) {
  const preco = produto.preco / 100;
  const precoAntigo = PRECO_ANTIGO[produto.nome] ?? null;
  const emPromocao = precoAntigo !== null && precoAntigo > preco;

  return {
    id: String(produto._id),
    nome: produto.nome,
    preco,
    precoAntigo: emPromocao ? precoAntigo : null,
    desconto: emPromocao ? Math.round((1 - preco / precoAntigo) * 100) : null,
    imagem: produto.imagemUrl,
  };
}
