import { selecionar } from '../core/dom.js';
import { ouvir } from '../core/eventos.js';
import { ROTULO_CATEGORIA } from '../services/fluxo-caixa-categorias.js';
import { formatarDataInput } from '../utils/datas.js';
import { formatarMoeda } from '../utils/formatadores.js';

const ROTULOS_TIPO = {
  entrada: 'Entrada',
  saida: 'Saída',
};

export function ligarDetalheLancamento() {
  const dialogo = selecionar('[data-lancamento-detalhe]');
  if (!dialogo) throw new Error('O painel de detalhes do lançamento não foi encontrado.');

  const tipo = selecionar('[data-detalhe-tipo]', dialogo);
  const descricao = selecionar('[data-detalhe-descricao]', dialogo);
  const valor = selecionar('[data-detalhe-valor]', dialogo);
  const identificador = selecionar('[data-detalhe-id]', dialogo);
  const data = selecionar('[data-detalhe-data]', dialogo);
  const categoria = selecionar('[data-detalhe-categoria]', dialogo);
  const botoesFechar = Array.from(dialogo.querySelectorAll('[data-detalhe-fechar]'));

  if (!tipo || !descricao || !valor || !identificador || !data || !categoria || !botoesFechar.length) {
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
      identificador.textContent = lancamento.id;
      data.textContent = formatarDataInput(lancamento.data);
      categoria.textContent = ROTULO_CATEGORIA[lancamento.categoria] ?? lancamento.categoria;

      overflowAnterior = document.documentElement.style.overflow;
      dialogo.showModal();
      document.documentElement.style.overflow = 'hidden';
    },
  };
}
