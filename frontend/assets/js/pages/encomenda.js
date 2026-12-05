import { montarParciais } from '../core/partials.js';
import { selecionar, selecionarTodos } from '../core/dom.js';
import { ouvir } from '../core/eventos.js';
import { obterSessao } from '../core/acesso.js';
import { gravarArmazenado } from '../core/armazenamento.js';
import { identificarUsuarioNoCabecalho } from '../components/cabecalho.js';
import { ligarMenuCategorias } from '../components/menu-categorias.js';
import { ligarUpload } from '../components/upload.js';
import { ligarSeletorHorario } from '../components/seletor-horario.js';
import { definirErroCampo, limparErroCampo } from '../components/campo.js';
import { criarEncomenda, CHAVE_ULTIMO_PEDIDO } from '../services/pedido-service.js';
import { aplicarMascara, mascararTelefone } from '../utils/mascaras.js';
import { paraInputData, formatarDataInput, converterDataParaISO } from '../utils/datas.js';
import { validarObrigatorio, validarTelefone } from '../utils/validadores.js';

const SEM_VALOR = '—';
const MENSAGEM_ERRO_ENVIO = 'Não foi possível registrar seu pedido agora. Seus dados foram mantidos, tente novamente em instantes.';

const REGRAS = [
  ['tamanho', (d) => (d.tamanho ? '' : 'Escolha o tamanho do bolo.')],
  ['sabor', (d) => validarObrigatorio(d.sabor, 'Informe o sabor da massa.')],
  ['recheio', (d) => validarObrigatorio(d.recheio, 'Informe o recheio.')],
  ['data', (d, ctx) => {
    if (!d.data) return 'Escolha uma data para o pedido.';
    const dataISO = converterDataParaISO(d.data);
    if (!dataISO) return 'Informe uma data válida no formato DD/MM/AAAA.';
    return dataISO < ctx.hoje ? 'Escolha uma data a partir de hoje.' : '';
  }],
  ['horario', (d) => validarObrigatorio(d.horario, 'Informe o horário.')
    || (/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(d.horario) ? '' : 'Informe um horário válido no formato HH:MM.')],
  ['rua', (d) => (d.recebimento === 'entrega' ? validarObrigatorio(d.rua, 'Informe a rua.') : '')],
  ['numeroEndereco', (d) => (d.recebimento === 'entrega' ? validarObrigatorio(d.numeroEndereco, 'Informe o número.') : '')],
  ['bairro', (d) => (d.recebimento === 'entrega' ? validarObrigatorio(d.bairro, 'Informe o bairro.') : '')],
  ['nome', (d) => validarObrigatorio(d.nome, 'Informe seu nome.')],
  ['whatsapp', (d) => validarTelefone(d.whatsapp, 'Informe um WhatsApp válido, com DDD.')],
  ['foto', (d, ctx) => ctx.erroFoto],
];

export async function iniciarEncomenda() {
  await montarParciais();
  ligarMenuCategorias();
  identificarUsuarioNoCabecalho();
  ligarFormulario(selecionar('[data-encomenda="formulario"]'));
}

