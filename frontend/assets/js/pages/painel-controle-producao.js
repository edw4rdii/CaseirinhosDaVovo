import { criarElemento } from '../core/dom.js';
import { delegar } from '../core/eventos.js';
import { atualizarEtapaPedido, obterPedidosPorStatus } from '../services/pedidos-painel-service.js';

const ETAPAS = [
  { id: 'massa-feita', titulo: 'Massa feita', cor: 'laranja' },
  { id: 'foi-recheado', titulo: 'Foi Recheado', cor: 'roxo' },
  { id: 'decoracao-feita', titulo: 'Decoração Feita', cor: 'azul' },
  { id: 'toques-finais', titulo: 'Toques Finais', cor: 'verde' },
];

const ACOES_ETAPA = {
  'massa-feita': { proxima: 'foi-recheado', texto: 'Recheado →' },
  'foi-recheado': { anterior: 'massa-feita', proxima: 'decoracao-feita', texto: 'Decoração feita →' },
  'decoracao-feita': { anterior: 'foi-recheado', proxima: 'toques-finais', texto: 'Toques finais →' },
  'toques-finais': { anterior: 'decoracao-feita', concluir: true, texto: '✓ Concluir' },
};

export function ligarPainelControleProducao(quadro, { aoAtualizar = () => {}, aoFalhar = () => {} } = {}) {
  if (!quadro) return { atualizar: () => {} };

  const atualizar = () => renderizarQuadro(quadro, obterPedidosPorStatus('producao'));

  delegar(quadro, 'click', '[data-producao-mover]', (_evento, botao) => {
    try {
      atualizarEtapaPedido(botao.dataset.pedido, botao.dataset.producaoMover);
      atualizar();
      aoAtualizar();
    } catch (erro) {
      aoFalhar(erro instanceof Error ? erro : new Error('Não foi possível atualizar a etapa do pedido.'));
    }
  });

  atualizar();
  return { atualizar };
}

function renderizarQuadro(quadro, pedidos) {
  quadro.replaceChildren(...ETAPAS.map((etapa) => criarColuna(etapa, pedidos)));
}

function criarColuna(etapa, pedidos) {
  const coluna = criarElemento('section', {
    classes: ['painel-producao__coluna'],
    atributos: { 'aria-label': etapa.titulo },
  });
  const pedidosDaEtapa = pedidos.filter((pedido) => pedido.etapa === etapa.id);
  const cabecalho = criarElemento('h2', { classes: ['painel-producao__cabecalho'] });
  cabecalho.append(
    criarElemento('span', {
      classes: ['painel-producao__indicador', `painel-producao__indicador--${etapa.cor}`],
      atributos: { 'aria-hidden': 'true' },
    }),
    criarElemento('span', { texto: etapa.titulo }),
    criarElemento('span', {
      classes: ['painel-producao__contador'],
      texto: String(pedidosDaEtapa.length),
      atributos: {
        'aria-label': `${pedidosDaEtapa.length} ${pedidosDaEtapa.length === 1 ? 'pedido' : 'pedidos'}`,
      },
    }),
  );
  coluna.append(cabecalho);

  if (pedidosDaEtapa.length) {
    coluna.append(...pedidosDaEtapa.map((pedido) => criarCartao(pedido)));
  } else {
    coluna.append(criarElemento('p', {
      classes: ['painel-producao__vazio'],
      texto: 'Nenhum produto recheado!',
    }));
  }
  return coluna;
}

function criarCartao(pedido) {
  const cartao = criarElemento('article', { classes: ['painel-producao__cartao'] });
  const topo = criarElemento('div', { classes: ['painel-producao__topo'] });
  topo.append(
    criarElemento('strong', { classes: ['painel-producao__cliente'], texto: pedido.cliente }),
    criarElemento('span', { classes: ['etiqueta-tipo'], texto: pedido.tipo }),
  );

  cartao.append(
    topo,
    criarElemento('h3', { classes: ['painel-producao__numero'], texto: `#${pedido.numero}` }),
    criarElemento('p', { classes: ['painel-producao__resumo'], texto: pedido.resumo }),
    criarElemento('p', {
      classes: ['painel-producao__quantidade'],
      texto: pedido.quantidade || pedido.resumo,
    }),
    criarEntrega(pedido),
    criarAcoes(pedido),
  );
  return cartao;
}

function criarEntrega(pedido) {
  const entrega = criarElemento('div', { classes: ['painel-producao__entrega'] });
  const valor = `${pedido.data ?? pedido.entrega} · ${pedido.horario}`;

  if (pedido.tooltipEntrega) {
    const idTooltip = `producao-tooltip-${pedido.numero}`;
    const indicador = criarElemento('span', {
      classes: [
        'painel-producao__data-indicador',
        ...(pedido.atrasado ? ['painel-producao__data-indicador--atrasado'] : []),
      ],
      atributos: { tabindex: '0', 'aria-describedby': idTooltip },
    });
    indicador.append(
      criarElemento('strong', { texto: valor }),
      criarElemento('span', {
        classes: ['painel-producao__tooltip'],
        atributos: { id: idTooltip, role: 'tooltip' },
        texto: pedido.tooltipEntrega,
      }),
    );
    entrega.append(indicador);
  } else {
    entrega.append(criarElemento('strong', { texto: valor }));
  }
  return entrega;
}

function criarAcoes(pedido) {
  const acoes = ACOES_ETAPA[pedido.etapa];
  const rodape = criarElemento('div', { classes: ['painel-producao__acoes'] });

  if (acoes.anterior) {
    rodape.append(criarBotaoAcao(pedido.numero, acoes.anterior, '← Voltar', true));
  }
  if (acoes.proxima) {
    rodape.append(criarBotaoAcao(pedido.numero, acoes.proxima, acoes.texto));
  } else if (acoes.concluir) {
    rodape.append(criarBotaoAcao(pedido.numero, 'concluido', acoes.texto));
  }
  return rodape;
}

function criarBotaoAcao(numeroPedido, proximaEtapa, texto, secundario = false) {
  return criarElemento('button', {
    classes: ['botao', 'botao--contorno', 'painel-producao__acao', ...(secundario ? ['painel-producao__acao--secundaria'] : [])],
    atributos: { type: 'button', 'data-producao-mover': proximaEtapa, 'data-pedido': numeroPedido },
    texto,
  });
}