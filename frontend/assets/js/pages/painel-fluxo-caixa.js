import { CATEGORIAS_POR_TIPO, DATA_REFERENCIA_FLUXO_CAIXA } from '../../../data/mocks/lancamentos-fluxo-caixa.js';
import { montarParciais } from '../core/partials.js';
import { criarElemento, selecionar, selecionarTodos } from '../core/dom.js';
import { ouvir } from '../core/eventos.js';
import { ligarModalLancamento } from '../components/modal-lancamento.js';
import { ligarDetalheLancamento } from '../components/lancamento-detalhe.js';
import { ligarModalExcluirLancamento } from '../components/modal-excluir-lancamento.js';
import {
  adicionarLancamentoFluxoCaixa,
  atualizarLancamentoFluxoCaixa,
  excluirLancamentoFluxoCaixa,
  obterLancamentosFluxoCaixa,
  resumirLancamentos,
} from '../services/fluxo-caixa-service.js';
import { aplicarMascara } from '../utils/mascaras.js';
import { converterDataParaISO, formatarDataInput } from '../utils/datas.js';
import { formatarMoeda } from '../utils/formatadores.js';

const ITENS_POR_PAGINA = 7;
const SALDO_INICIAL_DEMONSTRATIVO = 7460;
const FORMATADOR_DATA = new Intl.DateTimeFormat('pt-BR', { weekday: 'long' });
const ROTULOS_STATUS = {
  pago: 'Pago',
  'a-pagar': 'A pagar',
  'a-receber': 'A receber',
  vencido: 'Vencido',
};

export async function iniciarPainelFluxoCaixa() {
  await montarParciais();

  const elementos = obterElementos();
  if (Object.values(elementos).some((elemento) => !elemento)) return;

  let lancamentos;
  try {
    lancamentos = obterLancamentosFluxoCaixa();
  } catch (erro) {
    console.error(erro);
    mostrarFeedback(elementos.feedback, erro.message, true);
    return;
  }

  const dadosLancamentos = { lista: lancamentos };
  const estado = {
    tipo: '',
    categoria: '',
    consulta: '',
    dataInicial: '',
    dataFinal: '',
    periodo: '',
    ordenacao: 'recentes',
    pagina: 1,
  };
  const mesReferencia = DATA_REFERENCIA_FLUXO_CAIXA.slice(0, 7);
  if (lancamentos.every((lancamento) => lancamento.data.startsWith(mesReferencia))) {
    aplicarPeriodo(estado, 'mes');
  }
  elementos.dataInicial.value = formatarDataInput(estado.dataInicial);
  elementos.dataFinal.value = formatarDataInput(estado.dataFinal);
  elementos.calendarioInicial.value = estado.dataInicial;
  elementos.calendarioFinal.value = estado.dataFinal;

  const modalLancamento = ligarModalLancamento({
    aoSalvar(dados) {
      const editando = Boolean(dados.id);
      if (editando) atualizarLancamentoFluxoCaixa(dados.id, dados);
      else adicionarLancamentoFluxoCaixa(dados);

      dadosLancamentos.lista = obterLancamentosFluxoCaixa();
      limparFiltros(elementos, estado);
      renderizar(elementos, estado, dadosLancamentos.lista);
      mostrarFeedback(
        elementos.feedback,
        editando ? 'Lançamento atualizado com sucesso.' : 'Lançamento cadastrado com sucesso.',
      );
    },
  });
  const detalheLancamento = ligarDetalheLancamento();
  const modalExcluirLancamento = ligarModalExcluirLancamento({
    aoExcluir(id) {
      excluirLancamentoFluxoCaixa(id);
      dadosLancamentos.lista = obterLancamentosFluxoCaixa();
      limparFiltros(elementos, estado);
      renderizar(elementos, estado, dadosLancamentos.lista);
      mostrarFeedback(elementos.feedback, 'Lançamento excluído com sucesso.');
    },
  });

  preencherCategorias(elementos.categoria, lancamentos);
  ligarEventos(elementos, estado, dadosLancamentos, modalLancamento, detalheLancamento, modalExcluirLancamento);
  renderizar(elementos, estado, dadosLancamentos.lista);
}

