import { CATEGORIAS_POR_TIPO, LANCAMENTOS_FLUXO_CAIXA } from '../../../data/mocks/lancamentos-fluxo-caixa.js';

const CHAVE_LANCAMENTOS = 'caseirinhos:fluxo-caixa:lancamentos:v1';
const FORMAS_PAGAMENTO = {
  dinheiro: 'Dinheiro',
  pix: 'Pix',
  'cartao-credito': 'Cartão de crédito',
  'cartao-debito': 'Cartão de débito',
  boleto: 'Boleto',
  transferencia: 'Transferência bancária',
  'debito-automatico': 'Débito automático',
};
const STATUS_VALIDOS = ['pago', 'a-receber', 'a-pagar', 'vencido'];

let lancamentosEmMemoria = null;

export function obterLancamentosFluxoCaixa() {
  if (!lancamentosEmMemoria) {
    lancamentosEmMemoria = carregarLancamentos();
  }
  return [...lancamentosEmMemoria];
}

export function adicionarLancamentoFluxoCaixa(dados) {
  const lancamentos = obterLancamentosFluxoCaixa();
  const novoLancamento = {
    ...dados,
    id: gerarId(lancamentos),
    detalhe: criarDetalhe(dados),
  };
  persistirLancamentos([novoLancamento, ...lancamentos]);
  return novoLancamento;
}

export function atualizarLancamentoFluxoCaixa(id, dados) {
  const lancamentos = obterLancamentosFluxoCaixa();
  const indice = lancamentos.findIndex((lancamento) => lancamento.id === id);
  if (indice < 0) throw new Error('O lançamento que você tentou editar não foi encontrado.');

  const lancamentoAtualizado = {
    ...lancamentos[indice],
    ...dados,
    id,
    detalhe: criarDetalhe(dados),
  };
  const atualizados = [...lancamentos];
  atualizados[indice] = lancamentoAtualizado;
  persistirLancamentos(atualizados);
  return lancamentoAtualizado;
}

export function excluirLancamentoFluxoCaixa(id) {
  const lancamentos = obterLancamentosFluxoCaixa();
  const lancamento = lancamentos.find((item) => item.id === id);
  if (!lancamento) throw new Error('O lançamento que você tentou excluir não foi encontrado.');

  persistirLancamentos(lancamentos.filter((item) => item.id !== id));
  return lancamento;
}

export function resumirLancamentos(lancamentos) {
  return lancamentos.reduce((resumo, lancamento) => {
    if (lancamento.tipo === 'entrada') {
      resumo.totalEntradas += lancamento.valor;
      resumo.quantidadeEntradas += 1;
      if (lancamento.status === 'a-receber') resumo.totalAReceber += lancamento.valor;
    } else {
      resumo.totalSaidas += lancamento.valor;
      resumo.quantidadeSaidas += 1;
      if (lancamento.status === 'a-pagar') resumo.totalAPagar += lancamento.valor;
    }

    return resumo;
  }, {
    totalEntradas: 0,
    totalSaidas: 0,
    quantidadeEntradas: 0,
    quantidadeSaidas: 0,
    totalAReceber: 0,
    totalAPagar: 0,
  });
}

function carregarLancamentos() {
  let serializados;
  try {
    serializados = window.localStorage.getItem(CHAVE_LANCAMENTOS);
  } catch {
    throw new Error('Não foi possível acessar os lançamentos salvos neste navegador.');
  }

  if (serializados === null) return LANCAMENTOS_FLUXO_CAIXA.map((lancamento) => ({ ...lancamento }));

  let lancamentos;
  try {
    lancamentos = JSON.parse(serializados);
  } catch {
    throw new Error('Os lançamentos salvos estão inválidos. Limpe os dados do fluxo de caixa e tente novamente.');
  }

  if (!Array.isArray(lancamentos) || !lancamentos.every(lancamentoValido)) {
    throw new Error('Os lançamentos salvos estão inválidos. Limpe os dados do fluxo de caixa e tente novamente.');
  }
  return lancamentos;
}

function persistirLancamentos(lancamentos) {
  try {
    window.localStorage.setItem(CHAVE_LANCAMENTOS, JSON.stringify(lancamentos));
  } catch {
    throw new Error('Não foi possível salvar o lançamento. Verifique o espaço disponível no navegador e tente novamente.');
  }
  lancamentosEmMemoria = lancamentos;
}

function lancamentoValido(lancamento) {
  if (!lancamento || typeof lancamento !== 'object') return false;
  if (typeof lancamento.id !== 'string' || typeof lancamento.descricao !== 'string') return false;
  if (typeof lancamento.data !== 'string' || !dataISOValida(lancamento.data)) return false;
  if (typeof lancamento.detalhe !== 'string' || typeof lancamento.categoria !== 'string') return false;
  if (!['entrada', 'saida'].includes(lancamento.tipo) || !STATUS_VALIDOS.includes(lancamento.status)) return false;
  if (lancamento.tipo === 'entrada' && lancamento.status === 'a-pagar') return false;
  if (lancamento.tipo === 'saida' && lancamento.status === 'a-receber') return false;
  if (!CATEGORIAS_POR_TIPO[lancamento.tipo].includes(lancamento.categoria)) return false;
  if (!Number.isFinite(lancamento.valor) || lancamento.valor <= 0) return false;
  if (lancamento.formaPagamento !== undefined && !FORMAS_PAGAMENTO[lancamento.formaPagamento]) return false;
  if (lancamento.recorrente !== undefined && typeof lancamento.recorrente !== 'boolean') return false;
  if (lancamento.observacao !== undefined && typeof lancamento.observacao !== 'string') return false;
  return lancamento.comprovanteNome === undefined || typeof lancamento.comprovanteNome === 'string';
}

function dataISOValida(valor) {
  const partes = /^(\d{4})-(\d{2})-(\d{2})$/.exec(valor);
  if (!partes) return false;
  const ano = Number(partes[1]);
  const mes = Number(partes[2]);
  const dia = Number(partes[3]);
  const data = new Date(0);
  data.setUTCFullYear(ano, mes - 1, dia);
  return data.getUTCFullYear() === ano && data.getUTCMonth() === mes - 1 && data.getUTCDate() === dia;
}

function gerarId(lancamentos) {
  const maiorId = lancamentos.reduce((maior, lancamento) => {
    const correspondencia = /^LC-(\d+)$/.exec(lancamento.id);
    return correspondencia ? Math.max(maior, Number(correspondencia[1])) : maior;
  }, 0);
  return `LC-${String(maiorId + 1).padStart(3, '0')}`;
}

function criarDetalhe(dados) {
  const partes = [FORMAS_PAGAMENTO[dados.formaPagamento]];
  if (dados.recorrente) partes.push('Recorrente');
  return partes.join(' · ');
}
