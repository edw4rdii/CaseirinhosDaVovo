import { CATEGORIAS_POR_TIPO } from '../../../data/mocks/lancamentos-fluxo-caixa.js';
import { criarElemento, selecionar } from '../core/dom.js';
import { ouvir } from '../core/eventos.js';
import { definirErroCampo, limparErroCampo } from './campo.js';
import { ligarUpload } from './upload.js';
import { aplicarMascara } from '../utils/mascaras.js';
import { converterDataParaISO, formatarDataInput } from '../utils/datas.js';
import { formatarMoeda } from '../utils/formatadores.js';

const ROTULOS_PAGAMENTO = {
  dinheiro: 'Dinheiro',
  pix: 'Pix',
  'cartao-credito': 'Cartão de crédito',
  'cartao-debito': 'Cartão de débito',
  boleto: 'Boleto',
  transferencia: 'Transferência bancária',
  'debito-automatico': 'Débito automático',
};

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
  const pagamento = selecionar('[data-modal-lancamento-pagamento]', dialogo);
  const campoData = selecionar('[data-modal-lancamento-data]', dialogo);
  const seletorData = selecionar('[data-modal-lancamento-calendario]', dialogo);
  const observacao = selecionar('[data-modal-lancamento-observacao]', dialogo);
  const contador = selecionar('[data-modal-lancamento-contador]', dialogo);
  const recorrencia = selecionar('[data-modal-lancamento-recorrencia]', dialogo);
  const recorrente = selecionar('[data-modal-lancamento-recorrente]', dialogo);
  const campoComprovante = selecionar('[data-modal-lancamento-comprovante]', dialogo);
  const botaoSalvar = selecionar('[data-modal-lancamento-salvar]', dialogo);
  const mensagemErro = selecionar('[data-modal-lancamento-erro]', dialogo);
  const textoRecorrencia = selecionar('.modal-lancamento__alternancia-titulo', dialogo);
  const botoesTipo = opcoesMenu
    ? Array.from(opcoesMenu.querySelectorAll('[data-novo-lancamento]'))
    : [];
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

  if (!opcoesMenu || !formulario || !titulo || !etiquetaTipo || !descricao || !valor || !categoria
    || !pagamento || !campoData || !seletorData || !observacao || !contador || !recorrencia
    || !recorrente || !campoComprovante || !botaoSalvar || !mensagemErro || !textoRecorrencia
    || !botoesTipo.length || !textosSituacao.pago.every(Boolean)
    || !textosSituacao.pendente.every(Boolean) || opcoesSituacao.length !== 2 || !aoSalvar) {
    throw new Error('O formulário de lançamento está incompleto.');
  }

  const campoDe = (nome) => selecionar(`[data-campo="${nome}"]`, formulario);
  const upload = ligarUpload(campoComprovante, {
    aoAlterar: limparErroComprovante,
    aoRejeitar: exibirErroComprovante,
  });
  let overflowAnterior = '';
  let tipoAtual = '';
  let lancamentoAtual = null;
  let erroComprovante = '';
  let situacaoAlterada = false;

  function limparErroComprovante() {
    erroComprovante = '';
    limparErroCampo(campoDe('comprovante'));
  }

  function exibirErroComprovante(mensagem) {
    erroComprovante = mensagem;
    definirErroCampo(campoDe('comprovante'), mensagem);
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
    erroComprovante = '';
    campoDe('comprovante').classList.remove('campo--erro');
    formulario.querySelectorAll('[data-campo]').forEach(limparErroCampo);
    mensagemErro.textContent = '';
    mensagemErro.classList.add('oculto');
  }

  function preencherFormulario(lancamento) {
    if (!lancamento) return;
    descricao.value = lancamento.descricao;
    valor.value = formatarMoeda(lancamento.valor);
    campoData.value = formatarDataInput(lancamento.data);
    seletorData.value = lancamento.data;
    categoria.value = lancamento.categoria;
    pagamento.value = obterFormaPagamento(lancamento);
    observacao.value = lancamento.observacao ?? '';
    contador.textContent = String(observacao.value.length);
    recorrente.checked = Boolean(
      lancamento.recorrente ?? /recorrente/i.test(lancamento.detalhe),
    );

    const statusPendente = tipoAtual === 'entrada' ? 'a-receber' : 'a-pagar';
    const statusSelecionado = lancamento.status === 'pago' ? 'pago' : statusPendente;
    opcoesSituacao.forEach((opcao) => {
      opcao.checked = opcao.value === statusSelecionado;
    });
  }

  function abrirFormulario(tipo, lancamento = null) {
    if (!CATEGORIAS_POR_TIPO[tipo]) {
      throw new Error('Tipo de lançamento inválido.');
    }

    tipoAtual = tipo;
    lancamentoAtual = lancamento;
    situacaoAlterada = false;
    limparFormulario();
    preencherCategorias(tipo);
    preencherSituacao(tipo);

    const ehEntrada = tipo === 'entrada';
    titulo.textContent = lancamento ? `Editar ${ehEntrada ? 'entrada' : 'saída'}` : `Nova ${ehEntrada ? 'entrada' : 'saída'}`;
    etiquetaTipo.textContent = ehEntrada ? 'Entrada' : 'Saída';
    etiquetaTipo.classList.toggle('modal-lancamento__tipo--entrada', ehEntrada);
    etiquetaTipo.classList.toggle('modal-lancamento__tipo--saida', !ehEntrada);
    recorrencia.hidden = ehEntrada;
    recorrente.setAttribute('aria-label', ehEntrada ? 'Entrada recorrente' : 'Despesa recorrente');
    textoRecorrencia.textContent = ehEntrada ? 'Entrada recorrente' : 'Despesa recorrente';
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
    const situacaoSelecionada = opcoesSituacao.find((opcao) => opcao.checked)?.value ?? '';
    const situacao = lancamentoAtual?.status === 'vencido' && !situacaoAlterada
      ? 'vencido'
      : situacaoSelecionada;
    const valorNumerico = Number(valor.value.replace(/\D/g, '')) / 100;
    return {
      id: lancamentoAtual?.id,
      descricao: descricao.value.trim(),
      valor: valorNumerico,
      data: converterDataParaISO(campoData.value),
      categoria: categoria.value,
      tipo: tipoAtual,
      status: situacao,
      formaPagamento: pagamento.value,
      recorrente: tipoAtual === 'saida' && recorrente.checked,
      observacao: observacao.value.trim(),
      comprovanteNome: upload.obterArquivo()?.name ?? lancamentoAtual?.comprovanteNome ?? '',
    };
  }

  function validar(dados) {
    const statusEsperado = dados.tipo === 'entrada' ? 'a-receber' : 'a-pagar';
    const regras = [
      ['descricao', dados.descricao ? '' : 'Informe uma descrição para o lançamento.'],
      ['valor', Number.isFinite(dados.valor) && dados.valor > 0 ? '' : 'Informe um valor maior que zero.'],
      ['data', dados.data ? '' : 'Informe uma data válida no formato DD/MM/AAAA.'],
      ['categoria', CATEGORIAS_POR_TIPO[dados.tipo].includes(dados.categoria) ? '' : 'Selecione uma categoria válida.'],
      ['pagamento', ROTULOS_PAGAMENTO[dados.formaPagamento] ? '' : 'Selecione uma forma de pagamento.'],
      ['situacao', ['pago', statusEsperado].includes(dados.status)
        || (dados.status === 'vencido' && lancamentoAtual?.status === 'vencido' && !situacaoAlterada)
        ? ''
        : 'Selecione uma situação válida.'],
      ['comprovante', erroComprovante],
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

  ouvir(formulario, 'submit', (evento) => {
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
      aoSalvar(dados);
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
  ouvir(observacao, 'input', () => {
    contador.textContent = String(observacao.value.length);
  });
  opcoesSituacao.forEach((opcao) => ouvir(opcao, 'change', () => {
    situacaoAlterada = true;
  }));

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

function obterFormaPagamento(lancamento) {
  if (lancamento.formaPagamento && ROTULOS_PAGAMENTO[lancamento.formaPagamento]) {
    return lancamento.formaPagamento;
  }
  const detalhe = lancamento.detalhe.toLocaleLowerCase('pt-BR');
  return Object.entries(ROTULOS_PAGAMENTO)
    .find(([, rotulo]) => detalhe.includes(rotulo.toLocaleLowerCase('pt-BR')))?.[0] ?? '';
}
