import { selecionarTodos } from '../core/dom.js';
import { ouvir } from '../core/eventos.js';

export function ligarAbas(grupo, { aoSelecionar = () => {} } = {}) {
  const abas = selecionarTodos('[data-aba]', grupo);
  abas.forEach((aba) => {
    ouvir(aba, 'click', () => {
      abas.forEach((outra) => outra.setAttribute('aria-pressed', String(outra === aba)));
      aoSelecionar(aba);
    });
  });
}