function obterElementos() {
  return {
    categoria: selecionar('[data-categoria]'),
    feedback: selecionar('[data-fluxo-caixa-feedback]'),
    saldoAtual: selecionar('[data-saldo-atual]'),
    busca: selecionar('[data-busca]'),
    dataInicial: selecionar('[data-data-inicial]'),
    dataFinal: selecionar('[data-data-final]'),
    calendarioInicial: selecionar('[data-calendario-inicial]'),
    calendarioFinal: selecionar('[data-calendario-final]'),
    ordenacao: selecionar('[data-ordenacao]'),
    abas: selecionarTodos('[data-abas-tipo] [data-tipo]'),
    periodos: selecionarTodos('[data-periodo]'),
    tabela: selecionar('[data-lancamentos]'),
    filtrosAplicados: selecionar('[data-filtros-aplicados]'),
    chipsFiltro: selecionar('[data-chips-filtro]'),
    limparFiltros: selecionar('[data-limpar-filtros]'),
    contagemTodos: selecionar('[data-contagem-todos]'),
    contagemEntradasAba: selecionar('[data-contagem-entradas-aba]'),
    contagemSaidasAba: selecionar('[data-contagem-saidas-aba]'),
    totalEntradas: selecionar('[data-total-entradas]'),
    totalSaidas: selecionar('[data-total-saidas]'),
    contagemEntradas: selecionar('[data-contagem-entradas]'),
    contagemSaidas: selecionar('[data-contagem-saidas]'),
    resultadoPeriodo: selecionar('[data-resultado-periodo]'),
    pendencias: selecionar('[data-pendencias]'),
    totalLancamentos: selecionar('[data-total-lancamentos]'),
    subtotalEntradas: selecionar('[data-subtotal-entradas]'),
    subtotalSaidas: selecionar('[data-subtotal-saidas]'),
    subtotalResultado: selecionar('[data-subtotal-resultado]'),
    contagemPagina: selecionar('[data-contagem-pagina]'),
    paginaAtual: selecionar('[data-pagina-atual]'),
    paginaAnterior: selecionar('[data-pagina-anterior]'),
    paginaProxima: selecionar('[data-pagina-proxima]'),
  };
}

function preencherCategorias(seletor, lancamentos) {
  const categorias = [...new Set([
    ...CATEGORIAS_POR_TIPO.entrada,
    ...CATEGORIAS_POR_TIPO.saida,
    ...lancamentos.map((lancamento) => lancamento.categoria),
  ])]
    .sort((a, b) => a.localeCompare(b, 'pt-BR'));
  seletor.append(...categorias.map((categoria) => criarElemento('option', {
    atributos: { value: categoria },
    texto: categoria,
  })));
}

