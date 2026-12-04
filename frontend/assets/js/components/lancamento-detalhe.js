import { selecionar } from '../core/dom.js';
import { ouvir } from '../core/eventos.js';
import { formatarDataInput } from '../utils/datas.js';
import { formatarMoeda } from '../utils/formatadores.js';

const ROTULOS_TIPO = {
  entrada: 'Entrada',
  saida: 'Saída',
};

const ROTULOS_STATUS = {
  pago: 'Pago',
  'a-pagar': 'A pagar',
  'a-receber': 'A receber',
  vencido: 'Vencido',
};

const ROTULOS_PAGAMENTO = {
  dinheiro: 'Dinheiro',
  pix: 'Pix',
  'cartao-credito': 'Cartão de crédito',
  'cartao-debito': 'Cartão de débito',
  boleto: 'Boleto',
  transferencia: 'Transferência bancária',
  'debito-automatico': 'Débito automático',
};

export function ligarDetalheLancamento() {
  const dialogo = selecionar('[data-lancamento-detalhe]');
  if (!dialogo) throw new Error('O painel de detalhes do lançamento não foi encontrado.');

  const tipo = selecionar('[data-detalhe-tipo]', dialogo);
  const descricao = selecionar('[data-detalhe-descricao]', dialogo);
  const valor = selecionar('[data-detalhe-valor]', dialogo);
  const status = selecionar('[data-detalhe-status]', dialogo);
  const identificador = selecionar('[data-detalhe-id]', dialogo);
  const data = selecionar('[data-detalhe-data]', dialogo);
  const categoria = selecionar('[data-detalhe-categoria]', dialogo);
  const pagamento = selecionar('[data-detalhe-pagamento]', dialogo);
  const recorrencia = selecionar('[data-detalhe-recorrencia]', dialogo);
  const comprovante = selecionar('[data-detalhe-comprovante]', dialogo);
  const observacao = selecionar('[data-detalhe-observacao]', dialogo);
  const botoesFechar = Array.from(dialogo.querySelectorAll('[data-detalhe-fechar]'));

  if (!tipo || !descricao || !valor || !status || !identificador
    || !data || !categoria || !pagamento || !recorrencia || !comprovante
    || !observacao || !botoesFechar.length) {
    throw new Error('O painel de detalhes do lançamento está incompleto.');
  }

  let overflowAnterior = '';

  botoesFechar.forEach((botao) => ouvir(botao, 'click', () => dialogo.close()));
  ouvir(document, 'keydown', (evento) => {
    if (evento.key !== 'Escape' || !dialogo.open) return;
    evento.preventDefault();
    dialogo.close();
  });
  ouvir(dialogo, 'close', () => {
    document.documentElement.style.overflow = overflowAnterior;
  });

  return {
    abrir(lancamento) {
      const entrada = lancamento.tipo === 'entrada';
      tipo.textContent = ROTULOS_TIPO[lancamento.tipo] ?? lancamento.tipo;
      tipo.classList.toggle('lancamento-detalhe__tipo--entrada', entrada);
      tipo.classList.toggle('lancamento-detalhe__tipo--saida', !entrada);
      descricao.textContent = lancamento.descricao;
      valor.textContent = `${entrada ? '+' : '−'} ${formatarMoeda(lancamento.valor)}`;
      valor.classList.toggle('lancamento-detalhe__valor--entrada', entrada);
      valor.classList.toggle('lancamento-detalhe__valor--saida', !entrada);
      status.textContent = ROTULOS_STATUS[lancamento.status] ?? lancamento.status;
      status.className = `etiqueta-status etiqueta-status--fluxo-${lancamento.status}`;
      identificador.textContent = lancamento.id;
      data.textContent = formatarDataInput(lancamento.data);
      categoria.textContent = lancamento.categoria;
      pagamento.textContent = obterPagamento(lancamento);
      recorrencia.textContent = lancamento.recorrente ? 'Mensal' : 'Não recorrente';
      comprovante.replaceChildren();
      if (lancamento.comprovanteNome) {
        comprovante.append(
          document.createTextNode(lancamento.comprovanteNome),
          criarAjudaComprovante(),
        );
      } else {
        comprovante.textContent = 'Nenhum comprovante anexado.';
      }
      observacao.textContent = lancamento.observacao || 'Nenhuma observação adicionada.';

      overflowAnterior = document.documentElement.style.overflow;
      dialogo.showModal();
      document.documentElement.style.overflow = 'hidden';
    },
  };
}

function obterPagamento(lancamento) {
  if (ROTULOS_PAGAMENTO[lancamento.formaPagamento]) {
    return ROTULOS_PAGAMENTO[lancamento.formaPagamento];
  }
  const detalhe = lancamento.detalhe.toLocaleLowerCase('pt-BR');
  const pagamentoEncontrado = Object.entries(ROTULOS_PAGAMENTO)
    .find(([, rotulo]) => detalhe.includes(rotulo.toLocaleLowerCase('pt-BR')));
  return pagamentoEncontrado ? pagamentoEncontrado[1] : 'Não informado';
}

function criarAjudaComprovante() {
  const ajuda = document.createElement('span');
  ajuda.className = 'lancamento-detalhe__ajuda';
  ajuda.textContent = 'O sistema armazenou somente o nome do arquivo.';
  return ajuda;
}
