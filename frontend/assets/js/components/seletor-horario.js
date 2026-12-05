import { selecionar } from '../core/dom.js';
import { ouvir } from '../core/eventos.js';
import { aplicarMascara } from '../utils/mascaras.js';

const HORARIO_VALIDO = /^(?:[01]\d|2[0-3]):[0-5]\d$/;

function preencherOpcoes(seletor, quantidade) {
  const opcoes = document.createDocumentFragment();
  for (let valor = 0; valor < quantidade; valor += 1) {
    const texto = String(valor).padStart(2, '0');
    const opcao = document.createElement('option');
    opcao.value = texto;
    opcao.textContent = texto;
    opcoes.append(opcao);
  }
  seletor.append(opcoes);
}

export function ligarSeletorHorario(campo) {
  if (!campo) throw new Error('Não foi possível inicializar o seletor de horário.');

  const modal = campo.closest('.modal-recusar-pedido, .modal-lancamento');
  const classeOverflowAberto = modal?.classList.contains('modal-lancamento')
    ? 'modal-lancamento--seletor-aberto'
    : 'modal-recusar-pedido--seletor-aberto';
  const horario = selecionar('[data-horario-valor]', campo);
  const seletor = selecionar('[data-seletor-horario]', campo);
  const botao = selecionar('[data-horario-abrir]', campo);

  if (!horario || !seletor || !botao) {
    throw new Error('Não foi possível inicializar o seletor de horário.');
  }

  const seletorHora = selecionar('[data-horario-hora]', seletor);
  const seletorMinuto = selecionar('[data-horario-minuto]', seletor);
  if (!seletorHora || !seletorMinuto) {
    throw new Error('As opções de hora e minuto do seletor estão incompletas.');
  }

  preencherOpcoes(seletorHora, 24);
  preencherOpcoes(seletorMinuto, 60);

  function sincronizarOpcoes() {
    if (!HORARIO_VALIDO.test(horario.value)) return;
    const [hora, minuto] = horario.value.split(':');
    seletorHora.value = hora;
    seletorMinuto.value = minuto;
  }

  function atualizarHorarioPelosSeletores() {
    horario.value = `${seletorHora.value}:${seletorMinuto.value}`;
    horario.dispatchEvent(new Event('input', { bubbles: true }));
  }

  function abrir(focar = false) {
    seletor.classList.remove('oculto');
    modal?.classList.add(classeOverflowAberto);
    seletor.setAttribute('aria-hidden', 'false');
    botao.setAttribute('aria-expanded', 'true');
    if (focar) seletorHora.focus();
  }

  function fechar() {
    seletor.classList.add('oculto');
    modal?.classList.remove(classeOverflowAberto);
    seletor.setAttribute('aria-hidden', 'true');
    botao.setAttribute('aria-expanded', 'false');
  }

  ouvir(horario, 'beforeinput', (evento) => {
    if (evento.data && /[^0-9:]/.test(evento.data)) evento.preventDefault();
  });
  ouvir(horario, 'input', () => {
    aplicarMascara(horario, 4, ':');
    sincronizarOpcoes();
  });
  ouvir(horario, 'click', () => abrir());
  ouvir(seletorHora, 'change', atualizarHorarioPelosSeletores);
  ouvir(seletorMinuto, 'change', atualizarHorarioPelosSeletores);
  ouvir(botao, 'click', () => {
    if (seletor.classList.contains('oculto')) abrir(true);
    else fechar();
  });
  ouvir(document, 'click', (evento) => {
    if (!campo.contains(evento.target)) fechar();
  });
  ouvir(seletor, 'keydown', (evento) => {
    if (evento.key === 'Escape') {
      evento.preventDefault();
      evento.stopPropagation();
      fechar();
      botao.focus();
    }
  });

  sincronizarOpcoes();

  return {
    entrada: horario,
    definir(valor) {
      horario.value = valor;
      sincronizarOpcoes();
    },
  };
}
