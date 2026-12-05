import { criarElemento, selecionar, selecionarTodos } from '../core/dom.js';
import { delegar, ouvir } from '../core/eventos.js';
import { mascararTelefone } from '../utils/mascaras.js';

const formatadorMoeda = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
});

function formatarMoeda(valor) {
  return formatadorMoeda.format(valor);
}

function lerValorMonetario(valor) {
  const normalizado = valor.trim().replace(/[^\d,.-]/g, '');
  const decimal = normalizado.includes(',')
    ? normalizado.replace(/\./g, '').replace(',', '.')
    : normalizado;
  const resultado = Number(decimal);
  return Number.isFinite(resultado) && resultado >= 0 ? resultado : 0;
}

function recebidoEm(pedido) {
  if (!pedido.criadoEm) return 'Não informado';
  return new Date(pedido.criadoEm).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' });
}

function formatarEndereco(endereco) {
  if (!endereco) return 'Não informado';

  const normalizarTrecho = (valor) => (
    typeof valor === 'string' || typeof valor === 'number' ? String(valor).trim() : ''
  );
  const ruaNumero = [normalizarTrecho(endereco.rua), normalizarTrecho(endereco.numero)]
    .filter(Boolean)
    .join(', ');
  const enderecoPrincipal = [ruaNumero, normalizarTrecho(endereco.bairro)]
    .filter(Boolean)
    .join(' - ');
  const complemento = normalizarTrecho(endereco.complemento);
  const partes = [enderecoPrincipal, complemento ? `Complemento: ${complemento}` : '']
    .filter(Boolean);

  return partes.join(' · ') || 'Não informado';
}

function nomeArquivoDaUrl(url) {
  try {
    return decodeURIComponent(new URL(url).pathname.split('/').pop()) || 'arquivo';
  } catch {
    return 'arquivo';
  }
}

function criarLinhaProduto(item) {
  const linha = criarElemento('li', { classes: ['painel-lateral__item'] });
  const informacoes = criarElemento('div', { classes: ['painel-lateral__item-info'] });
  const quantidade = Number.isSafeInteger(item.quantidade) ? item.quantidade : 0;
  const precoCentavos = Number.isSafeInteger(item.precoUnitario) ? item.precoUnitario : null;
  const nome = typeof item.nome === 'string' && item.nome.trim()
    ? item.nome.trim()
    : 'Produto sem nome';

  informacoes.append(
    criarElemento('strong', { classes: ['painel-lateral__item-nome'], texto: `${quantidade}x ${nome}` }),
    criarElemento('span', {
      classes: ['painel-lateral__item-preco'],
      texto: precoCentavos === null
        ? 'Preço não informado'
        : `${formatarMoeda(precoCentavos / 100)} cada`,
    }),
  );
  linha.append(
    informacoes,
    criarElemento('strong', {
      classes: ['painel-lateral__item-subtotal'],
      texto: precoCentavos === null
        ? '—'
        : formatarMoeda(precoCentavos * quantidade / 100),
    }),
  );
  return linha;
}

function obterValorOrcamento(pedido) {
  if (!pedido.orcamento) {
    return { valorBase: null, descricaoBase: 'Defina o valor pelos adicionais abaixo.' };
  }
  return {
    valorBase: pedido.orcamento.valor / 100,
    descricaoBase: pedido.orcamento.mensagem
      ? `Orçamento enviado: ${pedido.orcamento.mensagem}`
      : 'Orçamento enviado ao cliente.',
  };
}

function obterValorProdutos(itens) {
  if (!itens.length) {
    return { valorBase: null, descricaoBase: 'Nenhum produto encontrado no pedido.' };
  }

  const totalCentavos = itens.reduce(
    (total, item) => total + item.precoUnitario * item.quantidade,
    0,
  );
  if (!Number.isSafeInteger(totalCentavos) || totalCentavos <= 0) {
    return { valorBase: null, descricaoBase: 'Não foi possível calcular o subtotal dos produtos.' };
  }
  return {
    valorBase: totalCentavos / 100,
    descricaoBase: 'Subtotal dos produtos do pedido.',
  };
}