function ligarFormulario(formulario) {
  if (!formulario) return;

  const hoje = paraInputData();
  const estado = { erroFoto: '' };
  const campoDe = (nome) => selecionar(`[data-campo="${nome}"]`, formulario);
  const entradaDe = (nome) => selecionar(`[name="${nome}"]`, formulario);
  const data = entradaDe('data');
  const horario = entradaDe('horario');
  const seletorData = selecionar('[data-seletor="data"]', formulario);
  seletorData.min = hoje;

  ouvir(data, 'beforeinput', (evento) => {
    if (evento.data && /[^0-9/]/.test(evento.data)) evento.preventDefault();
  });
  ouvir(data, 'input', () => {
    aplicarMascara(data, 8, '/');
    const dataISO = converterDataParaISO(data.value);
    if (dataISO) seletorData.value = dataISO;
  });
  ligarSeletorHorario(campoDe('horario'));
  ouvir(data, 'click', () => {
    if (typeof seletorData.showPicker === 'function') seletorData.showPicker();
    else seletorData.click();
  });
  ouvir(seletorData, 'change', () => {
    data.value = formatarDataInput(seletorData.value);
    data.dispatchEvent(new Event('input', { bubbles: true }));
  });

  const upload = ligarUpload(selecionar('[data-upload]', formulario), {
    aoAlterar: () => {
      estado.erroFoto = '';
      limparErroCampo(campoDe('foto'));
    },
    aoRejeitar: (mensagem) => {
      estado.erroFoto = mensagem;
      definirErroCampo(campoDe('foto'), mensagem);
    },
  });

  const dados = ligarDadosDoCliente(formulario, campoDe, entradaDe);
  ligarEndereco(formulario, campoDe);

  ouvir(entradaDe('whatsapp'), 'input', (evento) => {
    evento.target.value = mascararTelefone(evento.target.value);
  });

  const descricao = entradaDe('descricao');
  const contador = selecionar('[data-encomenda="contador"]', formulario);
  ouvir(descricao, 'input', () => {
    contador.textContent = `${descricao.value.length}/${descricao.maxLength}`;
  });

  const atualizar = (evento) => {
    marcarVazios(formulario);
    atualizarResumo(formulario);
    const campo = evento?.target.closest?.('[data-campo]');
    if (campo && campo.dataset.campo !== 'foto') limparErroCampo(campo);
  };
  ouvir(formulario, 'input', atualizar);
  ouvir(formulario, 'change', atualizar);
  marcarVazios(formulario);
  atualizarResumo(formulario);

  ouvir(formulario, 'submit', async (evento) => {
    evento.preventDefault();

    const valores = lerValores(formulario);
    const invalidos = REGRAS.filter(([nome, validar]) => {
      const campo = campoDe(nome);
      const erro = validar(valores, { hoje, erroFoto: estado.erroFoto });
      if (erro) definirErroCampo(campo, erro);
      else limparErroCampo(campo);
      return Boolean(erro);
    });

    if (invalidos.length) {
      const [primeiro] = invalidos[0];
      if (['nome', 'whatsapp'].includes(primeiro)) dados.exibirCampos();
      campoDe(primeiro).scrollIntoView({ block: 'center', behavior: 'smooth' });
      entradaDe(primeiro).focus({ preventScroll: true });
      return;
    }

    esconderErroEnvio(formulario);
    await enviar(formulario, {
      ...valores,
      data: converterDataParaISO(valores.data),
      foto: upload.obterArquivo(),
    });
  });
}

function lerValores(formulario) {
  const formData = new FormData(formulario);
  const texto = (nome) => String(formData.get(nome) ?? '').trim();
  return {
    tamanho: texto('tamanho'),
    sabor: texto('sabor'),
    recheio: texto('recheio'),
    tema: texto('tema'),
    mensagem: texto('mensagem'),
    descricao: texto('descricao'),
    restricoes: texto('restricoes'),
    data: texto('data'),
    horario: texto('horario'),
    recebimento: texto('recebimento'),
    rua: texto('rua'),
    numeroEndereco: texto('numeroEndereco'),
    bairro: texto('bairro'),
    complemento: texto('complemento'),
    nome: texto('nome'),
    whatsapp: texto('whatsapp'),
  };
}

// "Rua das Flores, 123 - Centro (Apto 2)"
function montarTextoEndereco({ rua, numeroEndereco, bairro, complemento }) {
  if (!rua && !numeroEndereco && !bairro) return SEM_VALOR;
  const ruaNumero = [rua, numeroEndereco].filter(Boolean).join(', ');
  const texto = [ruaNumero, bairro].filter(Boolean).join(' - ');
  return complemento ? `${texto} (${complemento})` : texto;
}

// Mostra os campos de endereço só quando "Entrega" está marcada.
// Ao voltar para "Retirada", esconde e limpa os erros (os valores digitados ficam guardados).
function ligarEndereco(formulario, campoDe) {
  const bloco = selecionar('[data-encomenda="endereco"]', formulario);
  const linhaResumo = selecionar('[data-resumo-linha="endereco"]', formulario);
  const aplicar = () => {
    const entrega = selecionar('[name="recebimento"]:checked', formulario)?.value === 'entrega';
    bloco.classList.toggle('oculto', !entrega);
    linhaResumo.classList.toggle('oculto', !entrega);
    if (!entrega) ['rua', 'numeroEndereco', 'bairro'].forEach((nome) => limparErroCampo(campoDe(nome)));
  };
  selecionarTodos('[name="recebimento"]', formulario).forEach((opcao) => ouvir(opcao, 'change', aplicar));
  aplicar();
}

function rotuloEscolhido(formulario, nome) {
  const marcada = selecionar(`[name="${nome}"]:checked`, formulario);
  return marcada ? selecionar('.opcao__titulo', marcada.closest('.opcao')).textContent : '';
}

function montarDataHorario(valores) {
  const dataTexto = valores.data;
  if (dataTexto && valores.horario) return `${dataTexto} às ${valores.horario}`;
  return dataTexto || SEM_VALOR;
}

