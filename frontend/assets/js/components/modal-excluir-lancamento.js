import { selecionar } from '../core/dom.js';
import { ouvir } from '../core/eventos.js';

export function ligarModalExcluirLancamento({ aoExcluir }) {
  const dialogo = selecionar('[data-modal-excluir-lancamento]');
  if (!dialogo) throw new Error('O modal de exclusão de lançamento não foi encontrado.');

  const descricao = selecionar('[data-modal-excluir-descricao]', dialogo);
  const erro = selecionar('[data-modal-excluir-erro]', dialogo);
  const botoesFechar = Array.from(dialogo.querySelectorAll('[data-modal-excluir-fechar], [data-modal-excluir-cancelar]'));
  const confirmar = selecionar('[data-modal-excluir-confirmar]', dialogo);
  if (!descricao || !erro || !confirmar || !botoesFechar.length) {
    throw new Error('O modal de exclusão de lançamento está incompleto.');
  }

  let lancamentoAtual = null;
  let overflowAnterior = '';

  botoesFechar.forEach((botao) => ouvir(botao, 'click', () => dialogo.close()));
  ouvir(dialogo, 'cancel', (evento) => {
    evento.preventDefault();
    dialogo.close();
  });
  ouvir(document, 'keydown', (evento) => {
    if (evento.key === 'Escape' && dialogo.open) {
      evento.preventDefault();
      dialogo.close();
    }
  });
  ouvir(dialogo, 'close', () => {
    document.documentElement.style.overflow = overflowAnterior;
  });
  ouvir(confirmar, 'click', async () => {
    if (!lancamentoAtual) return;
    try {
      await aoExcluir(lancamentoAtual.id);
      dialogo.close();
    } catch (falha) {
      erro.textContent = falha instanceof Error
        ? falha.message
        : 'Não foi possível excluir o lançamento.';
      erro.classList.remove('oculto');
    }
  });

  return {
    abrir(lancamento) {
      lancamentoAtual = lancamento;
      descricao.textContent = `“${lancamento.descricao}”`;
      erro.textContent = '';
      erro.classList.add('oculto');
      overflowAnterior = document.documentElement.style.overflow;
      dialogo.showModal();
      document.documentElement.style.overflow = 'hidden';
      confirmar.focus();
    },
  };
}
