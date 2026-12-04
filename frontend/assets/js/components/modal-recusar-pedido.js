import { selecionar } from '../core/dom.js';
import { ouvir } from '../core/eventos.js';
import { ligarSeletorHorario } from './seletor-horario.js';
import { definirErroCampo, limparErroCampo } from './campo.js';

const LIMITE_MENSAGEM = 500;

function gerarMensagem(pedido) {
  const primeiroNome = pedido.cliente.trim().split(/\s+/)[0];
  return `Olá, ${primeiroNome}! Infelizmente não conseguiremos atender seu pedido. Podemos combinar uma nova data?`;
}

export function ligarModalRecusarPedido({ aoVoltar, aoConfirmar }) {
  const modal = selecionar('[data-modal-recusar-pedido]');
  const painel = selecionar('[data-painel-lateral]');
  if (!modal || !painel) throw new Error('Não foi possível inicializar o modal de recusa do pedido.');

  const motivo = selecionar('[data-modal-recusar-motivo]', modal);
  const campoMotivo = selecionar('[data-campo-motivo]', modal);
  const mensagem = selecionar('[data-modal-recusar-mensagem]', modal);
  const contador = selecionar('[data-modal-recusar-contador]', modal);
  const proporData = selecionar('[data-modal-recusar-propor-data]', modal);
  const erroConfirmacao = selecionar('[data-modal-recusar-erro]', modal);
  const camposDataHora = selecionar('[data-modal-recusar-data-hora]', modal);
  const data = selecionar('[data-modal-recusar-data]', modal);
  const campoData = selecionar('[data-campo-data]', modal);
  const campoHorario = selecionar('[data-campo-horario]', modal);
  if (!campoHorario) throw new Error('O campo de horário da recusa não foi encontrado.');
  const seletorHorario = ligarSeletorHorario(campoHorario);
  const horario = seletorHorario.entrada;
  const estados = new Map();
  let overflowAnterior;
  let pedidoAtual;
  let tentouConfirmar = false;

  if (!motivo || !campoMotivo || !mensagem || !contador || !proporData || !erroConfirmacao
    || !camposDataHora || !data || !campoData || !horario) {
    throw new Error('O formulário de recusa do pedido está incompleto.');
  }
  if (typeof aoConfirmar !== 'function') throw new Error('A confirmação da recusa do pedido não foi configurada.');

  function atualizarContador() {
    contador.textContent = String(mensagem.value.length);
  }

  function mostrarCamposDataHora() {
    camposDataHora.hidden = !proporData.checked;
  }

  function validar() {
    const motivoValido = Boolean(motivo.value);
    const dataValida = !proporData.checked || Boolean(data.value);

    if (motivoValido) limparErroCampo(campoMotivo);
    else definirErroCampo(campoMotivo, 'Escolha o motivo da recusa.');

    if (dataValida) limparErroCampo(campoData);
    else definirErroCampo(campoData, 'Escolha a nova data.');

    return motivoValido && dataValida;
  }

  function salvarEstado() {
    if (!pedidoAtual) return;

    estados.set(pedidoAtual.numero, {
      motivo: motivo.value,
      mensagem: mensagem.value.slice(0, LIMITE_MENSAGEM),
      proporData: proporData.checked,
      data: data.value,
      horario: horario.value,
      tentouConfirmar,
    });
  }

  function preencher(dados) {
    if (!dados || !dados.pedido) throw new Error('O pedido selecionado não foi informado ao modal de recusa.');
    pedidoAtual = dados.pedido;
    const estado = estados.get(pedidoAtual.numero);

    motivo.value = estado ? estado.motivo : '';
    mensagem.value = estado ? estado.mensagem : gerarMensagem(pedidoAtual);
    proporData.checked = estado ? estado.proporData : true;
    data.value = estado ? estado.data : '2026-11-21';
    tentouConfirmar = estado ? estado.tentouConfirmar : false;
    seletorHorario.definir(estado ? estado.horario : '14:00');

    limparErroCampo(campoMotivo);
    limparErroCampo(campoData);
    mostrarCamposDataHora();
    atualizarContador();
    erroConfirmacao.textContent = '';
    erroConfirmacao.classList.add('oculto');
    if (tentouConfirmar) validar();
  }

  function exibir() {
    overflowAnterior = document.documentElement.style.overflow;
    modal.showModal();
    document.documentElement.style.overflow = 'hidden';
  }

  function fechar(voltar = false) {
    if (!modal.open) return;

    modal.close();
    document.documentElement.style.overflow = overflowAnterior ?? '';
    if (voltar) aoVoltar();
  }

  function abrir(dados) {
    preencher(dados);
    if (painel.open) {
      painel.addEventListener('close', exibir, { once: true });
      painel.close();
      return;
    }
    exibir();
  }

  ouvir(mensagem, 'input', () => {
    atualizarContador();
    salvarEstado();
  });

  ouvir(motivo, 'change', () => {
    if (tentouConfirmar) validar();
    salvarEstado();
  });

  ouvir(proporData, 'change', () => {
    mostrarCamposDataHora();
    if (tentouConfirmar) validar();
    salvarEstado();
  });

  ouvir(data, 'input', () => {
    if (tentouConfirmar) validar();
    salvarEstado();
  });
  ouvir(data, 'change', () => {
    if (tentouConfirmar) validar();
    salvarEstado();
  });
  ouvir(horario, 'input', salvarEstado);
  ouvir(horario, 'change', salvarEstado);

  ouvir(modal, 'click', async (evento) => {
    if (evento.target.closest('[data-modal-recusar-fechar]')) {
      salvarEstado();
      fechar();
      return;
    }

    if (evento.target.closest('[data-modal-recusar-voltar]')) {
      salvarEstado();
      fechar(true);
      return;
    }

    if (evento.target.closest('[data-modal-recusar-confirmar]')) {
      tentouConfirmar = true;
      const valido = validar();
      salvarEstado();
      if (!valido) {
        if (!motivo.value) motivo.focus();
        else data.focus();
        return;
      }

      try {
        await aoConfirmar({
          pedido: { ...pedidoAtual },
          motivo: motivo.value,
          mensagem: mensagem.value.trim(),
          proporData: proporData.checked,
          data: data.value,
          horario: horario.value,
        });
        fechar();
      } catch (falha) {
        erroConfirmacao.textContent = falha instanceof Error
          ? falha.message
          : 'Não foi possível registrar a recusa do pedido.';
        erroConfirmacao.classList.remove('oculto');
      }
    }
  });

  ouvir(modal, 'cancel', (evento) => {
    evento.preventDefault();
    salvarEstado();
    fechar();
  });

  ouvir(document, 'keydown', (evento) => {
    if (evento.key === 'Escape' && modal.open) {
      evento.preventDefault();
      salvarEstado();
      fechar();
    }
  });

  return { abrir };
}
