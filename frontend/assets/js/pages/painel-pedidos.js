import { montarParciais } from '../core/partials.js';
import { exigirAdmin } from '../core/guarda.js';
import { ligarSair } from '../components/cabecalho.js';
import { selecionar, criarElemento, selecionarTodos } from '../core/dom.js';
import { ouvir } from '../core/eventos.js';
import { ligarAbas } from '../components/abas.js';
import { ligarPainelLateral } from '../components/painel-lateral.js';
import { ligarModalEnviarOrcamento } from '../components/modal.js';
import { ligarModalRecusarPedido } from '../components/modal-recusar-pedido.js';
import { ligarPainelControleProducao } from './painel-controle-producao.js';
import { mascararTelefone } from '../utils/mascaras.js';
import {
  atualizarIndicadorPedidosPendentes,
  indicarFalhaPedidosPendentes,
} from '../components/indicador-pedidos-pendentes.js';
import {
  confirmarCliente,
  enviarOrcamento,
  obterPedidos,
  recusarPedido,
} from '../services/pedidos-painel-api-service.js';

const ROTULOS_STATUS = {
  pendente: 'Pendente de aprovação',
  'aguardando-cliente': 'Aguardando cliente',
  producao: 'Em produção',
  concluido: 'Concluído',
  recusado: 'Recusado',
};

const ESTADOS_VAZIOS = {
  pendente: {
    titulo: 'Nenhum pedido pendente',
    descricao: 'Quando um cliente enviar uma encomenda, ela aparece aqui para você analisar.',
  },
  'aguardando-cliente': {
    titulo: 'Nenhum pedido aguardando cliente',
    descricao: 'Os pedidos com orçamento enviado aparecerão aqui até a confirmação do cliente.',
  },
  concluido: {
    titulo: 'Nenhum pedido concluído',
    descricao: 'Os pedidos aparecerão aqui quando a produção for finalizada.',
  },
  recusado: {
    titulo: 'Nenhum pedido recusado',
    descricao: 'Os pedidos recusados aparecerão aqui com o motivo registrado.',
  },
};

const ESTADO_VAZIO_FILTRO = {
  titulo: 'Nenhum pedido encontrado',
  descricao: 'Tente ajustar ou limpar os filtros para encontrar pedidos.',
};