function ligarEventos(elementos, estado, dadosLancamentos, modalLancamento, detalheLancamento, modalExcluirLancamento) {
  const atualizarFiltros = () => {
    sincronizarEstadoCampos(elementos, estado);
    estado.pagina = 1;
    renderizar(elementos, estado, dadosLancamentos.lista);
  };

  ouvir(elementos.categoria, 'change', atualizarFiltros);
  ouvir(elementos.busca, 'input', atualizarFiltros);
  ligarCampoData(elementos.dataInicial, elementos.calendarioInicial, (data) => {
    estado.dataInicial = data;
    estado.periodo = '';
    atualizarFiltros();
  });
  ligarCampoData(elementos.dataFinal, elementos.calendarioFinal, (data) => {
    estado.dataFinal = data;
    estado.periodo = '';
    atualizarFiltros();
  });
  ouvir(elementos.ordenacao, 'change', () => {
    estado.ordenacao = elementos.ordenacao.value;
    estado.pagina = 1;
    renderizar(elementos, estado, dadosLancamentos.lista);
  });
  elementos.abas.forEach((aba) => ouvir(aba, 'click', () => {
    estado.tipo = aba.dataset.tipo;
    estado.pagina = 1;
    renderizar(elementos, estado, dadosLancamentos.lista);
  }));
  elementos.periodos.forEach((botao) => ouvir(botao, 'click', () => {
    aplicarPeriodo(estado, botao.dataset.periodo);
    elementos.dataInicial.value = formatarDataInput(estado.dataInicial);
    elementos.dataFinal.value = formatarDataInput(estado.dataFinal);
    elementos.calendarioInicial.value = estado.dataInicial;
    elementos.calendarioFinal.value = estado.dataFinal;
    estado.pagina = 1;
    renderizar(elementos, estado, dadosLancamentos.lista);
  }));
  ouvir(elementos.limparFiltros, 'click', () => {
    limparFiltros(elementos, estado);
    renderizar(elementos, estado, dadosLancamentos.lista);
  });
  ouvir(elementos.chipsFiltro, 'click', (evento) => {
    const botao = evento.target.closest('[data-remover-filtro]');
    if (!botao) return;
    removerFiltro(botao.dataset.removerFiltro, elementos, estado);
    estado.pagina = 1;
    renderizar(elementos, estado, dadosLancamentos.lista);
  });
  ouvir(elementos.paginaAnterior, 'click', () => {
    estado.pagina = Math.max(1, estado.pagina - 1);
    renderizar(elementos, estado, dadosLancamentos.lista);
  });
  ouvir(elementos.paginaProxima, 'click', () => {
    estado.pagina += 1;
    renderizar(elementos, estado, dadosLancamentos.lista);
  });
  ouvir(elementos.tabela, 'click', (evento) => {
    const botaoAcao = evento.target.closest('[data-acao-lancamento]');
    if (!botaoAcao) return;
    const id = botaoAcao.closest('[data-lancamento]')?.dataset.lancamento;
    const lancamento = dadosLancamentos.lista.find((item) => item.id === id);
    if (!lancamento) {
      mostrarFeedback(elementos.feedback, 'Não foi possível localizar este lançamento.', true);
      return;
    }
    if (botaoAcao.dataset.acaoLancamento === 'ver') {
      detalheLancamento.abrir(lancamento);
    } else if (botaoAcao.dataset.acaoLancamento === 'editar') {
      modalLancamento.editar(lancamento);
    } else if (botaoAcao.dataset.acaoLancamento === 'excluir') {
      modalExcluirLancamento.abrir(lancamento);
    }
  });
  ouvir(elementos.tabela, 'click', (evento) => {
    if (!evento.target.closest('[data-adicionar-primeiro-lancamento]')) return;
    selecionar('[data-adicionar-lancamento]')?.click();
  });
}

function limparFiltros(elementos, estado) {
  estado.tipo = '';
  estado.categoria = '';
  estado.consulta = '';
  estado.dataInicial = '';
  estado.dataFinal = '';
  estado.periodo = '';
  estado.pagina = 1;
  elementos.categoria.value = '';
  elementos.busca.value = '';
  elementos.dataInicial.value = '';
  elementos.dataFinal.value = '';
  elementos.calendarioInicial.value = '';
  elementos.calendarioFinal.value = '';
}

function sincronizarEstadoCampos(elementos, estado) {
  estado.categoria = elementos.categoria.value;
  estado.consulta = normalizar(elementos.busca.value.trim());
}

function ligarCampoData(campo, seletorNativo, aoAlterar) {
  ouvir(campo, 'beforeinput', (evento) => {
    if (evento.data && /[^0-9/]/.test(evento.data)) evento.preventDefault();
  });
  ouvir(campo, 'input', () => {
    aplicarMascara(campo, 8, '/');
    const dataISO = converterDataParaISO(campo.value);
    seletorNativo.value = dataISO;
    aoAlterar(dataISO);
  });
  ouvir(campo, 'click', () => {
    if (typeof seletorNativo.showPicker === 'function') seletorNativo.showPicker();
    else seletorNativo.click();
  });
  ouvir(seletorNativo, 'change', () => {
    campo.value = formatarDataInput(seletorNativo.value);
    campo.dispatchEvent(new Event('input', { bubbles: true }));
  });
}

function aplicarPeriodo(estado, periodo) {
  const [ano, mes, dia] = DATA_REFERENCIA_FLUXO_CAIXA.split('-').map(Number);
  const dataReferencia = new Date(ano, mes - 1, dia);
  let inicial = new Date(dataReferencia);
  let final = new Date(dataReferencia);

  if (periodo === 'sete-dias') inicial.setDate(inicial.getDate() - 6);
  if (periodo === 'mes') {
    inicial = new Date(ano, mes - 1, 1);
    final = new Date(ano, mes, 0);
  }

  estado.dataInicial = chaveData(inicial);
  estado.dataFinal = chaveData(final);
  estado.periodo = periodo;
}

