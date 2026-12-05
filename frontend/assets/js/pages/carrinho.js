import { montarParciais } from '../core/partials.js';
import { criarElemento, selecionar } from '../core/dom.js';
import { ouvir } from '../core/eventos.js';
import { obterSessao } from '../core/acesso.js';
import { identificarUsuarioNoCabecalho } from '../components/cabecalho.js';
import { ligarMenuCategorias } from '../components/menu-categorias.js';
import { definirErroCampo, limparErroCampo } from '../components/campo.js';
import {
  definirQuantidadeCarrinho,
  esvaziarCarrinho,
  obterResumoCarrinho,
  removerDoCarrinho,
} from '../services/carrinho-service.js';
import { CHAVE_ULTIMO_PEDIDO } from '../services/pedido-service.js';
import { formatarMoeda } from '../utils/formatadores.js';
import { mascararTelefone } from '../utils/mascaras.js';
import { validarObrigatorio, validarTelefone } from '../utils/validadores.js';

const DDD_VALIDOS = new Set([
  '11', '12', '13', '14', '15', '16', '17', '18', '19',
  '21', '22', '24', '27', '28',
  '31', '32', '33', '34', '35', '37', '38',
  '41', '42', '43', '44', '45', '46', '47', '48', '49',
  '51', '53', '54', '55',
  '61', '62', '63', '64', '65', '66', '67', '68', '69',
  '71', '73', '74', '75', '77', '79',
  '81', '82', '83', '84', '85', '86', '87', '88', '89',
  '91', '92', '93', '94', '95', '96', '97', '98', '99',
]);

export async function iniciarCarrinho() {
  await montarParciais();
  ligarMenuCategorias();
  identificarUsuarioNoCabecalho();

  const lista = selecionar('[data-carrinho-lista]');
  const vazio = selecionar('[data-carrinho-vazio]');
  const comItens = selecionar('[data-carrinho-com-itens]');
  const botaoLimpar = selecionar('[data-carrinho-limpar]');
  ligarFinalizacao();

  const renderizar = () => {
    const resumo = obterResumoCarrinho();
    const possuiItens = resumo.itens.length > 0;
    vazio.hidden = possuiItens;
    comItens.hidden = !possuiItens;
    botaoLimpar.hidden = !possuiItens;
    lista.replaceChildren(...resumo.itens.map(criarLinhaProduto));
    selecionar('[data-carrinho-contagem]').textContent = `Itens (${resumo.quantidadeItens})`;
    selecionar('[data-carrinho-subtotal]').textContent = formatarMoeda(resumo.subtotalCentavos / 100);
    selecionar('[data-carrinho-total]').textContent = formatarMoeda(resumo.subtotalCentavos / 100);
  };

  lista.addEventListener('click', (evento) => {
    const botao = evento.target.closest('[data-carrinho-acao]');
    if (!botao) return;

    const { carrinhoAcao: acao, produtoId } = botao.dataset;
    if (acao === 'remover') {
      removerDoCarrinho(produtoId);
      return;
    }

    const item = obterResumoCarrinho().itens.find((produto) => produto.id === produtoId);
    if (!item) return;
    definirQuantidadeCarrinho(produtoId, item.quantidade + (acao === 'aumentar' ? 1 : -1));
  });

  botaoLimpar.addEventListener('click', esvaziarCarrinho);
  window.addEventListener('carrinho:alterado', renderizar);
  window.addEventListener('storage', (evento) => {
    if (evento.key === 'caseirinhos:carrinho:v1' || evento.key === null) renderizar();
  });
  renderizar();
}