function montarResumo(formulario, arquivoFoto) {
  const valores = lerValores(formulario);
  return {
    tamanho: rotuloEscolhido(formulario, 'tamanho') || SEM_VALOR,
    sabor: valores.sabor || SEM_VALOR,
    recheio: valores.recheio || SEM_VALOR,
    tema: valores.tema || SEM_VALOR,
    mensagem: valores.mensagem || SEM_VALOR,
    descricao: valores.descricao || SEM_VALOR,
    restricoes: valores.restricoes || SEM_VALOR,
    foto: arquivoFoto?.name || SEM_VALOR,
    dataHorario: montarDataHorario(valores),
    recebimento: rotuloEscolhido(formulario, 'recebimento') || SEM_VALOR,
    endereco: valores.recebimento === 'entrega' ? montarTextoEndereco(valores) : SEM_VALOR,
    nome: valores.nome || SEM_VALOR,
    whatsapp: valores.whatsapp || SEM_VALOR,
    valor: 'A confirmar na aprovação',
  };
}

function atualizarResumo(formulario) {
  const resumo = montarResumo(formulario);
  selecionarTodos('[data-resumo]', formulario).forEach((alvo) => {
    alvo.textContent = resumo[alvo.dataset.resumo];
  });
}

function marcarVazios(formulario) {
  selecionarTodos('input[type="date"], input[type="time"], .campo__input--data-hora', formulario).forEach((entrada) => {
    entrada.toggleAttribute('data-vazio', !entrada.value);
  });
}

// Visitante: campos nome/WhatsApp. Cliente logado: resumo com os dados da sessão e "Alterar dados".
// A alteração vale apenas para este pedido; salvar no cadastro do cliente depende do backend.
function ligarDadosDoCliente(formulario, campoDe, entradaDe) {
  const secao = selecionar('[data-dados]', formulario);
  const bloco = (nome) => selecionarTodos(`[data-dados-bloco="${nome}"]`, secao);
  const mostrar = (nome, visivel) => bloco(nome).forEach((el) => el.classList.toggle('oculto', !visivel));

  const sessao = obterSessao();
  const cadastrado = sessao && {
    nome: sessao.usuario.nome,
    whatsapp: mascararTelefone(sessao.usuario.telefone),
  };

  function aplicar(modo) {
    mostrar('cliente', modo === 'logado');
    mostrar('campos', modo !== 'logado');
    mostrar('visitante', modo === 'visitante');
    mostrar('restaurar', modo === 'editando');
  }

  function preencherCadastrados() {
    entradaDe('nome').value = cadastrado.nome;
    entradaDe('whatsapp').value = cadastrado.whatsapp;
    ['nome', 'whatsapp'].forEach((nome) => limparErroCampo(campoDe(nome)));
  }

  if (!cadastrado) {
    aplicar('visitante');
    return { exibirCampos: () => {} };
  }

  preencherCadastrados();
  selecionar('[data-dados-nome]', secao).textContent = cadastrado.nome;
  selecionar('[data-dados-telefone]', secao).textContent = cadastrado.whatsapp || SEM_VALOR;
  aplicar('logado');

  ouvir(selecionar('[data-dados-acao="alterar"]', secao), 'click', () => {
    aplicar('editando');
    entradaDe('nome').focus();
  });
  ouvir(selecionar('[data-dados-acao="restaurar"]', secao), 'click', () => {
    preencherCadastrados();
    aplicar('logado');
  });

  return { exibirCampos: () => { if (selecionar('[data-dados-bloco="campos"]', secao).classList.contains('oculto')) aplicar('editando'); } };
}

function esconderErroEnvio(formulario) {
  selecionar('[data-encomenda="erro-envio"]', formulario).classList.add('oculto');
}

async function enviar(formulario, valores) {
  const botao = selecionar('[data-encomenda="enviar"]', formulario);
  const rotulo = botao.textContent;
  botao.disabled = true;
  botao.textContent = 'Enviando…';

  try {
    const pedido = await criarEncomenda(valores);
    gravarArmazenado(CHAVE_ULTIMO_PEDIDO, {
      origem: 'encomenda',
      numero: pedido.numero,
      status: pedido.status,
      telefone: valores.whatsapp,
      resumo: montarResumo(formulario, valores.foto),
    }, { temporario: true });
    window.location.assign('pedido-enviado.html');
  } catch (erro) {
    const aviso = selecionar('[data-encomenda="erro-envio"]', formulario);
    aviso.textContent = mensagemDeErro(erro);
    aviso.classList.remove('oculto');
    botao.disabled = false;
    botao.textContent = rotulo;
  }
}

// Erros 400/413 trazem a mensagem do backend (ex.: "Arquivo maior que 4 MB"); o resto vira a mensagem genérica.
function mensagemDeErro(erro) {
  if (erro.rede) return 'Sem conexão com o servidor. Seus dados foram mantidos, verifique a internet e tente novamente.';
  if ([400, 413].includes(erro.status)) return `${erro.message}. Corrija e tente novamente.`;
  return MENSAGEM_ERRO_ENVIO;
}

iniciarEncomenda();
