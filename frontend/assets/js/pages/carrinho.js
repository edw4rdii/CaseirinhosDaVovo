import { montarParciais } from '../core/partials.js';
import { criarElemento, selecionar } from '../core/dom.js';
import { ouvir } from '../core/eventos.js';
import { obterSessao } from '../core/acesso.js';
import { identificarUsuarioNoCabecalho } from '../components/cabecalho.js';
import { ligarMenuCategorias } from '../components/menu-categorias.js';
import { ligarSeletorHorario } from '../components/seletor-horario.js';
import { definirErroCampo, limparErroCampo } from '../components/campo.js';
import {
  CHAVE_CARRINHO,
  alterarQuantidadeCarrinho,
  esvaziarCarrinho,
  obterQuantidadeCarrinho,
  obterResumoCarrinho,
  removerDoCarrinho,
} from '../services/carrinho-service.js';
import { resolverImagem } from '../services/produto-service.js';
import { ErroApi } from '../services/api.js';
import { CHAVE_ULTIMO_PEDIDO, criarPedidoCarrinho } from '../services/pedido-service.js';
import { formatarMoeda } from '../utils/formatadores.js';
import { mascararTelefone } from '../utils/mascaras.js';
import { paraInputData } from '../utils/datas.js';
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

  let renderizacao = 0;
  const renderizar = async () => {
    const atual = ++renderizacao;
    let resumo;
    try {
      resumo = await obterResumoCarrinho();
    } catch {
      if (atual !== renderizacao) return;
      vazio.hidden = true;
      comItens.hidden = false;
      botaoLimpar.hidden = true;
      lista.replaceChildren(criarElemento('p', {
        atributos: { role: 'alert' },
        texto: 'Não foi possível carregar o carrinho agora. Atualize a página para tentar de novo.',
      }));
      return;
    }
    if (atual !== renderizacao) return; // chegou uma atualização mais nova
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

    alterarQuantidadeCarrinho(produtoId, acao === 'aumentar' ? 1 : -1);
  });

  botaoLimpar.addEventListener('click', esvaziarCarrinho);
  window.addEventListener('carrinho:alterado', renderizar);
  window.addEventListener('storage', (evento) => {
    if (evento.key === CHAVE_CARRINHO || evento.key === null) renderizar();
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
  const campoRecebimento = selecionar('[data-campo="recebimento"]', formulario);
  const entradaNome = selecionar('[name="nome"]', formulario);
  const entradaTelefone = selecionar('[name="telefone"]', formulario);
  const entradaRecebimento = selecionar('[name="recebimento"]', formulario);
  const entradaData = selecionar('[name="data"]', formulario);
  const campoHorario = selecionar('[data-campo="horario"]', formulario);
  const entradaHorario = ligarSeletorHorario(campoHorario).entrada;
  const enderecoEntrega = selecionar('[data-checkout-endereco]', formulario);
  const botoesFechar = [...modal.querySelectorAll('[data-checkout-fechar]')];
  const sessao = obterSessao();
  const cadastro = sessao ? {
    nome: String(sessao.usuario.nome ?? '').trim(),
    telefone: normalizarTelefone(sessao.usuario.telefone),
  } : null;
  let submetendo = false;
  let pedidoRegistrado = false;
  let numeroPedidoRegistrado = '';

  function exibirFeedback(mensagem) {
    feedback.textContent = mensagem;
    feedback.classList.remove('oculto');
  }

  function limparFeedback() {
    feedback.textContent = '';
    feedback.classList.add('oculto');
  }

  function definirEnvioEmAndamento(emAndamento) {
    submetendo = emAndamento;
    botaoConfirmar.disabled = emAndamento;
    botaoConfirmar.textContent = emAndamento ? 'Enviando…' : 'Confirmar pedido';
    botoesFechar.forEach((botao) => {
      botao.disabled = emAndamento;
    });
  }

  function atualizarEnderecoEntrega() {
    const entregaSelecionada = entradaRecebimento.value === 'entrega';
    enderecoEntrega.hidden = !entregaSelecionada;
    if (!entregaSelecionada) {
      ['rua', 'numeroEndereco', 'bairro'].forEach((nome) => {
        limparErroCampo(selecionar(`[data-campo="${nome}"]`, formulario));
      });
    }
  }

  function validarCampo(nome) {
    const grupo = selecionar(`[data-campo="${nome}"]`, formulario);
    let erro = '';

    switch (nome) {
      case 'nome':
        erro = validarObrigatorio(entradaNome.value, 'Informe seu nome completo.');
        break;
      case 'telefone':
        erro = validarTelefoneBrasileiro(entradaTelefone.value);
        break;
      case 'recebimento':
        erro = ['retirada', 'entrega'].includes(entradaRecebimento.value)
          ? ''
          : 'Selecione retirada na loja ou entrega.';
        break;
      case 'data':
        entradaData.min = paraInputData();
        erro = validarObrigatorio(entradaData.value, 'Informe a data desejada.');
        if (!erro && entradaData.value < entradaData.min) {
          erro = 'A data desejada não pode ser anterior a hoje.';
        }
        break;
      case 'horario':
        erro = validarObrigatorio(entradaHorario.value, 'Informe o horário desejado.');
        if (!erro && !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(entradaHorario.value)) {
          erro = 'Informe um horário válido.';
        }
        break;
      case 'rua':
        erro = validarObrigatorio(selecionar('[name="rua"]', formulario).value, 'Informe a rua para entrega.');
        break;
      case 'numeroEndereco':
        erro = validarObrigatorio(selecionar('[name="numeroEndereco"]', formulario).value, 'Informe o número do endereço.');
        break;
      case 'bairro':
        erro = validarObrigatorio(selecionar('[name="bairro"]', formulario).value, 'Informe o bairro para entrega.');
        break;
      default:
        return '';
    }

    if (erro) definirErroCampo(grupo, erro);
    else limparErroCampo(grupo);
    return erro;
  }

  function validarFormulario() {
    const campos = ['nome', 'telefone', 'recebimento', 'data', 'horario'];
    if (entradaRecebimento.value === 'entrega') campos.push('rua', 'numeroEndereco', 'bairro');
    return campos.map(validarCampo).filter(Boolean);
  }

  function validarNome() {
    return validarCampo('nome');
  }

  function validarContato() {
    return validarCampo('telefone');
  }

  ouvir(botaoFinalizar, 'click', async () => {
    const resumo = await obterResumoCarrinho().catch(() => null);
    if (!resumo?.itens.length) return;

    limparFeedback();
    entradaData.min = paraInputData();
    atualizarEnderecoEntrega();
    if (pedidoRegistrado) {
      botaoConfirmar.disabled = true;
      exibirFeedback(`O pedido nº ${numeroPedidoRegistrado} já foi registrado. Não envie novamente.`);
    }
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
      } else if (!pedidoRegistrado) {
        botaoConfirmar.disabled = false;
      }
    } else {
      entradaNome.readOnly = false;
      entradaTelefone.readOnly = false;
      limparErroCampo(campoNome);
      limparErroCampo(campoTelefone);
      if (!pedidoRegistrado) botaoConfirmar.disabled = false;
    }

    modal.showModal();
  });

  botoesFechar.forEach((botao) => {
    ouvir(botao, 'click', () => modal.close());
  });
  ouvir(modal, 'click', (evento) => {
    if (!submetendo && evento.target === modal) modal.close();
  });
  ouvir(modal, 'cancel', (evento) => {
    evento.preventDefault();
    if (!submetendo) modal.close();
  });
  ouvir(document, 'keydown', (evento) => {
    if (evento.key === 'Escape' && modal.open && !submetendo) {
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
  ouvir(entradaRecebimento, 'change', () => {
    atualizarEnderecoEntrega();
    limparFeedback();
    if (campoRecebimento.classList.contains('campo--erro')) validarCampo('recebimento');
  });
  [
    ['data', entradaData],
    ['horario', entradaHorario],
    ['rua', selecionar('[name="rua"]', formulario)],
    ['numeroEndereco', selecionar('[name="numeroEndereco"]', formulario)],
    ['bairro', selecionar('[name="bairro"]', formulario)],
  ].forEach(([nome, entrada]) => {
    ouvir(entrada, 'input', () => {
      if (nome === 'horario') entrada.toggleAttribute('data-vazio', !entrada.value);
      limparFeedback();
      const grupo = selecionar(`[data-campo="${nome}"]`, formulario);
      if (grupo.classList.contains('campo--erro')) validarCampo(nome);
    });
    ouvir(entrada, 'change', () => {
      if (nome === 'horario') entrada.toggleAttribute('data-vazio', !entrada.value);
      limparFeedback();
      const grupo = selecionar(`[data-campo="${nome}"]`, formulario);
      if (grupo.classList.contains('campo--erro')) validarCampo(nome);
    });
  });
  entradaHorario.toggleAttribute('data-vazio', !entradaHorario.value);
  atualizarEnderecoEntrega();

  ouvir(formulario, 'submit', async (evento) => {
    evento.preventDefault();
    if (submetendo || pedidoRegistrado) return;
    limparFeedback();
    const erros = validarFormulario();
    if (erros.some(Boolean)) {
      selecionar('[aria-invalid="true"]', formulario).focus();
      return;
    }

    try {
      const chaveTeste = `${CHAVE_ULTIMO_PEDIDO}:teste`;
      window.sessionStorage.setItem(chaveTeste, 'ok');
      window.sessionStorage.removeItem(chaveTeste);
    } catch {
      exibirFeedback('Não foi possível guardar a confirmação neste navegador. O carrinho foi mantido e o pedido não foi enviado.');
      return;
    }

    definirEnvioEmAndamento(true);
    let resumo;
    try {
      resumo = await obterResumoCarrinho();
    } catch {
      definirEnvioEmAndamento(false);
      exibirFeedback('Não foi possível carregar o carrinho. Tente novamente.');
      return;
    }
    if (!resumo.itens.length) {
      definirEnvioEmAndamento(false);
      modal.close();
      return;
    }

    try {
      const pedido = await criarPedidoCarrinho({
        nome: entradaNome.value.trim(),
        telefone: normalizarTelefone(entradaTelefone.value),
        tipo: entradaRecebimento.value,
        dataEntrega: `${entradaData.value}T${entradaHorario.value}`,
        endereco: entradaRecebimento.value === 'entrega' ? {
          rua: selecionar('[name="rua"]', formulario).value.trim(),
          numero: selecionar('[name="numeroEndereco"]', formulario).value.trim(),
          bairro: selecionar('[name="bairro"]', formulario).value.trim(),
          complemento: selecionar('[name="complemento"]', formulario).value.trim(),
        } : undefined,
        itens: resumo.itens.map((item) => ({
          id: item.id,
          nome: item.produto.nome,
          categoria: item.categoria,
          unidade: item.unidade,
          quantidade: item.quantidade,
        })),
      });
      pedidoRegistrado = true;
      numeroPedidoRegistrado = String(pedido.numero);
      const confirmacao = { origem: 'carrinho', ...pedido };

      try {
        window.sessionStorage.setItem(CHAVE_ULTIMO_PEDIDO, JSON.stringify(confirmacao));
      } catch {
        definirEnvioEmAndamento(false);
        botaoConfirmar.disabled = true;
        exibirFeedback(`O pedido nº ${pedido.numero} foi registrado. Não foi possível guardar a confirmação; anote o número e não envie o pedido novamente.`);
        return;
      }

      esvaziarCarrinho();
      if (obterQuantidadeCarrinho() > 0) {
        definirEnvioEmAndamento(false);
        botaoConfirmar.disabled = true;
        exibirFeedback(`O pedido nº ${pedido.numero} foi registrado, mas o carrinho não pôde ser limpo. Não envie novamente.`);
        return;
      }

      window.location.assign('pedido-enviado.html');
    } catch (erro) {
      definirEnvioEmAndamento(false);
      if (pedidoRegistrado) {
        botaoConfirmar.disabled = true;
        exibirFeedback(`O pedido nº ${numeroPedidoRegistrado} foi registrado, mas não foi possível concluir a confirmação local. Não envie novamente; consulte a loja com esse número.`);
        return;
      }
      exibirFeedback(erro instanceof ErroApi
        ? `${erro.message.replace(/[.!?]+$/, '')}. Seu carrinho foi mantido.`
        : 'Não foi possível registrar o pedido. Seu carrinho foi mantido; tente novamente.');
    }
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
      src: resolverImagem(item.produto.imagem, '../../'),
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