function removerFiltro(filtro, elementos, estado) {
  if (filtro === 'periodo') {
    estado.dataInicial = '';
    estado.dataFinal = '';
    estado.periodo = '';
    elementos.dataInicial.value = '';
    elementos.dataFinal.value = '';
    elementos.calendarioInicial.value = '';
    elementos.calendarioFinal.value = '';
  } else if (filtro === 'categoria') {
    estado.categoria = '';
    elementos.categoria.value = '';
  } else if (filtro === 'busca') {
    estado.consulta = '';
    elementos.busca.value = '';
  } else if (filtro === 'tipo') {
    estado.tipo = '';
  }
}

function renderizar(elementos, estado, lancamentos) {
  const filtradosSemTipo = filtrarLancamentos(lancamentos, estado, false);
  const filtrados = filtrarLancamentos(lancamentos, estado, true);
  const ordenados = ordenarLancamentos(filtrados, estado.ordenacao);
  const quantidadePaginas = Math.max(1, Math.ceil(ordenados.length / ITENS_POR_PAGINA));
  estado.pagina = Math.min(estado.pagina, quantidadePaginas);
  const inicio = (estado.pagina - 1) * ITENS_POR_PAGINA;
  const pagina = ordenados.slice(inicio, inicio + ITENS_POR_PAGINA);
  const resumoIndicadores = resumirLancamentos(filtradosSemTipo);
  const resumoTabela = resumirLancamentos(filtrados);
  const resumoGeral = resumirLancamentos(lancamentos);

  elementos.saldoAtual.textContent = formatarMoeda(
    SALDO_INICIAL_DEMONSTRATIVO + resumoGeral.totalEntradas - resumoGeral.totalSaidas,
  );
  elementos.abas.forEach((aba) => {
    aba.setAttribute('aria-pressed', String(aba.dataset.tipo === estado.tipo));
  });
  elementos.contagemTodos.textContent = String(filtradosSemTipo.length);
  elementos.contagemEntradasAba.textContent = String(resumoIndicadores.quantidadeEntradas);
  elementos.contagemSaidasAba.textContent = String(resumoIndicadores.quantidadeSaidas);
  elementos.totalEntradas.textContent = formatarMoeda(resumoIndicadores.totalEntradas);
  elementos.totalSaidas.textContent = formatarMoeda(resumoIndicadores.totalSaidas);
  elementos.contagemEntradas.textContent = `${resumoIndicadores.quantidadeEntradas} ${pluralizar(resumoIndicadores.quantidadeEntradas, 'lançamento', 'lançamentos')}`;
  elementos.contagemSaidas.textContent = `${resumoIndicadores.quantidadeSaidas} ${pluralizar(resumoIndicadores.quantidadeSaidas, 'lançamento', 'lançamentos')}`;
  elementos.resultadoPeriodo.textContent = formatarResultado(
    resumoIndicadores.totalEntradas - resumoIndicadores.totalSaidas,
  );
  elementos.pendencias.textContent = `A receber ${formatarMoeda(resumoIndicadores.totalAReceber)} · A pagar ${formatarMoeda(resumoIndicadores.totalAPagar)}`;
  elementos.totalLancamentos.textContent = filtrados.length === 1
    ? '1 lançamento filtrado'
    : `${filtrados.length} lançamentos filtrados`;
  elementos.subtotalEntradas.textContent = `+ ${formatarMoeda(resumoTabela.totalEntradas)}`;
  elementos.subtotalSaidas.textContent = `− ${formatarMoeda(resumoTabela.totalSaidas)}`;
  elementos.subtotalResultado.textContent = formatarResultado(resumoTabela.totalEntradas - resumoTabela.totalSaidas);
  elementos.contagemPagina.textContent = filtrados.length
    ? `Mostrando ${inicio + 1}–${Math.min(inicio + ITENS_POR_PAGINA, filtrados.length)} de ${filtrados.length} ${pluralizar(filtrados.length, 'lançamento', 'lançamentos')}`
    : 'Mostrando 0 de 0 lançamentos';
  elementos.paginaAtual.textContent = `Página ${estado.pagina} de ${quantidadePaginas}`;
  elementos.paginaAnterior.disabled = estado.pagina === 1;
  elementos.paginaProxima.disabled = estado.pagina === quantidadePaginas;

  elementos.tabela.replaceChildren(...(pagina.length
    ? pagina.map(criarLinhaLancamento)
    : [lancamentos.length ? criarLinhaSemResultados() : criarLinhaEstadoVazio()]));
  renderizarFiltrosAplicados(elementos, estado);
  renderizarPeriodos(elementos.periodos, estado.periodo);
}