function ligarFinalizacao() {
  const modal = selecionar('[data-carrinho-modal]');
  const formulario = selecionar('[data-checkout-form]', modal);
  const botaoFinalizar = selecionar('[data-carrinho-finalizar]');
  const botaoConfirmar = selecionar('[data-checkout-confirmar]', modal);
  const feedback = selecionar('[data-checkout-feedback]', modal);
  const campoNome = selecionar('[data-campo="nome"]', formulario);
  const campoTelefone = selecionar('[data-campo="telefone"]', formulario);
  const entradaNome = selecionar('[name="nome"]', formulario);
  const entradaTelefone = selecionar('[name="telefone"]', formulario);
  const sessao = obterSessao();
  const cadastro = sessao ? {
    nome: String(sessao.usuario.nome ?? '').trim(),
    telefone: normalizarTelefone(sessao.usuario.telefone),
  } : null;

  function exibirFeedback(mensagem) {
    feedback.textContent = mensagem;
    feedback.classList.remove('oculto');
  }

  function limparFeedback() {
    feedback.textContent = '';
    feedback.classList.add('oculto');
  }

  function validarNome() {
    const erro = validarObrigatorio(entradaNome.value, 'Informe seu nome completo.');
    if (erro) definirErroCampo(campoNome, erro);
    else limparErroCampo(campoNome);
    return erro;
  }

  function validarContato() {
    const erro = validarTelefoneBrasileiro(entradaTelefone.value);
    if (erro) definirErroCampo(campoTelefone, erro);
    else limparErroCampo(campoTelefone);
    return erro;
  }

  ouvir(botaoFinalizar, 'click', () => {
    const resumo = obterResumoCarrinho();
    if (!resumo.itens.length) return;

    limparFeedback();
    if (cadastro) {
      entradaNome.value = cadastro.nome;
      entradaTelefone.value = cadastro.telefone.length === 10 || cadastro.telefone.length === 11
        ? mascararTelefone(cadastro.telefone)
        : String(sessao.usuario.telefone ?? '');
      entradaNome.readOnly = true;
      entradaTelefone.readOnly = true;
      const contatoIncompleto = [validarNome(), validarContato()].some(Boolean);
      if (contatoIncompleto) {
        exibirFeedback('Seu cadastro não possui um nome e WhatsApp válidos. Atualize os dados da conta antes de continuar; não alteramos nem inventamos informações.');
        botaoConfirmar.disabled = true;
      } else {
        botaoConfirmar.disabled = false;
      }
    } else {
      entradaNome.readOnly = false;
      entradaTelefone.readOnly = false;
      limparErroCampo(campoNome);
      limparErroCampo(campoTelefone);
      botaoConfirmar.disabled = false;
    }

    modal.showModal();
  });

  modal.querySelectorAll('[data-checkout-fechar]').forEach((botao) => {
    ouvir(botao, 'click', () => modal.close());
  });
  ouvir(modal, 'click', (evento) => {
    if (evento.target === modal) modal.close();
  });
  ouvir(modal, 'cancel', (evento) => {
    evento.preventDefault();
    modal.close();
  });
  ouvir(document, 'keydown', (evento) => {
    if (evento.key === 'Escape' && modal.open) {
      evento.preventDefault();
      modal.close();
    }
  });
  ouvir(entradaNome, 'input', () => {
    limparFeedback();
    if (campoNome.classList.contains('campo--erro')) validarNome();
  });
  ouvir(entradaTelefone, 'input', () => {
    entradaTelefone.value = mascararTelefone(normalizarTelefone(entradaTelefone.value));
    limparFeedback();
    if (campoTelefone.classList.contains('campo--erro')) validarContato();
  });

  ouvir(formulario, 'submit', (evento) => {
    evento.preventDefault();
    limparFeedback();
    const erros = [validarNome(), validarContato()];
    if (erros.some(Boolean)) {
      selecionar('[aria-invalid="true"]', formulario).focus();
      return;
    }

    const resumo = obterResumoCarrinho();
    if (!resumo.itens.length) {
      modal.close();
      return;
    }

    const pedido = {
      origem: 'carrinho',
      numero: `LOCAL-${Date.now()}`,
      status: 'pendente',
      nome: entradaNome.value.trim(),
      telefone: normalizarTelefone(entradaTelefone.value),
      criadoEm: new Date().toISOString(),
      quantidadeItens: resumo.quantidadeItens,
      subtotalCentavos: resumo.subtotalCentavos,
      itens: resumo.itens.map((item) => ({
        id: item.id,
        nome: item.produto.nome,
        categoria: item.categoria,
        unidade: item.unidade,
        quantidade: item.quantidade,
        precoUnitarioCentavos: item.precoCentavos,
        subtotalCentavos: item.subtotalCentavos,
      })),
    };

    try {
      window.sessionStorage.setItem(CHAVE_ULTIMO_PEDIDO, JSON.stringify(pedido));
    } catch {
      exibirFeedback('Não foi possível guardar a confirmação neste navegador. O carrinho foi mantido; tente novamente ou habilite o armazenamento da sessão.');
      return;
    }

    esvaziarCarrinho();
    if (obterResumoCarrinho().itens.length) {
      exibirFeedback('Os dados do pedido foram preparados, mas o carrinho não pôde ser limpo. Tente novamente antes de continuar.');
      return;
    }

    window.location.assign('pedido-enviado.html');
  });
}

