import { obterPedidos } from '../services/pedidos-painel-api-service.js';
import { selecionar } from '../core/dom.js';

export function atualizarIndicadorPedidosPendentes(pedidos) {
  const indicador = selecionar('[data-painel-novos]');
  if (!indicador) return;

  const quantidade = pedidos.filter((pedido) => pedido.status === 'pendente').length;
  indicador.textContent = `${quantidade} ${quantidade === 1 ? 'pedido pendente' : 'pedidos pendentes'}`;
}

export function indicarFalhaPedidosPendentes() {
  const indicador = selecionar('[data-painel-novos]');
  if (indicador) indicador.textContent = 'Pedidos indisponíveis';
}

export async function carregarIndicadorPedidosPendentes() {
  try {
    atualizarIndicadorPedidosPendentes(await obterPedidos());
  } catch (erro) {
    indicarFalhaPedidosPendentes();
    console.error('Não foi possível carregar os pedidos pendentes para o cabeçalho.', erro);
  }
}
