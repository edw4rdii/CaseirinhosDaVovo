import { requisitar } from './api.js';

const STATUS_PARA_CALENDARIO = {
  pendente: 'pendente',
  aguardando_cliente: 'aguardando',
  em_producao: 'producao',
};

// Busca os pedidos com entrega no período (AAAA-MM-DD) e já devolve no formato que o calendário consome.
// Pedidos concluídos ou recusados não aparecem: o calendário mostra a carga de produção futura.
export async function obterEntregas({ dataInicio, dataFim }) {
  const pedidos = await requisitar(`/pedidos?dataInicio=${dataInicio}&dataFim=${dataFim}`);
  return pedidos
    .filter((pedido) => Boolean(STATUS_PARA_CALENDARIO[pedido.status]))
    .map(paraEntregaCalendario);
}

function paraEntregaCalendario(pedido) {
  const dataEntrega = new Date(pedido.dataEntrega);
  return {
    pedidoId: pedido.numero,
    cliente: pedido.cliente?.nome ?? '',
    data: dataEntrega.toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' }),
    horario: dataEntrega.toLocaleTimeString('pt-BR', {
      timeZone: 'America/Sao_Paulo',
      hour: '2-digit',
      minute: '2-digit',
    }),
    resumo: resumirPedido(pedido),
    status: STATUS_PARA_CALENDARIO[pedido.status],
  };
}

function resumirPedido(pedido) {
  if (pedido.encomenda) return `${pedido.encomenda.tamanho} • ${pedido.encomenda.sabor}`;
  const [primeiro, ...resto] = pedido.itens ?? [];
  if (!primeiro) return '';
  return `${primeiro.quantidade}x ${primeiro.nome}${resto.length ? ` +${resto.length}` : ''}`;
}
