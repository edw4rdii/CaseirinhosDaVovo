import { PEDIDOS_PENDENTES } from '../../../data/mocks/pedidos.js';
import { DETALHES_PEDIDOS_DEMONSTRATIVOS } from '../../../data/mocks/detalhes-pedidos.js';
import { montarParciais } from '../core/partials.js';
import { selecionar, criarElemento } from '../core/dom.js';
import { ouvir } from '../core/eventos.js';
import { ligarAbas } from '../components/abas.js';
import { ligarPainelLateral } from '../components/painel-lateral.js';
import { ligarModalEnviarOrcamento } from '../components/modal.js';
import { ligarModalRecusarPedido } from '../components/modal-recusar-pedido.js';
import { ligarPainelControleProducao } from './painel-controle-producao.js';

export async function iniciarPainelPedidos() {
  await montarParciais();
  ligarPainelControleProducao(selecionar('[data-quadro-producao]'));
  ligarAbas(selecionar('[data-abas]'), {
    aoSelecionar: (aba) => atualizarVisualizacaoProducao(aba.dataset.aba === 'producao'),
  });
  ligarLista();
  let painelLateral;
  const modalOrcamento = ligarModalEnviarOrcamento({
    aoVoltar: () => painelLateral.reabrir(),
  });
  const modalRecusa = ligarModalRecusarPedido({
    aoVoltar: () => painelLateral.reabrir(),
  });
  painelLateral = ligarPainelLateral({
    pedidos: PEDIDOS_PENDENTES,
    detalhesDemonstrativos: DETALHES_PEDIDOS_DEMONSTRATIVOS,
    aoSolicitarOrcamento: modalOrcamento.abrir,
    aoSolicitarRecusa: modalRecusa.abrir,
  });
}

function atualizarVisualizacaoProducao(estaEmProducao) {
  const pagina = selecionar('.painel-pedidos__lista');
  const titulo = selecionar('[data-pedidos-titulo]');
  const subtitulo = selecionar('[data-pedidos-subtitulo]');
  const aviso = selecionar('.painel-pedidos__aviso');
  const indicadores = selecionar('[data-pedidos-indicadores]');
  const conteudoPedidos = selecionar('[data-pedidos-conteudo]');
  const quadroProducao = selecionar('[data-quadro-producao]');

  if (!pagina || !titulo || !subtitulo || !aviso || !indicadores || !conteudoPedidos || !quadroProducao) return;

  pagina.classList.toggle('painel-pedidos__lista--producao', estaEmProducao);
  titulo.textContent = estaEmProducao ? 'Pedidos - Em produção' : 'Pedidos';
  subtitulo.textContent = estaEmProducao
    ? 'Acompanhe o progresso do pedido, marque etapas e finalize a produção do pedido.'
    : 'Acompanhe as encomendas, envie orçamentos e confirme a produção.';
  aviso.hidden = estaEmProducao;
  indicadores.hidden = estaEmProducao;
  conteudoPedidos.hidden = estaEmProducao;
  quadroProducao.hidden = !estaEmProducao;
}

function normalizar(texto) {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace('#', '')
    .toLocaleLowerCase('pt-BR');
}

function criarCelula(...filhos) {
  const celula = criarElemento('td');
  celula.append(...filhos);
  return celula;
}

function criarBloco(classe, filhos) {
  const bloco = criarElemento('div', { classes: [classe] });
  bloco.append(...filhos);
  return bloco;
}

function criarLinhaPedido(pedido) {
  const linha = criarElemento('tr');
  const previsao = criarElemento('span', {
    classes: ['painel-pedidos__previsao', ...(pedido.urgente ? ['painel-pedidos__previsao--urgente'] : [])],
    texto: pedido.previsao,
  });
  const acao = criarCelula(criarElemento('button', {
    classes: ['link'],
    atributos: { type: 'button', 'data-pedido-detalhes': pedido.numero },
    texto: 'Ver detalhes',
  }));
  acao.className = 'painel-pedidos__acao';

  linha.append(
    criarCelula(criarElemento('span', { classes: ['painel-pedidos__numero'], texto: `#${pedido.numero}` })),
    criarCelula(criarBloco('painel-pedidos__cliente', [
      criarElemento('strong', { classes: ['painel-pedidos__nome'], texto: pedido.cliente }),
      criarElemento('span', { classes: ['painel-pedidos__telefone'], texto: pedido.telefone }),
    ])),
    criarCelula(criarBloco('painel-pedidos__resumo', [
      criarElemento('span', { classes: ['etiqueta-tipo'], texto: pedido.tipo }),
      criarElemento('span', { classes: ['painel-pedidos__descricao'], texto: pedido.resumo }),
    ])),
    criarCelula(criarBloco('painel-pedidos__entrega', [
      criarElemento('strong', { classes: ['painel-pedidos__data'], texto: `${pedido.entrega} · ${pedido.horario}` }),
      previsao,
    ])),
    criarCelula(criarElemento('span', {
      classes: ['etiqueta-status', 'etiqueta-status--pendente'],
      texto: 'Pendente de aprovação',
    })),
    acao,
  );
  return linha;
}

function criarLinhaVazia() {
  const linha = criarElemento('tr');
  linha.append(criarElemento('td', {
    classes: ['painel-pedidos__vazio'],
    atributos: { colspan: '6' },
    texto: 'Nenhum pedido encontrado.',
  }));
  return linha;
}

function ligarLista() {
  const lista = selecionar('[data-pedidos-lista]');
  const busca = selecionar('[data-pedidos-busca]');
  const filtroTipo = selecionar('[data-pedidos-tipo]');
  const contagem = selecionar('[data-pedidos-contagem]');
  if (!lista || !busca || !filtroTipo || !contagem) return;

  function atualizarLista() {
    const consulta = normalizar(busca.value.trim());
    const tipo = filtroTipo.value;
    const filtrados = PEDIDOS_PENDENTES.filter((pedido) => {
      const correspondeBusca = [pedido.numero, pedido.cliente, pedido.tipo, pedido.resumo]
        .some((valor) => normalizar(valor).includes(consulta));
      return correspondeBusca && (!tipo || pedido.tipo === tipo);
    });

    lista.replaceChildren(...(filtrados.length ? filtrados.map(criarLinhaPedido) : [criarLinhaVazia()]));
    contagem.textContent = filtrados.length
      ? `Mostrando 1–${filtrados.length} de ${filtrados.length} pedidos`
      : 'Mostrando 0 de 0 pedidos';
  }

  ouvir(busca, 'input', atualizarLista);
  ouvir(filtroTipo, 'change', atualizarLista);
  atualizarLista();
}

iniciarPainelPedidos();