// Pedidos de encomenda carregam os campos (tamanho, sabor...) direto da API;
// pedidos do catálogo não têm esses campos, então eles aparecem como "Não se aplica".
function obterDetalhes(pedido) {
  const encomenda = pedido.encomenda;
  const itens = pedido.itens ?? [];
  const recebimento = pedido.tipoRecebimento ?? 'Não informado';
  const usarSubtotalProdutos = !encomenda && !pedido.orcamento;
  const { valorBase, descricaoBase } = usarSubtotalProdutos
    ? obterValorProdutos(itens)
    : obterValorOrcamento(pedido);

  if (encomenda) {
    return {
      recebidoEm: recebidoEm(pedido),
      campos: {
        tamanho: encomenda.tamanho || 'Não informado',
        sabor: encomenda.sabor || 'Não informado',
        recheio: encomenda.recheio || 'Não informado',
        tema: encomenda.tema || 'Não informado',
        mensagem: encomenda.mensagem || 'Não informada',
        alergias: encomenda.restricoes || 'Nenhuma informada',
        entrega: `${pedido.entrega} às ${pedido.horario}`,
        recebimento,
        endereco: formatarEndereco(pedido.endereco),
      },
      descricaoCliente: encomenda.descricao || 'Sem descrição adicional.',
      arquivo: encomenda.fotoUrl
        ? { nome: nomeArquivoDaUrl(encomenda.fotoUrl), tamanho: 'Imagem enviada pelo cliente' }
        : null,
      valorBase,
      descricaoBase,
      adicionais: [],
      descricaoMensagem: `bolo (${encomenda.tamanho}, ${encomenda.sabor})`,
      itensCatalogo: [],
    };
  }

  return {
    recebidoEm: recebidoEm(pedido),
    campos: {
      tamanho: 'Não se aplica',
      sabor: 'Não se aplica',
      recheio: 'Não se aplica',
      tema: 'Não se aplica',
      mensagem: 'Não se aplica',
      alergias: 'Não informado',
      entrega: `${pedido.entrega} às ${pedido.horario}`,
      recebimento,
      endereco: formatarEndereco(pedido.endereco),
    },
    descricaoCliente: pedido.observacoes.trim(),
    arquivo: null,
    valorBase,
    descricaoBase,
    adicionais: [],
    descricaoMensagem: `${pedido.tipo.toLocaleLowerCase('pt-BR')} (${pedido.resumo})`,
    itensCatalogo: itens,
  };
}

function criarLinhaAdicional(modelo, adicional = {}) {
  const linha = modelo.content.firstElementChild.cloneNode(true);
  linha.querySelector('[data-adicional-descricao]').value = adicional.descricao ?? '';
  linha.querySelector('[data-adicional-valor]').value = adicional.valor == null
    ? '0,00'
    : Number(adicional.valor).toFixed(2).replace('.', ',');
  return linha;
}

function obterAdicionais(lista) {
  return selecionarTodos('[data-adicional-linha]', lista).map((linha) => ({
    descricao: selecionar('[data-adicional-descricao]', linha).value.trim(),
    valor: lerValorMonetario(selecionar('[data-adicional-valor]', linha).value),
  }));
}

function montarMensagem(pedido, detalhes, valorBase, adicionais, total) {
  const primeiroNome = pedido.cliente.trim().split(/\s+/)[0];
  const [dia, mes] = pedido.entrega.split('/');
  const horario = pedido.horario.replace(':00', 'h');

  if (valorBase == null) {
    return `Olá, ${primeiroNome}! Recebemos sua encomenda de ${detalhes.descricaoMensagem} para ${dia}/${mes} às ${horario}. O orçamento será informado após a avaliação. Para confirmar, é só responder esta mensagem.`;
  }

  const resumoAdicionais = adicionais
    .filter((adicional) => adicional.descricao || adicional.valor > 0)
    .map((adicional) => `${adicional.descricao || 'Adicional'} ${formatarMoeda(adicional.valor)}`);
  const composicao = [
    `base ${formatarMoeda(valorBase)}`,
    ...resumoAdicionais,
  ].join(' + ');

  return `Olá, ${primeiroNome}! Recebemos sua encomenda de ${detalhes.descricaoMensagem} para ${dia}/${mes} às ${horario}. O orçamento ficou em ${formatarMoeda(total)} (${composicao}). Para confirmar, é só responder esta mensagem.`;
}

