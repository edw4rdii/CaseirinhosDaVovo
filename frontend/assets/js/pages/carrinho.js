import { montarParciais } from '../core/partials.js';
import { criarElemento, selecionar } from '../core/dom.js';
import { identificarUsuarioNoCabecalho } from '../components/cabecalho.js';
import { ligarMenuCategorias } from '../components/menu-categorias.js';
import {
  definirQuantidadeCarrinho,
  esvaziarCarrinho,
  obterResumoCarrinho,
  removerDoCarrinho,
} from '../services/carrinho-service.js';
import { formatarMoeda } from '../utils/formatadores.js';

export async function iniciarCarrinho() {
  await montarParciais();
  ligarMenuCategorias();
  identificarUsuarioNoCabecalho();

  const lista = selecionar('[data-carrinho-lista]');
  const vazio = selecionar('[data-carrinho-vazio]');
  const comItens = selecionar('[data-carrinho-com-itens]');
  const botaoLimpar = selecionar('[data-carrinho-limpar]');

  const renderizar = () => {
    const resumo = obterResumoCarrinho();
    const possuiItens = resumo.itens.length > 0;
    vazio.hidden = possuiItens;
    comItens.hidden = !possuiItens;
    botaoLimpar.hidden = !possuiItens;
    lista.replaceChildren(...resumo.itens.map(criarLinhaProduto));
    selecionar('[data-carrinho-contagem]').textContent = `Itens (${resumo.quantidadeItens})`;
    selecionar('[data-carrinho-subtotal]').textContent = formatarMoeda(resumo.subtotalCentavos / 100);
    selecionar('[data-carrinho-total]').textContent = formatarMoeda(resumo.subtotalCentavos / 100);
  };

  lista.addEventListener('click', (evento) => {
    const botao = evento.target.closest('[data-carrinho-acao]');
    if (!botao) return;

    const { carrinhoAcao: acao, produtoId } = botao.dataset;
    if (acao === 'remover') {
      removerDoCarrinho(produtoId);
      return;
    }

    const item = obterResumoCarrinho().itens.find((produto) => produto.id === produtoId);
    if (!item) return;
    definirQuantidadeCarrinho(produtoId, item.quantidade + (acao === 'aumentar' ? 1 : -1));
  });

  botaoLimpar.addEventListener('click', esvaziarCarrinho);
  window.addEventListener('carrinho:alterado', renderizar);
  window.addEventListener('storage', (evento) => {
    if (evento.key === 'caseirinhos:carrinho:v1' || evento.key === null) renderizar();
  });
  renderizar();
}

function criarLinhaProduto(item) {
  const linha = criarElemento('article', { classes: ['carrinho__item'] });
  const imagem = criarElemento('img', {
    classes: ['carrinho__imagem'],
    atributos: {
      src: `../../${item.produto.imagem}`,
      alt: item.produto.nome,
      loading: 'lazy',
    },
  });
  const descricao = criarElemento('div', { classes: ['carrinho__produto'] });
  descricao.append(
    criarElemento('span', { classes: ['carrinho__categoria'], texto: item.categoria }),
    criarElemento('h2', { classes: ['carrinho__nome'], texto: item.produto.nome }),
    criarElemento('span', {
      classes: ['carrinho__preco-unitario'],
      texto: `${formatarMoeda(item.precoCentavos / 100)}${item.unidade}`,
    }),
  );

  const controles = criarElemento('div', { classes: ['carrinho__controles'] });
  const quantidade = criarElemento('div', {
    classes: ['carrinho__quantidade'],
    atributos: { role: 'group', 'aria-label': `Quantidade de ${item.produto.nome}` },
  });
  const diminuir = criarElemento('button', {
    atributos: {
      type: 'button',
      'data-carrinho-acao': 'diminuir',
      'data-produto-id': item.id,
      'aria-label': `Diminuir ${item.produto.nome}`,
    },
    texto: '−',
  });
  const aumentar = criarElemento('button', {
    atributos: {
      type: 'button',
      'data-carrinho-acao': 'aumentar',
      'data-produto-id': item.id,
      'aria-label': `Aumentar ${item.produto.nome}`,
    },
    texto: '+',
  });
  diminuir.disabled = item.quantidade <= 1;
  aumentar.disabled = item.quantidade >= 99;
  quantidade.append(
    diminuir,
    criarElemento('span', { atributos: { 'aria-live': 'polite' }, texto: String(item.quantidade) }),
    aumentar,
  );
  controles.append(
    quantidade,
    criarElemento('button', {
      classes: ['carrinho__remover'],
      atributos: {
        type: 'button',
        'data-carrinho-acao': 'remover',
        'data-produto-id': item.id,
        'aria-label': `Remover ${item.produto.nome} do carrinho`,
      },
      texto: 'Remover',
    }),
  );

  const valor = criarElemento('strong', {
    classes: ['carrinho__subtotal-item'],
    texto: formatarMoeda(item.subtotalCentavos / 100),
  });
  linha.append(imagem, descricao, controles, valor);
  return linha;
}

iniciarCarrinho();
