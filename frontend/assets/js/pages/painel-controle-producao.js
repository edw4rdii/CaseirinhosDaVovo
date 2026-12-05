import { criarElemento } from '../core/dom.js';
import { delegar } from '../core/eventos.js';
import { atualizarEtapa, obterPedidos } from '../services/pedidos-painel-api-service.js';

const ETAPAS = [
  { id: 'fila', titulo: 'Fila', cor: 'cinza', mensagemVazia: 'Nenhum pedido na fila.' },
  { id: 'massa_feita', titulo: 'Massa feita', cor: 'laranja', mensagemVazia: 'Nenhum pedido com a massa pronta.' },
  { id: 'recheado', titulo: 'Recheado', cor: 'roxo', mensagemVazia: 'Nenhum pedido recheado.' },
  { id: 'decorado', titulo: 'Decoração Feita', cor: 'azul', mensagemVazia: 'Nenhum pedido com a decoração finalizada.' },
  { id: 'toques_finais', titulo: 'Toques Finais', cor: 'verde', mensagemVazia: 'Nenhum pedido nos toques finais.' },
];

const ACOES_ETAPA = {
  fila: { proxima: 'massa_feita', texto: 'Massa feita →' },
  massa_feita: { anterior: 'fila', proxima: 'recheado', texto: 'Recheado →' },
  recheado: { anterior: 'massa_feita', proxima: 'decorado', texto: 'Decoração feita →' },
  decorado: { anterior: 'recheado', proxima: 'toques_finais', texto: 'Toques finais →' },
  toques_finais: { anterior: 'decorado', concluir: true, texto: '✓ Concluir' },
};

export function ligarPainelControleProducao(quadro, { aoAtualizar = () => {}, aoFalhar = () => {} } = {}) {
  if (!quadro) return { atualizar: () => {} };

  const atualizar = async () => {
    try {
      const pedidos = (await obterPedidos()).filter((pedido) => pedido.status === 'producao');
      renderizarQuadro(quadro, pedidos);
    } catch (erro) {
      aoFalhar(erro instanceof Error ? erro : new Error('Não foi possível carregar o quadro de produção.'));
    }
  };

  delegar(quadro, 'click', '[data-producao-mover]', async (_evento, botao) => {
    try {
      await atualizarEtapa(botao.dataset.pedidoId, botao.dataset.producaoMover);
      await atualizar();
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
      texto: etapa.mensagemVazia,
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
    rodape.append(criarBotaoAcao(pedido.id, acoes.anterior, '← Voltar', true));
  }
  if (acoes.proxima) {
    rodape.append(criarBotaoAcao(pedido.id, acoes.proxima, acoes.texto));
  } else if (acoes.concluir) {
    rodape.append(criarBotaoAcao(pedido.id, 'concluido', acoes.texto));
  }
  return rodape;
}

function criarBotaoAcao(idPedido, proximaEtapa, texto, secundario = false) {
  return criarElemento('button', {
    classes: ['botao', 'botao--contorno', 'painel-producao__acao', ...(secundario ? ['painel-producao__acao--secundaria'] : [])],
    atributos: { type: 'button', 'data-producao-mover': proximaEtapa, 'data-pedido-id': idPedido },
    texto,
  });
}