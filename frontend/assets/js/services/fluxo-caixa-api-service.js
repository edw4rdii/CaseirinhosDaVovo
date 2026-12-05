import { requisitar } from './api.js';
import { paraInputData } from '../utils/datas.js';

// Busca todos os lançamentos (a tela filtra no cliente, igual já fazia com o mock)
// e devolve no formato que painel-fluxo-caixa.js consome.
export async function obterLancamentos() {
  const lancamentos = await requisitar('/fluxo-caixa');
  return lancamentos.map(paraLancamentoPainel);
}

function paraLancamentoPainel(lancamento) {
  return {
    id: lancamento._id,
    tipo: lancamento.tipo,
    valor: lancamento.valor / 100,
    categoria: lancamento.categoria,
    descricao: lancamento.descricao,
    data: paraInputData(lancamento.data),
    pedidoId: lancamento.pedidoId ?? null,
  };
}

export async function adicionarLancamento(dados) {
  return enviarLancamento('/fluxo-caixa', 'POST', dados);
}

export async function atualizarLancamento(id, dados) {
  return enviarLancamento(`/fluxo-caixa/${id}`, 'PUT', dados);
}

export async function excluirLancamento(id) {
  return requisitar(`/fluxo-caixa/${id}`, { metodo: 'DELETE' });
}

async function enviarLancamento(caminho, metodo, { tipo, valor, categoria, descricao, data }) {
  return requisitar(caminho, {
    metodo,
    corpo: JSON.stringify({ tipo, valor: Math.round(valor * 100), categoria, descricao, data }),
    cabecalhos: { 'Content-Type': 'application/json' },
  });
}

export function resumirLancamentos(lancamentos) {
  return lancamentos.reduce((resumo, lancamento) => {
    if (lancamento.tipo === 'entrada') {
      resumo.totalEntradas += lancamento.valor;
      resumo.quantidadeEntradas += 1;
    } else {
      resumo.totalSaidas += lancamento.valor;
      resumo.quantidadeSaidas += 1;
    }
    return resumo;
  }, { totalEntradas: 0, totalSaidas: 0, quantidadeEntradas: 0, quantidadeSaidas: 0 });
}
