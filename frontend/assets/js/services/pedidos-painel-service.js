import { PEDIDOS_PENDENTES } from '../../../data/mocks/pedidos.js';
import { PEDIDOS_EM_PRODUCAO } from '../../../data/mocks/pedidos-producao.js';

const CHAVE_PEDIDOS = 'caseirinhos:painel:pedidos:v1';
const STATUS_VALIDOS = ['pendente', 'aguardando-cliente', 'producao', 'concluido', 'recusado'];
const TRANSICOES_PERMITIDAS = {
  pendente: ['aguardando-cliente', 'recusado'],
  'aguardando-cliente': ['producao'],
  producao: ['concluido'],
  concluido: [],
  recusado: [],
};
const ETAPAS_PRODUCAO = ['massa-feita', 'foi-recheado', 'decoracao-feita', 'toques-finais'];

let pedidosEmMemoria = null;

export function obterPedidosPainel() {
  if (!pedidosEmMemoria) pedidosEmMemoria = carregarPedidos();
  return pedidosEmMemoria.map((pedido) => ({ ...pedido }));
}

export function obterPedidosPorStatus(status) {
  return obterPedidosPainel().filter((pedido) => pedido.status === status);
}

export function atualizarStatusPedido(numero, status, atualizacoes = {}) {
  const pedidos = obterPedidosPainel();
  const pedido = pedidos.find((item) => item.numero === String(numero));
  if (!pedido) throw new Error(`O pedido #${numero} não foi encontrado.`);
  if (!STATUS_VALIDOS.includes(status)) throw new Error('O novo status do pedido é inválido.');
  if (!TRANSICOES_PERMITIDAS[pedido.status].includes(status)) {
    throw new Error(`Não é possível alterar o status de "${pedido.status}" para "${status}".`);
  }

  Object.assign(pedido, atualizacoes, { status });
  if (status === 'producao' && !pedido.etapa) pedido.etapa = 'massa-feita';
  salvarPedidos(pedidos);
  return { ...pedido };
}

export function atualizarEtapaPedido(numero, etapa) {
  const pedidos = obterPedidosPainel();
  const pedido = pedidos.find((item) => item.numero === String(numero));
  if (!pedido) throw new Error(`O pedido #${numero} não foi encontrado.`);
  if (pedido.status !== 'producao') throw new Error('Este pedido não está em produção.');
  if (etapa !== 'concluido' && !ETAPAS_PRODUCAO.includes(etapa)) {
    throw new Error('A etapa de produção informada é inválida.');
  }

  if (etapa === 'concluido') {
    pedido.status = 'concluido';
    pedido.concluidoEm = new Date().toISOString();
  } else {
    pedido.etapa = etapa;
  }
  salvarPedidos(pedidos);
  return { ...pedido };
}

function carregarPedidos() {
  let serializados;
  try {
    serializados = window.localStorage.getItem(CHAVE_PEDIDOS);
  } catch {
    throw new Error('Não foi possível acessar os pedidos salvos neste navegador.');
  }
  if (serializados !== null) {
    let pedidos;
    try {
      pedidos = JSON.parse(serializados);
    } catch {
      throw new Error('Os pedidos salvos estão inválidos. Limpe os dados do painel de pedidos e tente novamente.');
    }
    if (!Array.isArray(pedidos) || !pedidos.every(pedidoValido)) {
      throw new Error('Os pedidos salvos estão inválidos. Limpe os dados do painel de pedidos e tente novamente.');
    }
    return pedidos;
  }
  return criarPedidosDemonstrativos();
}

function criarPedidosDemonstrativos() {
  const pendentes = PEDIDOS_PENDENTES.map((pedido) => ({
    ...pedido,
    numero: String(pedido.numero),
    status: 'pendente',
  }));
  const emProducao = PEDIDOS_EM_PRODUCAO.map((pedido) => ({
    ...pedido,
    numero: String(pedido.numero),
    entrega: pedido.data,
    status: 'producao',
  }));
  const pedidosPorNumero = new Map();
  [...emProducao, ...pendentes].forEach((pedido) => pedidosPorNumero.set(pedido.numero, pedido));
  return [...pedidosPorNumero.values()];
}

function salvarPedidos(pedidos) {
  try {
    window.localStorage.setItem(CHAVE_PEDIDOS, JSON.stringify(pedidos));
  } catch {
    throw new Error('Não foi possível salvar as alterações do pedido. Verifique o espaço disponível no navegador e tente novamente.');
  }
  pedidosEmMemoria = pedidos;
}

function pedidoValido(pedido) {
  return Boolean(
    pedido
    && typeof pedido === 'object'
    && typeof pedido.numero === 'string'
    && typeof pedido.cliente === 'string'
    && typeof pedido.status === 'string'
    && STATUS_VALIDOS.includes(pedido.status)
    && typeof pedido.entrega === 'string'
    && typeof pedido.horario === 'string',
  );
}
