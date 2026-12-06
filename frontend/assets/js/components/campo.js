import { selecionar } from '../core/dom.js';

export function definirErroCampo(campo, mensagem) {
  const entrada = selecionar('input, select, textarea', campo);
  const texto = selecionar('[data-campo-mensagem]', campo);
  campo.classList.remove('campo--sucesso');
  campo.classList.add('campo--erro');
  entrada.setAttribute('aria-invalid', 'true');
  texto.textContent = mensagem;
  texto.classList.remove('oculto');
}

export function definirSucessoCampo(campo) {
  limparErroCampo(campo);
  campo.classList.add('campo--sucesso');
}

export function limparErroCampo(campo) {
  const entrada = selecionar('input, select, textarea', campo);
  const texto = selecionar('[data-campo-mensagem]', campo);
  campo.classList.remove('campo--erro', 'campo--sucesso');
  entrada.removeAttribute('aria-invalid');
  texto.textContent = '';
  texto.classList.add('oculto');
}