function normalizarTelefone(valor) {
  const digitos = String(valor ?? '').replace(/\D/g, '');
  if ((digitos.length === 12 || digitos.length === 13) && digitos.startsWith('55')) {
    return digitos.slice(2);
  }
  return digitos;
}

function validarTelefoneBrasileiro(valor) {
  const erroQuantidade = validarTelefone(valor, 'Informe um WhatsApp válido com 10 ou 11 dígitos, incluindo o DDD.');
  if (erroQuantidade) return erroQuantidade;

  const ddd = String(valor).replace(/\D/g, '').slice(0, 2);
  return DDD_VALIDOS.has(ddd) ? '' : 'Informe um DDD válido.';
}

function criarLinhaProduto(item) {
  const linha = criarElemento('article', { classes: ['carrinho__item'] });
  const imagem = criarElemento('img', {
    classes: ['carrinho__imagem'],
    atributos: {
      src: `../../${item.produto.imagem}`,
      alt: item.produto.nome,
      loading: 'lazy',
    },
  });
  const descricao = criarElemento('div', { classes: ['carrinho__produto'] });
  descricao.append(
    criarElemento('span', { classes: ['carrinho__categoria'], texto: item.categoria }),
    criarElemento('h2', { classes: ['carrinho__nome'], texto: item.produto.nome }),
    criarElemento('span', {
      classes: ['carrinho__preco-unitario'],
      texto: `${formatarMoeda(item.precoCentavos / 100)}${item.unidade}`,
    }),
  );

  const controles = criarElemento('div', { classes: ['carrinho__controles'] });
  const quantidade = criarElemento('div', {
    classes: ['carrinho__quantidade'],
    atributos: { role: 'group', 'aria-label': `Quantidade de ${item.produto.nome}` },
  });
  const diminuir = criarElemento('button', {
    atributos: {
      type: 'button',
      'data-carrinho-acao': 'diminuir',
      'data-produto-id': item.id,
      'aria-label': `Diminuir ${item.produto.nome}`,
    },
    texto: '−',
  });
  const aumentar = criarElemento('button', {
    atributos: {
      type: 'button',
      'data-carrinho-acao': 'aumentar',
      'data-produto-id': item.id,
      'aria-label': `Aumentar ${item.produto.nome}`,
    },
    texto: '+',
  });
  diminuir.disabled = item.quantidade <= 1;
  aumentar.disabled = item.quantidade >= 99;
  quantidade.append(
    diminuir,
    criarElemento('span', { atributos: { 'aria-live': 'polite' }, texto: String(item.quantidade) }),
    aumentar,
  );
  controles.append(
    quantidade,
    criarElemento('button', {
      classes: ['carrinho__remover'],
      atributos: {
        type: 'button',
        'data-carrinho-acao': 'remover',
        'data-produto-id': item.id,
        'aria-label': `Remover ${item.produto.nome} do carrinho`,
      },
      texto: 'Remover',
    }),
  );

  const valor = criarElemento('strong', {
    classes: ['carrinho__subtotal-item'],
    texto: formatarMoeda(item.subtotalCentavos / 100),
  });
  linha.append(imagem, descricao, controles, valor);
  return linha;
}

iniciarCarrinho();