export async function iniciarPainelPedidos() {
  if (!(await exigirAdmin())) return;
  await montarParciais();
  ligarSair('pages/auth/login.html');
  ouvir(document, 'click', (evento) => {
    const botao = evento.target.closest('[data-notificacao-fechar]');
    if (botao) botao.closest('[data-notificacao]')?.classList.add('oculto');
  });

  let pedidos;
  try {
    pedidos = await obterPedidos();
  } catch (erro) {
    indicarFalhaPedidosPendentes();
    const feedback = selecionar('[data-pedidos-feedback]');
    if (feedback) {
      selecionar('[data-pedidos-feedback-texto]', feedback).textContent = erro.message;
      feedback.classList.remove('oculto');
      feedback.classList.add('aviso--erro');
      feedback.setAttribute('role', 'alert');
    }
    console.error(erro);
    return;
  }
  atualizarIndicadorPedidosPendentes(pedidos);

  const feedback = selecionar('[data-pedidos-feedback]');
  const textoFeedback = feedback ? selecionar('[data-pedidos-feedback-texto]', feedback) : null;
  const mostrarFeedback = (mensagem, erro = false) => {
    if (!feedback || !textoFeedback) return;
    textoFeedback.textContent = mensagem;
    feedback.classList.toggle('aviso--erro', erro);
    feedback.classList.remove('oculto');
    feedback.setAttribute('role', erro ? 'alert' : 'status');
  };
  const atualizarPedidos = async () => {
    try {
      const atuais = await obterPedidos();
      pedidos.splice(0, pedidos.length, ...atuais);
      atualizarIndicadorPedidosPendentes(pedidos);
      atualizarContadores(pedidos);
      atualizarVisualizacao(statusAtual, pedidos);
      atualizarLista();
      producao.renderizar(pedidos);
    } catch (erro) {
      mostrarFeedback(erro.message, true);
    }
  };

  const producao = ligarPainelControleProducao(selecionar('[data-quadro-producao]'), {
    aoAtualizar: () => atualizarPedidos(),
    aoFalhar: (erro) => mostrarFeedback(erro.message, true),
  });
  let statusAtual = 'pendente';
  const atualizarLista = criarAtualizadorLista(pedidos, {
    async aoConfirmarCliente(numero) {
      try {
        const pedido = pedidos.find((item) => item.numero === String(numero));
        if (!pedido) throw new Error(`O pedido #${numero} não foi encontrado.`);
        await confirmarCliente(pedido.id);
        await atualizarPedidos();
        selecionarAba('producao');
        mostrarFeedback(`O pedido #${numero} foi movido para produção.`);
      } catch (erro) {
        mostrarFeedback(erro.message, true);
      }
    },
  });

  ligarAbas(selecionar('[data-abas]'), {
    aoSelecionar: (aba) => {
      statusAtual = aba.dataset.aba;
      atualizarVisualizacao(statusAtual, pedidos);
      atualizarLista();
    },
  });

  let painelLateral;
  const modalOrcamento = ligarModalEnviarOrcamento({
    aoVoltar: () => painelLateral.reabrir(),
    async aoEnviar(dados) {
      await enviarOrcamento(dados.pedido.id, {
        valor: dados.orcamento.total,
        mensagem: dados.mensagem,
      });
      await atualizarPedidos();
      selecionarAba('aguardando-cliente');
      mostrarFeedback(`O orçamento do pedido #${dados.pedido.numero} foi enviado.`);
    },
  });
  const modalRecusa = ligarModalRecusarPedido({
    aoVoltar: () => painelLateral.reabrir(),
    async aoConfirmar(dados) {
      await recusarPedido(dados.pedido.id, {
        motivo: dados.motivo,
        mensagem: dados.mensagem,
        novaDataProposta: dados.proporData ? `${dados.data}T${dados.horario}` : undefined,
      });
      await atualizarPedidos();
      selecionarAba('recusado');
      mostrarFeedback(`O pedido #${dados.pedido.numero} foi recusado.`);
    },
  });
  painelLateral = ligarPainelLateral({
    pedidos,
    aoSolicitarOrcamento: modalOrcamento.abrir,
    aoSolicitarRecusa: modalRecusa.abrir,
  });

  atualizarContadores(pedidos);
  atualizarVisualizacao(statusAtual, pedidos);
  atualizarLista();
  producao.renderizar(pedidos);
}

function atualizarVisualizacao(status, pedidos) {
  const estaEmProducao = status === 'producao';
  const pagina = selecionar('.painel-pedidos__lista');
  const titulo = selecionar('[data-pedidos-titulo]');
  const subtitulo = selecionar('[data-pedidos-subtitulo]');
  const aviso = selecionar('.painel-pedidos__aviso');
  const indicadores = selecionar('[data-pedidos-indicadores]');
  const conteudoPedidos = selecionar('[data-pedidos-conteudo]');
  const quadroProducao = selecionar('[data-quadro-producao]');

  if (!pagina || !titulo || !subtitulo || !aviso || !indicadores || !conteudoPedidos || !quadroProducao) return;

  const pedidosUrgentes = obterPedidosUrgentes(pedidos);
  pagina.classList.toggle('painel-pedidos__lista--producao', estaEmProducao);
  titulo.textContent = estaEmProducao
    ? 'Pedidos - Em produção'
    : `Pedidos - ${ROTULOS_STATUS[status] ?? 'Pedidos'}`;
  subtitulo.textContent = estaEmProducao
    ? 'Acompanhe o progresso do pedido, marque etapas e finalize a produção do pedido.'
    : textoAjudaStatus(status);
  aviso.hidden = status !== 'pendente' || pedidosUrgentes.length === 0;
  const textoAviso = selecionar('[data-pedidos-aviso-urgente-texto]', aviso);
  if (textoAviso && pedidosUrgentes.length > 0) {
    const primeiroUrgente = pedidosUrgentes[0];
    const quantidade = pedidosUrgentes.length;
    textoAviso.textContent = `Há ${quantidade} pedido${quantidade === 1 ? '' : 's'} com entrega em até 3 dias. Responda primeiro o pedido #${primeiroUrgente.numero}.`;
  }
  indicadores.hidden = estaEmProducao;
  conteudoPedidos.hidden = estaEmProducao;
  quadroProducao.hidden = !estaEmProducao;
  const caption = selecionar('[data-pedidos-caption]');
  if (caption) caption.textContent = `Pedidos: ${ROTULOS_STATUS[status] ?? status}`;
}

