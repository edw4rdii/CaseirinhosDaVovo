import { CATEGORIAS_POR_TIPO, ROTULO_CATEGORIA } from '../services/fluxo-caixa-categorias.js';
import { criarElemento, selecionar } from '../core/dom.js';
import { ouvir } from '../core/eventos.js';
import { definirErroCampo, limparErroCampo } from './campo.js';
import { aplicarMascara } from '../utils/mascaras.js';
import { converterDataParaISO, formatarDataInput } from '../utils/datas.js';
import { formatarMoeda } from '../utils/formatadores.js';

export function ligarModalLancamento({ aoSalvar }) {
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
  const descricao = selecionar('[data-modal-lancamento-descricao]', dialogo);
  const valor = selecionar('[data-modal-lancamento-valor]', dialogo);
  const categoria = selecionar('[data-modal-lancamento-categoria]', dialogo);
  const campoData = selecionar('[data-modal-lancamento-data]', dialogo);
  const seletorData = selecionar('[data-modal-lancamento-calendario]', dialogo);
  const botaoSalvar = selecionar('[data-modal-lancamento-salvar]', dialogo);
  const mensagemErro = selecionar('[data-modal-lancamento-erro]', dialogo);
  const botoesTipo = opcoesMenu
    ? Array.from(opcoesMenu.querySelectorAll('[data-novo-lancamento]'))
    : [];

  if (!opcoesMenu || !formulario || !titulo || !etiquetaTipo || !descricao || !valor || !categoria
    || !campoData || !seletorData || !botaoSalvar || !mensagemErro || !botoesTipo.length || !aoSalvar) {
    throw new Error('O formulário de lançamento está incompleto.');
  }

  const campoDe = (nome) => selecionar(`[data-campo="${nome}"]`, formulario);
  let overflowAnterior = '';
  let tipoAtual = '';
  let lancamentoAtual = null;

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
    const opcoes = CATEGORIAS_POR_TIPO[tipo].map((valorCategoria) => criarElemento('option', {
      atributos: { value: valorCategoria },
      texto: ROTULO_CATEGORIA[valorCategoria] ?? valorCategoria,
    }));
    categoria.replaceChildren(placeholder, ...opcoes);
  }

  function limparFormulario() {
    formulario.reset();
    seletorData.value = '';
    campoData.value = '';
    mensagemErro.textContent = '';
    mensagemErro.classList.add('oculto');
    formulario.querySelectorAll('[data-campo]').forEach(limparErroCampo);
  }

  function preencherFormulario(lancamento) {
    if (!lancamento) return;
    descricao.value = lancamento.descricao;
    valor.value = formatarMoeda(lancamento.valor);
    campoData.value = formatarDataInput(lancamento.data);
    seletorData.value = lancamento.data;
    categoria.value = lancamento.categoria;
  }

  function abrirFormulario(tipo, lancamento = null) {
    if (!CATEGORIAS_POR_TIPO[tipo]) {
      throw new Error('Tipo de lançamento inválido.');
    }

    tipoAtual = tipo;
    lancamentoAtual = lancamento;
    limparFormulario();
    preencherCategorias(tipo);

    const ehEntrada = tipo === 'entrada';
    titulo.textContent = lancamento ? `Editar ${ehEntrada ? 'entrada' : 'saída'}` : `Nova ${ehEntrada ? 'entrada' : 'saída'}`;
    etiquetaTipo.textContent = ehEntrada ? 'Entrada' : 'Saída';
    etiquetaTipo.classList.toggle('modal-lancamento__tipo--entrada', ehEntrada);
    etiquetaTipo.classList.toggle('modal-lancamento__tipo--saida', !ehEntrada);
    botaoSalvar.textContent = lancamento
      ? 'Salvar alterações'
      : `Salvar ${ehEntrada ? 'entrada' : 'saída'}`;
    preencherFormulario(lancamento);
    fecharMenu();
    overflowAnterior = document.documentElement.style.overflow;
    dialogo.showModal();
    document.documentElement.style.overflow = 'hidden';
    descricao.focus();
  }

  function montarValores() {
    const valorNumerico = Number(valor.value.replace(/\D/g, '')) / 100;
    return {
      id: lancamentoAtual?.id,
      descricao: descricao.value.trim(),
      valor: valorNumerico,
      data: converterDataParaISO(campoData.value),
      categoria: categoria.value,
      tipo: tipoAtual,
    };
  }

  function validar(dados) {
    const regras = [
      ['descricao', dados.descricao ? '' : 'Informe uma descrição para o lançamento.'],
      ['valor', Number.isFinite(dados.valor) && dados.valor > 0 ? '' : 'Informe um valor maior que zero.'],
      ['data', dados.data ? '' : 'Informe uma data válida no formato DD/MM/AAAA.'],
      ['categoria', CATEGORIAS_POR_TIPO[dados.tipo].includes(dados.categoria) ? '' : 'Selecione uma categoria válida.'],
    ];
    const invalidos = [];
    regras.forEach(([nome, erro]) => {
      const campo = campoDe(nome);
      if (erro) {
        definirErroCampo(campo, erro);
        invalidos.push({ campo, nome });
      } else {
        limparErroCampo(campo);
      }
    });
    return invalidos;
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

  ouvir(formulario, 'submit', async (evento) => {
    evento.preventDefault();
    const dados = montarValores();
    const invalidos = validar(dados);
    if (invalidos.length) {
      const primeiro = invalidos[0].campo;
      primeiro.scrollIntoView({ block: 'center', behavior: 'smooth' });
      selecionar('input, select, textarea', primeiro).focus({ preventScroll: true });
      return;
    }

    try {
      await aoSalvar(dados);
    } catch (erro) {
      mensagemErro.textContent = erro instanceof Error
        ? erro.message
        : 'Não foi possível salvar o lançamento. Tente novamente.';
      mensagemErro.classList.remove('oculto');
      return;
    }
    dialogo.close();
  });

  ouvir(formulario, 'input', limparErroAoEditar);
  ouvir(formulario, 'change', limparErroAoEditar);
  ouvir(valor, 'input', () => {
    const digitos = valor.value.replace(/\D/g, '').slice(0, 12);
    valor.value = digitos ? formatarMoeda(Number(digitos) / 100) : '';
    valor.setSelectionRange(valor.value.length, valor.value.length);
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

  function limparErroAoEditar(evento) {
    const campo = evento.target.closest?.('[data-campo]');
    if (campo?.classList.contains('campo--erro')) limparErroCampo(campo);
    mensagemErro.textContent = '';
    mensagemErro.classList.add('oculto');
  }

  return {
    editar(lancamento) {
      abrirFormulario(lancamento.tipo, lancamento);
    },
  };
}
