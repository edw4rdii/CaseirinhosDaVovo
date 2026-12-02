import { CATEGORIAS_POR_TIPO } from '../../../data/mocks/lancamentos-fluxo-caixa.js';
import { criarElemento, selecionar } from '../core/dom.js';
import { ouvir } from '../core/eventos.js';
import { ligarUpload } from './upload.js';
import { aplicarMascara } from '../utils/mascaras.js';
import { converterDataParaISO, formatarDataInput } from '../utils/datas.js';

const ROTULOS_SITUACAO = {
  entrada: {
    pago: ['Recebido', 'O dinheiro já entrou no caixa'],
    pendente: ['A receber', 'Será recebido em outra data'],
  },
  saida: {
    pago: ['Pago', 'O dinheiro já saiu do caixa'],
    pendente: ['A pagar', 'Será pago em outra data'],
  },
};

export function ligarModalLancamento() {
  const botaoAbrir = selecionar('[data-adicionar-lancamento]');
  const menu = selecionar('[data-menu-lancamento]');
  const dialogo = selecionar('[data-modal-lancamento]');
  if (!botaoAbrir || !menu || !dialogo) {
    throw new Error('Não foi possível inicializar o menu e o modal de lançamento.');
  }

  const opcoesMenu = selecionar('[id="menu-lancamento"]', menu);
  const formulario = selecionar('[data-modal-lancamento-formulario]', dialogo);
  const titulo = selecionar('[data-modal-lancamento-titulo]', dialogo);
  const etiquetaTipo = selecionar('[data-modal-lancamento-tipo]', dialogo);
  const categoria = selecionar('[data-modal-lancamento-categoria]', dialogo);
  const campoData = selecionar('[data-modal-lancamento-data]', dialogo);
  const seletorData = selecionar('[data-modal-lancamento-calendario]', dialogo);
  const observacao = selecionar('[data-modal-lancamento-observacao]', dialogo);
  const contador = selecionar('[data-modal-lancamento-contador]', dialogo);
  const recorrencia = selecionar('[data-modal-lancamento-recorrencia]', dialogo);
  const recorrente = selecionar('[data-modal-lancamento-recorrente]', dialogo);
  const campoComprovante = selecionar('[data-modal-lancamento-comprovante]', dialogo);
  const mensagemComprovante = selecionar('[data-upload-mensagem]', campoComprovante);
  const botaoSalvar = selecionar('[data-modal-lancamento-salvar]', dialogo);
  const botoesTipo = Array.from(opcoesMenu.querySelectorAll('[data-novo-lancamento]'));
  const textosSituacao = {
    pago: [
      selecionar('[data-situacao-pago]', dialogo),
      selecionar('[data-situacao-pago-ajuda]', dialogo),
    ],
    pendente: [
      selecionar('[data-situacao-pendente]', dialogo),
      selecionar('[data-situacao-pendente-ajuda]', dialogo),
    ],
  };
  const opcoesSituacao = Array.from(dialogo.querySelectorAll('[name="modal-lancamento-situacao"]'));

  if (!opcoesMenu || !formulario || !titulo || !etiquetaTipo || !categoria || !campoData
    || !seletorData || !observacao || !contador || !recorrencia || !recorrente
    || !campoComprovante || !mensagemComprovante || !botaoSalvar || !botoesTipo.length
    || !textosSituacao.pago.every(Boolean) || !textosSituacao.pendente.every(Boolean)
    || opcoesSituacao.length !== 2) {
    throw new Error('O formulário de lançamento está incompleto.');
  }

  const upload = ligarUpload(campoComprovante, {
    aoAlterar: limparErroComprovante,
    aoRejeitar: exibirErroComprovante,
  });
  let overflowAnterior = '';

  function limparErroComprovante() {
    campoComprovante.classList.remove('campo--erro');
    mensagemComprovante.textContent = '';
    mensagemComprovante.classList.add('oculto');
  }

  function exibirErroComprovante(mensagem) {
    campoComprovante.classList.add('campo--erro');
    mensagemComprovante.textContent = mensagem;
    mensagemComprovante.classList.remove('oculto');
  }

  function fecharMenu(devolverFoco = false) {
    opcoesMenu.hidden = true;
    botaoAbrir.setAttribute('aria-expanded', 'false');
    if (devolverFoco) botaoAbrir.focus();
  }

  function abrirMenu() {
    opcoesMenu.hidden = false;
    botaoAbrir.setAttribute('aria-expanded', 'true');
    selecionar('[data-novo-lancamento]', opcoesMenu)?.focus();
  }

  function preencherCategorias(tipo) {
    const placeholder = criarElemento('option', { atributos: { value: '' }, texto: 'Selecione' });
    const opcoes = CATEGORIAS_POR_TIPO[tipo].map((nome) => criarElemento('option', {
      atributos: { value: nome },
      texto: nome,
    }));
    categoria.replaceChildren(placeholder, ...opcoes);
  }

  function preencherSituacao(tipo) {
    const rotulos = ROTULOS_SITUACAO[tipo];
    textosSituacao.pago[0].textContent = rotulos.pago[0];
    textosSituacao.pago[1].textContent = rotulos.pago[1];
    textosSituacao.pendente[0].textContent = rotulos.pendente[0];
    textosSituacao.pendente[1].textContent = rotulos.pendente[1];
    opcoesSituacao[0].value = 'pago';
    opcoesSituacao[1].value = tipo === 'entrada' ? 'a-receber' : 'a-pagar';
  }

  function limparFormulario() {
    formulario.reset();
    seletorData.value = '';
    campoData.value = '';
    contador.textContent = '0';
    upload.limpar();
    limparErroComprovante();
  }

  function abrirFormulario(tipo) {
    if (!CATEGORIAS_POR_TIPO[tipo]) return;

    limparFormulario();
    preencherCategorias(tipo);
    preencherSituacao(tipo);
    const ehEntrada = tipo === 'entrada';
    titulo.textContent = ehEntrada ? 'Nova entrada' : 'Nova saída';
    etiquetaTipo.textContent = ehEntrada ? 'Entrada' : 'Saída';
    etiquetaTipo.classList.toggle('modal-lancamento__tipo--entrada', ehEntrada);
    etiquetaTipo.classList.toggle('modal-lancamento__tipo--saida', !ehEntrada);
    recorrencia.hidden = ehEntrada;
    recorrente.setAttribute('aria-label', ehEntrada ? 'Entrada recorrente' : 'Despesa recorrente');
    selecionar('.modal-lancamento__alternancia-titulo', dialogo).textContent = ehEntrada
      ? 'Entrada recorrente'
      : 'Despesa recorrente';
    botaoSalvar.textContent = ehEntrada ? 'Salvar entrada' : 'Salvar saída';
    fecharMenu();
    overflowAnterior = document.documentElement.style.overflow;
    dialogo.showModal();
    document.documentElement.style.overflow = 'hidden';
    selecionar('[data-modal-lancamento-descricao]', dialogo).focus();
  }

  ouvir(botaoAbrir, 'click', () => {
    if (opcoesMenu.hidden) abrirMenu();
    else fecharMenu();
  });

  ouvir(menu, 'click', (evento) => {
    const opcao = evento.target.closest('[data-novo-lancamento]');
    if (opcao) abrirFormulario(opcao.dataset.novoLancamento);
  });

  ouvir(document, 'click', (evento) => {
    if (!menu.contains(evento.target) && !dialogo.open) fecharMenu();
  });

  ouvir(document, 'keydown', (evento) => {
    if (evento.key !== 'Escape') return;
    if (dialogo.open) {
      evento.preventDefault();
      dialogo.close();
    } else if (!opcoesMenu.hidden) {
      evento.preventDefault();
      fecharMenu(true);
    }
  });

  ouvir(dialogo, 'click', (evento) => {
    if (evento.target.closest('[data-modal-lancamento-fechar]')
      || evento.target.closest('[data-modal-lancamento-cancelar]')) {
      dialogo.close();
    }
  });

  ouvir(dialogo, 'cancel', (evento) => {
    evento.preventDefault();
    fecharMenu();
    dialogo.close();
  });
  ouvir(dialogo, 'close', () => {
    document.documentElement.style.overflow = overflowAnterior;
  });

  ouvir(formulario, 'submit', (evento) => evento.preventDefault());
  ouvir(observacao, 'input', () => {
    contador.textContent = String(observacao.value.length);
  });

  ouvir(campoData, 'beforeinput', (evento) => {
    if (evento.data && /[^0-9/]/.test(evento.data)) evento.preventDefault();
  });
  ouvir(campoData, 'input', () => {
    aplicarMascara(campoData, 8, '/');
    seletorData.value = converterDataParaISO(campoData.value);
  });
  ouvir(campoData, 'click', () => {
    if (typeof seletorData.showPicker === 'function') seletorData.showPicker();
    else seletorData.click();
  });
  ouvir(seletorData, 'change', () => {
    campoData.value = formatarDataInput(seletorData.value);
    campoData.dispatchEvent(new Event('input', { bubbles: true }));
  });
}