export function ligarPainelLateral({
  pedidos,
  aoSolicitarOrcamento,
  aoSolicitarRecusa,
}) {
  const listaPedidos = selecionar('[data-pedidos-lista]');
  const painel = selecionar('[data-painel-lateral]');
  if (!listaPedidos || !painel) return;

  const modeloAdicional = selecionar('[data-adicional-modelo]', painel);
  const listaAdicionais = selecionar('[data-adicionais-lista]', painel);
  const notas = selecionar('[data-notas-internas]', painel);
  const contadorNotas = selecionar('[data-contador-notas]', painel);
  const valorBaseContainer = selecionar('[data-valor-base-container]', painel);
  const valorBaseElemento = selecionar('[data-valor-base]', painel);
  const valorBaseRotulo = selecionar('[data-valor-base-rotulo]', painel);
  const totalElemento = selecionar('[data-total-orcamento]', painel);
  const tituloOrcamento = selecionar('[data-titulo-orcamento]', painel);
  const rotuloTotal = selecionar('[data-rotulo-total]', painel);
  const status = selecionar('[data-detalhe-status]', painel);
  let overflowAnterior;
  let pedidoAtivo;
  let detalhesAtivos;

  function atualizarContadorNotas() {
    contadorNotas.textContent = `${notas.value.length}/300`;
  }

  function calcularOrcamento() {
    const adicionais = obterAdicionais(listaAdicionais);
    const adicionaisTotal = adicionais.reduce((soma, adicional) => soma + adicional.valor, 0);
    const valorBase = detalhesAtivos.valorBase;
    const total = (valorBase ?? 0) + adicionaisTotal;
    return {
      adicionais,
      adicionaisTotal,
      valorBase,
      total,
      totalDefinido: valorBase != null || adicionaisTotal > 0,
    };
  }

  function atualizarOrcamento() {
    const { adicionaisTotal, valorBase, total } = calcularOrcamento();

    valorBaseElemento.textContent = valorBase == null ? 'A definir' : formatarMoeda(valorBase);
    totalElemento.textContent = valorBase == null && adicionaisTotal === 0
      ? 'A definir'
      : formatarMoeda(total);
  }

  function preencherPainel(pedido) {
    pedidoAtivo = pedido;
    detalhesAtivos = obterDetalhes(pedido);
    selecionar('[data-painel-conteudo]', painel).scrollTop = 0;
    selecionar('[data-detalhe-numero]', painel).textContent = pedido.numero;
    const statusPedido = pedido.status ?? 'pendente';
    const rotulosStatus = {
      pendente: 'Pendente de aprovação',
      'aguardando-cliente': 'Aguardando cliente',
      producao: 'Em produção',
      concluido: 'Concluído',
      recusado: 'Recusado',
    };
    status.textContent = rotulosStatus[statusPedido] ?? statusPedido;
    status.classList.remove(
      'etiqueta-status--pendente',
      'etiqueta-status--pedido-aguardando-cliente',
      'etiqueta-status--pedido-producao',
      'etiqueta-status--pedido-concluido',
      'etiqueta-status--pedido-recusado',
    );
    status.classList.add(statusPedido === 'pendente' ? 'etiqueta-status--pendente' : `etiqueta-status--pedido-${statusPedido}`);
    const acoesPedido = selecionar('.painel-lateral__acoes', painel);
    if (acoesPedido) acoesPedido.hidden = statusPedido !== 'pendente';
    selecionar('[data-detalhe-tipo]', painel).textContent = pedido.tipo;
    selecionar('[data-detalhe-recebido]', painel).textContent = detalhesAtivos.recebidoEm;
    selecionar('[data-detalhe-cliente]', painel).textContent = pedido.cliente;
    selecionar('[data-detalhe-telefone]', painel).textContent = mascararTelefone(pedido.telefone);
    const ehEncomenda = Boolean(pedido.encomenda);
    selecionarTodos('[data-detalhe-campo]', painel).forEach((campo) => {
      campo.textContent = detalhesAtivos.campos[campo.dataset.detalheCampo] ?? 'Não informado';
    });
    selecionarTodos('[data-detalhe-encomenda]', painel).forEach((campo) => {
      campo.hidden = !ehEncomenda;
    });
    selecionarTodos('[data-detalhe-entrega]', painel).forEach((campo) => {
      campo.hidden = !pedido.ehEntrega;
    });
    const secaoProdutos = selecionar('[data-detalhe-produtos]', painel);
    const listaItens = selecionar('[data-detalhe-itens]', painel);
    secaoProdutos.hidden = ehEncomenda;
    listaItens.replaceChildren(...detalhesAtivos.itensCatalogo.map(criarLinhaProduto));
    valorBaseContainer.hidden = !ehEncomenda;
    tituloOrcamento.textContent = ehEncomenda ? 'Orçamento' : 'Resumo do pedido';
    valorBaseRotulo.textContent = ehEncomenda ? 'Valor base' : 'Subtotal dos produtos';
    rotuloTotal.textContent = ehEncomenda ? 'Total do orçamento' : 'Total do pedido';
    const secaoDescricao = selecionar('[data-secao-descricao-cliente]', painel);
    secaoDescricao.hidden = !ehEncomenda && !detalhesAtivos.descricaoCliente;
    selecionar('[data-descricao-titulo]', painel).textContent = ehEncomenda
      ? 'Descrição do cliente'
      : 'Observações do pedido';
    selecionar('[data-descricao-cliente]', painel).textContent = detalhesAtivos.descricaoCliente;
    selecionar('[data-descricao-base]', painel).textContent = detalhesAtivos.descricaoBase;

    const arquivo = selecionar('[data-arquivo-referencia]', painel);
    const nomeArquivo = selecionar('[data-nome-arquivo]', painel);
    const tamanhoArquivo = selecionar('[data-tamanho-arquivo]', painel);
    const removerArquivo = selecionar('[data-remover-arquivo]', painel);
    arquivo.hidden = !detalhesAtivos.arquivo;
    if (detalhesAtivos.arquivo) {
      nomeArquivo.textContent = detalhesAtivos.arquivo.nome;
      tamanhoArquivo.textContent = detalhesAtivos.arquivo.tamanho;
    }
    removerArquivo.hidden = !detalhesAtivos.arquivo;

    listaAdicionais.replaceChildren(
      ...detalhesAtivos.adicionais.map((adicional) => criarLinhaAdicional(modeloAdicional, adicional)),
    );
    notas.value = '';
    atualizarContadorNotas();
    atualizarOrcamento();
  }

  function solicitarOrcamento() {
    if (!aoSolicitarOrcamento || !pedidoAtivo) return;

    const orcamento = calcularOrcamento();
    const tamanho = detalhesAtivos.campos.tamanho;
    const produtoBase = pedidoAtivo.tipo.toLocaleLowerCase('pt-BR');
    const descricaoBase = tamanho && tamanho !== 'Não informado'
      ? `Valor base (${produtoBase} ${tamanho})`
      : `Valor base (${produtoBase})`;
    const mensagemGerada = montarMensagem(
      pedidoAtivo,
      detalhesAtivos,
      orcamento.valorBase,
      orcamento.adicionais,
      orcamento.total,
    );
    const dados = {
      pedido: { ...pedidoAtivo },
      orcamento: {
        descricaoBase,
        valorBase: orcamento.valorBase,
        adicionais: orcamento.adicionais
          .filter((adicional) => adicional.descricao || adicional.valor > 0)
          .map((adicional) => ({
            descricao: adicional.descricao || 'Adicional',
            valor: adicional.valor,
          })),
        total: orcamento.total,
        totalDefinido: orcamento.totalDefinido,
      },
      mensagem: mensagemGerada,
    };

    painel.addEventListener('close', () => aoSolicitarOrcamento(dados), { once: true });
    painel.close();
  }

  function solicitarRecusa() {
    if (!aoSolicitarRecusa || !pedidoAtivo) return;

    const dados = { pedido: { ...pedidoAtivo } };
    painel.addEventListener('close', () => aoSolicitarRecusa(dados), { once: true });
    painel.close();
  }

  function reabrir() {
    if (!pedidoAtivo || painel.open) return;
    painel.showModal();
    document.documentElement.style.overflow = 'hidden';
  }

  delegar(listaPedidos, 'click', '[data-pedido-detalhes]', (_evento, botao) => {
    const pedido = pedidos.find((item) => item.numero === botao.dataset.pedidoDetalhes);
    if (!pedido) throw new Error(`Pedido demonstrativo não encontrado: ${botao.dataset.pedidoDetalhes}`);
    preencherPainel(pedido);
    painel.showModal();
    overflowAnterior = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
  });

  ouvir(painel, 'click', (evento) => {
    if (evento.target === painel || evento.target.closest('[data-painel-fechar]')) {
      painel.close();
      return;
    }

    if (evento.target.closest('[data-painel-aprovar]')) {
      solicitarOrcamento();
      return;
    }

    if (evento.target.closest('[data-painel-recusar]')) {
      solicitarRecusa();
      return;
    }

    if (evento.target.closest('[data-acao-visual]')) evento.preventDefault();
    if (evento.target.closest('[data-adicional-adicionar]')) {
      listaAdicionais.append(criarLinhaAdicional(modeloAdicional));
      atualizarOrcamento();
    }
    if (evento.target.closest('[data-remover-adicional]')) {
      evento.target.closest('[data-adicional-linha]').remove();
      atualizarOrcamento();
    }
  });

  ouvir(listaAdicionais, 'input', atualizarOrcamento);
  ouvir(notas, 'input', atualizarContadorNotas);
  ouvir(painel, 'close', () => {
    document.documentElement.style.overflow = overflowAnterior ?? '';
  });
  ouvir(document, 'keydown', (evento) => {
    if (evento.key === 'Escape' && painel.open) {
      evento.preventDefault();
      painel.close();
    }
  });

  return { reabrir };
}