function filtrarLancamentos(lancamentos, estado, incluirTipo) {
  return lancamentos.filter((lancamento) => {
    const correspondeTipo = !incluirTipo || !estado.tipo || lancamento.tipo === estado.tipo;
    const correspondeCategoria = !estado.categoria || lancamento.categoria === estado.categoria;
    const correspondeDataInicial = !estado.dataInicial || lancamento.data >= estado.dataInicial;
    const correspondeDataFinal = !estado.dataFinal || lancamento.data <= estado.dataFinal;
    const textoLancamento = normalizar(`${lancamento.descricao} ${lancamento.detalhe} ${lancamento.categoria}`);
    const correspondeBusca = !estado.consulta || textoLancamento.includes(estado.consulta);
    return correspondeTipo && correspondeCategoria && correspondeDataInicial && correspondeDataFinal && correspondeBusca;
  });
}

function ordenarLancamentos(lancamentos, ordenacao) {
  const resultado = [...lancamentos];
  if (ordenacao === 'antigos') return resultado.reverse();
  if (ordenacao === 'maior-valor') return resultado.sort((a, b) => b.valor - a.valor);
  if (ordenacao === 'menor-valor') return resultado.sort((a, b) => a.valor - b.valor);
  return resultado;
}

function criarLinhaLancamento(lancamento) {
  const linha = criarElemento('tr', { atributos: { 'data-lancamento': lancamento.id } });
  const [ano, mes, dia] = lancamento.data.split('-').map(Number);
  const data = new Date(ano, mes - 1, dia);
  const celulaData = criarElemento('td');
  celulaData.append(
    criarElemento('time', {
      classes: ['painel-fluxo-caixa__data'],
      atributos: { datetime: lancamento.data },
      texto: `${String(dia).padStart(2, '0')}/${String(mes).padStart(2, '0')}/${ano}`,
    }),
    criarElemento('span', {
      classes: ['painel-fluxo-caixa__dia-semana'],
      texto: capitalizar(FORMATADOR_DATA.format(data)),
    }),
  );

  const descricao = criarElemento('td', { classes: ['painel-fluxo-caixa__descricao'] });
  descricao.append(
    criarElemento('strong', { texto: lancamento.descricao }),
    criarElemento('span', { texto: lancamento.detalhe }),
  );

  const etiquetaStatus = criarElemento('span', {
    classes: ['etiqueta-status', `etiqueta-status--fluxo-${lancamento.status}`],
    texto: ROTULOS_STATUS[lancamento.status],
  });
  const valor = lancamento.tipo === 'entrada' ? `+ ${formatarMoeda(lancamento.valor)}` : `− ${formatarMoeda(lancamento.valor)}`;

  const celulaStatus = criarElemento('td');
  celulaStatus.append(etiquetaStatus);
  linha.append(
    celulaData,
    descricao,
    criarElemento('td', {
      classes: ['painel-fluxo-caixa__categoria'],
      texto: lancamento.categoria,
    }),
    celulaStatus,
    criarElemento('td', {
      classes: ['painel-fluxo-caixa__valor', `painel-fluxo-caixa__valor--${lancamento.tipo}`],
      texto: valor,
    }),
    criarCelulaAcoes(lancamento),
  );
  return linha;
}

function criarCelulaAcoes(lancamento) {
  const celula = criarElemento('td', { classes: ['painel-fluxo-caixa__acoes-linha'] });
  [
    { rotulo: 'Ver', acao: 'ver', habilitada: true },
    { rotulo: 'Editar', acao: 'editar', habilitada: true },
    { rotulo: 'Excluir', acao: 'excluir', habilitada: true },
  ].forEach(({ rotulo, acao, habilitada }) => {
    const atributos = {
      type: 'button',
      'aria-label': `${rotulo} ${lancamento.descricao}`,
    };
    if (habilitada) atributos['data-acao-lancamento'] = acao;
    else {
      atributos.disabled = '';
      atributos.title = 'Disponível em uma próxima etapa';
    }
    celula.append(criarElemento('button', {
      classes: ['link', 'painel-fluxo-caixa__acao'],
      atributos,
      texto: rotulo,
    }));
  });
  return celula;
}

