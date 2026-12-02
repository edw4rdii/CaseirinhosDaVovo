import { LANCAMENTOS_FLUXO_CAIXA } from '../../../data/mocks/lancamentos-fluxo-caixa.js';

export function obterLancamentosFluxoCaixa() {
  return LANCAMENTOS_FLUXO_CAIXA;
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