function textoAjudaStatus(status) {
  const textos = {
    pendente: 'Revise as encomendas e envie orçamento ou recuse o pedido.',
    'aguardando-cliente': 'Acompanhe os orçamentos enviados e registre quando o cliente confirmar.',
    concluido: 'Pedidos com a produção finalizada.',
    recusado: 'Pedidos recusados e o motivo registrado.',
  };
  return textos[status] ?? 'Acompanhe as encomendas por situação.';
}

function selecionarAba(status) {
  const aba = selecionar(`[data-abas] [data-aba="${status}"]`);
  if (aba) aba.click();
}

function atualizarContadores(pedidos) {
  selecionarTodos('[data-pedidos-contagem-status]').forEach((contador) => {
    const quantidade = pedidos.filter((pedido) => pedido.status === contador.dataset.pedidosContagemStatus).length;
    contador.textContent = String(quantidade);
  });
  const pedidosProduzindoAmanha = pedidos.filter((pedido) => (
    pedido.status === 'producao' && pedido.diasAteEntrega === 1
  )).length;
  const producaoAmanha = selecionar('[data-pedidos-producao-amanha]');
  if (producaoAmanha) producaoAmanha.textContent = String(pedidosProduzindoAmanha);

  const pedidosAtivos = pedidos.filter((pedido) => (
    ['pendente', 'aguardando-cliente', 'producao'].includes(pedido.status)
  ));
  const entregasEmSeteDias = pedidosAtivos.filter((pedido) => (
    pedido.diasAteEntrega >= 0 && pedido.diasAteEntrega <= 7
  )).length;
  const contadorEntregas = selecionar('[data-pedidos-entregas-sete-dias]');
  if (contadorEntregas) contadorEntregas.textContent = String(entregasEmSeteDias);

  const urgentes = selecionar('[data-pedidos-pendentes-urgentes]');
  if (urgentes) {
    urgentes.textContent = String(obterPedidosUrgentes(pedidos).length);
  }
}

function obterPedidosUrgentes(pedidos) {
  return pedidos
    .filter((pedido) => pedido.status === 'pendente' && pedido.urgente)
    .sort((a, b) => a.diasAteEntrega - b.diasAteEntrega);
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
  const motivosRecusa = {
    data: 'Data indisponível',
    capacidade: 'Limite de produção',
    produto: 'Produto indisponível',
    outro: 'Outro motivo',
  };
  const previsao = criarElemento('span', {
    classes: ['painel-pedidos__previsao', ...(pedido.urgente ? ['painel-pedidos__previsao--urgente'] : [])],
    texto: pedido.status === 'recusado'
      ? motivosRecusa[pedido.motivoRecusa] ?? 'Motivo não informado'
      : pedido.previsao ?? '',
  });
  const botaoDetalhes = criarElemento('button', {
    classes: ['link'],
    atributos: { type: 'button', 'data-pedido-detalhes': pedido.numero },
    texto: 'Ver detalhes',
  });
  const acoes = [botaoDetalhes];
  if (pedido.status === 'aguardando-cliente') {
    acoes.push(criarElemento('button', {
      classes: ['link'],
      atributos: { type: 'button', 'data-pedido-confirmar': pedido.numero },
      texto: 'Cliente confirmou',
    }));
  }
  const acao = criarCelula(...acoes);
  acao.className = 'painel-pedidos__acao';

  linha.append(
    criarCelula(criarElemento('span', { classes: ['painel-pedidos__numero'], texto: `#${pedido.numero}` })),
    criarCelula(criarBloco('painel-pedidos__cliente', [
      criarElemento('strong', { classes: ['painel-pedidos__nome'], texto: pedido.cliente }),
      criarElemento('span', { classes: ['painel-pedidos__telefone'], texto: mascararTelefone(pedido.telefone) }),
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
      classes: ['etiqueta-status', `etiqueta-status--pedido-${pedido.status}`],
      texto: ROTULOS_STATUS[pedido.status] ?? pedido.status,
    })),
    acao,
  );
  return linha;
}