function criarLinhaSemResultados() {
  const linha = criarElemento('tr');
  linha.append(criarElemento('td', {
    classes: ['painel-fluxo-caixa__sem-resultados'],
    atributos: { colspan: '6' },
    texto: 'Nenhum lançamento corresponde aos filtros atuais.',
  }));
  return linha;
}

function criarLinhaEstadoVazio() {
  const linha = criarElemento('tr');
  const celula = criarElemento('td', {
    classes: ['painel-fluxo-caixa__estado-vazio'],
    atributos: { colspan: '6' },
  });
  celula.append(
    criarElemento('strong', { texto: 'Nenhum lançamento cadastrado' }),
    criarElemento('span', { texto: 'Adicione sua primeira entrada ou saída para começar a acompanhar o fluxo de caixa.' }),
  );
  const botao = criarElemento('button', {
    classes: ['botao', 'botao--primario', 'painel-fluxo-caixa__estado-vazio-botao'],
    atributos: { type: 'button', 'data-adicionar-primeiro-lancamento': '' },
    texto: 'Adicionar lançamento',
  });
  celula.append(botao);
  linha.append(celula);
  return linha;
}

function renderizarFiltrosAplicados(elementos, estado) {
  const filtros = [];
  if (estado.periodo) {
    const rotulos = { hoje: 'Hoje', 'sete-dias': '7 dias', mes: 'Este mês' };
    filtros.push({ chave: 'periodo', rotulo: rotulos[estado.periodo] });
  } else if (estado.dataInicial || estado.dataFinal) {
    filtros.push({
      chave: 'periodo',
      rotulo: `${formatarDataFiltro(estado.dataInicial, 'Sem data inicial')} – ${formatarDataFiltro(estado.dataFinal, 'Sem data final')}`,
    });
  }
  if (estado.tipo) filtros.push({ chave: 'tipo', rotulo: estado.tipo === 'entrada' ? 'Entradas' : 'Saídas' });
  if (estado.categoria) filtros.push({ chave: 'categoria', rotulo: estado.categoria });
  if (estado.consulta) filtros.push({ chave: 'busca', rotulo: `Busca: ${estado.consulta}` });

  elementos.filtrosAplicados.hidden = filtros.length === 0;
  elementos.chipsFiltro.replaceChildren(...filtros.map(({ chave, rotulo }) => {
    const chip = criarElemento('button', {
      classes: ['painel-fluxo-caixa__chip'],
      atributos: { type: 'button', 'data-remover-filtro': chave, 'aria-label': `Remover filtro ${rotulo}` },
      texto: rotulo,
    });
    chip.append(criarElemento('span', { atributos: { 'aria-hidden': 'true' }, texto: '×' }));
    return chip;
  }));
}

function renderizarPeriodos(periodos, periodoAtivo) {
  periodos.forEach((botao) => {
    botao.setAttribute('aria-pressed', String(botao.dataset.periodo === periodoAtivo));
  });
}

function formatarDataFiltro(data, ausencia) {
  if (!data) return ausencia;
  const [ano, mes, dia] = data.split('-');
  return `${dia}/${mes}/${ano}`;
}

function chaveData(data) {
  const ano = data.getFullYear();
  const mes = String(data.getMonth() + 1).padStart(2, '0');
  const dia = String(data.getDate()).padStart(2, '0');
  return `${ano}-${mes}-${dia}`;
}

function normalizar(texto) {
  return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR');
}

function capitalizar(texto) {
  return texto.charAt(0).toLocaleUpperCase('pt-BR') + texto.slice(1);
}

function formatarResultado(valor) {
  return valor < 0 ? `− ${formatarMoeda(Math.abs(valor))}` : formatarMoeda(valor);
}

function mostrarFeedback(elemento, mensagem, erro = false) {
  elemento.textContent = mensagem;
  elemento.classList.toggle('aviso--erro', erro);
  elemento.classList.remove('oculto');
  elemento.setAttribute('role', erro ? 'alert' : 'status');
}

function pluralizar(quantidade, singular, plural) {
  return quantidade === 1 ? singular : plural;
}

iniciarPainelFluxoCaixa();