import { requisitar } from './api.js';

const STATUS_PARA_PAINEL = {
  pendente: 'pendente',
  aguardando_cliente: 'aguardando-cliente',
  em_producao: 'producao',
  concluido: 'concluido',
  recusado: 'recusado',
};

const ROTULOS_RECEBIMENTO = {
  retirada: 'Retirada na loja',
  entrega: 'Entrega',
};

// Busca todos os pedidos (todas as abas da tela vêm de uma única chamada) e já
// devolve no formato que painel-pedidos.js, painel-controle-producao.js e
// painel-lateral.js consomem.
export async function obterPedidos() {
  const pedidos = await requisitar('/pedidos');
  return pedidos.map(paraPedidoPainel);
}

function paraPedidoPainel(pedido) {
  const dataEntrega = new Date(pedido.dataEntrega);
  const dias = diasAteEntrega(dataEntrega);
  const atrasado = dias < 0;
  const urgente = pedido.status === 'pendente' && !atrasado && dias <= 3;

  return {
    id: pedido._id,
    numero: String(pedido.numero),
    cliente: pedido.cliente?.nome ?? '',
    telefone: pedido.cliente?.telefone ?? '',
    tipo: pedido.encomenda ? 'Bolo por encomenda' : 'Catálogo',
    tipoRecebimento: ROTULOS_RECEBIMENTO[pedido.tipo] ?? 'Não informado',
    ehEntrega: pedido.tipo === 'entrega',
    endereco: pedido.endereco ?? null,
    resumo: resumirPedido(pedido),
    quantidade: pedido.encomenda ? pedido.encomenda.tamanho : `${somarItens(pedido.itens)} unidades`,
    entrega: dataEntrega.toLocaleDateString('pt-BR'),
    data: dataEntrega.toLocaleDateString('pt-BR'),
    diasAteEntrega: dias,
    horario: dataEntrega.toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit',
    }),
    previsao: formatarPrevisao(dias, atrasado, urgente),
    urgente,
    atrasado,
    tooltipEntrega: atrasado ? 'Pedido em atraso' : (dias <= 3 ? `Entrega em ${formatarDias(dias)}` : null),
    status: STATUS_PARA_PAINEL[pedido.status] ?? pedido.status,
    etapa: pedido.etapaProducao,
    motivoRecusa: pedido.recusa?.motivo ?? null,
    mensagemRecusa: pedido.recusa?.mensagem ?? '',
    encomenda: pedido.encomenda,
    itens: pedido.itens ?? [],
    total: pedido.total,
    observacoes: pedido.observacoes ?? '',
    orcamento: pedido.orcamento,
    criadoEm: pedido.criadoEm,
  };
}

function resumirPedido(pedido) {
  if (pedido.encomenda) return `${pedido.encomenda.tamanho} • ${pedido.encomenda.sabor}`;
  const [primeiro, ...resto] = pedido.itens ?? [];
  if (!primeiro) return '';
  return `${primeiro.quantidade}x ${primeiro.nome}${resto.length ? ` +${resto.length}` : ''}`;
}

function somarItens(itens) {
  return (itens ?? []).reduce((soma, item) => soma + item.quantidade, 0);
}

function formatarDias(dias) {
  return `${dias} dia${dias === 1 ? '' : 's'}`;
}

function formatarPrevisao(dias, atrasado, urgente) {
  if (atrasado) return 'Atrasado';
  return urgente ? `Urgente · em ${formatarDias(dias)}` : `Em ${formatarDias(dias)}`;
}

function diasAteEntrega(dataEntrega) {
  const hoje = inicioDoDiaSP(new Date());
  const entrega = inicioDoDiaSP(dataEntrega);
  return Math.round((entrega - hoje) / 86400000);
}

function inicioDoDiaSP(data) {
  const chave = data.toLocaleDateString('en-CA');
  return new Date(`${chave}T00:00:00`);
}

async function enviarStatus(id, corpo) {
  return requisitar(`/pedidos/${id}/status`, {
    metodo: 'PATCH',
    corpo: JSON.stringify(corpo),
    cabecalhos: { 'Content-Type': 'application/json' },
  });
}

export async function confirmarCliente(id) {
  return enviarStatus(id, { status: 'em_producao' });
}

// valor em reais (o que a tela calcula); a API espera centavos.
export async function enviarOrcamento(id, { valor, mensagem }) {
  return enviarStatus(id, {
    status: 'aguardando_cliente',
    orcamento: { valor: Math.round(valor * 100), mensagem },
  });
}

export async function recusarPedido(id, { motivo, mensagem, novaDataProposta }) {
  return enviarStatus(id, {
    status: 'recusado',
    recusa: {
      motivo,
      mensagem,
      ...(novaDataProposta ? { novaDataProposta } : {}),
    },
  });
}

// "concluido" não é uma etapa de produção — é o status final, por isso vai pra rota de status.
export async function atualizarEtapa(id, etapa) {
  if (etapa === 'concluido') return enviarStatus(id, { status: 'concluido' });
  return requisitar(`/pedidos/${id}/etapa`, {
    metodo: 'PATCH',
    corpo: JSON.stringify({ etapa }),
    cabecalhos: { 'Content-Type': 'application/json' },
  });
}