function criarLinhaVazia(status, filtrosAtivos) {
  const linha = criarElemento('tr');
  const estado = filtrosAtivos ? ESTADO_VAZIO_FILTRO : ESTADOS_VAZIOS[status];
  const conteudo = criarElemento('div', { classes: ['painel-pedidos__estado-vazio'] });
  conteudo.append(
    criarElemento('h2', {
      classes: ['painel-pedidos__estado-vazio-titulo'],
      texto: estado?.titulo ?? 'Nenhum pedido encontrado',
    }),
    criarElemento('p', {
      classes: ['painel-pedidos__estado-vazio-descricao'],
      texto: estado?.descricao ?? 'Os pedidos desta situação aparecerão aqui.',
    }),
  );
  const celula = criarElemento('td', {
    classes: ['painel-pedidos__vazio'],
    atributos: { colspan: '6' },
  });
  celula.append(conteudo);
  linha.append(celula);
  return linha;
}

function criarAtualizadorLista(pedidos, { aoConfirmarCliente }) {
  const lista = selecionar('[data-pedidos-lista]');
  const busca = selecionar('[data-pedidos-busca]');
  const filtroTipo = selecionar('[data-pedidos-tipo]');
  const contagem = selecionar('[data-pedidos-contagem]');
  const tabela = lista?.closest('table');
  const paginacao = contagem?.closest('.painel-pedidos__paginacao');
  if (!lista || !busca || !filtroTipo || !contagem || !tabela || !paginacao) return () => {};

  function atualizarLista() {
    const status = selecionar('[data-abas] [aria-pressed="true"]')?.dataset.aba ?? 'pendente';
    if (status === 'producao') return;

    const consulta = normalizar(busca.value.trim());
    const tipo = filtroTipo.value;
    const filtrados = pedidos.filter((pedido) => {
      if (pedido.status !== status) return false;
      const correspondeBusca = [pedido.numero, pedido.cliente, pedido.tipo, pedido.resumo]
        .some((valor) => normalizar(valor).includes(consulta));
      return correspondeBusca && (!tipo || pedido.tipo === tipo);
    });

    const filtrosAtivos = Boolean(consulta || tipo);
    const vazia = filtrados.length === 0;
    tabela.classList.toggle('painel-pedidos__tabela--vazia', vazia);
    paginacao.hidden = vazia;
    lista.replaceChildren(...(filtrados.length
      ? filtrados.map(criarLinhaPedido)
      : [criarLinhaVazia(status, filtrosAtivos)]));
    contagem.textContent = filtrados.length
      ? `Mostrando 1–${filtrados.length} de ${filtrados.length} pedidos`
      : 'Mostrando 0 de 0 pedidos';
  }

  ouvir(busca, 'input', atualizarLista);
  ouvir(filtroTipo, 'change', atualizarLista);
  ouvir(lista, 'click', (evento) => {
    const botao = evento.target.closest('[data-pedido-confirmar]');
    if (botao) aoConfirmarCliente(botao.dataset.pedidoConfirmar);
  });
  return atualizarLista;
}

iniciarPainelPedidos();
