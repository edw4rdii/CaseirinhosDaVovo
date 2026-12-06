import { obterEntregas } from '../services/pedidos-calendario-service.js';
import { montarParciais } from '../core/partials.js';
import { exigirAdmin } from '../core/guarda.js';
import { ligarSair } from '../components/cabecalho.js';
import { criarElemento, selecionar } from '../core/dom.js';
import { ouvir } from '../core/eventos.js';
import { carregarIndicadorPedidosPendentes } from '../components/indicador-pedidos-pendentes.js';

const MESES = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' });
const FORMATADOR_DATA = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'full' });
const DATA_ATUAL = (new Date()).toISOString().slice(0, 10);

export async function iniciarPainelCalendario() {
  if (!(await exigirAdmin())) return;
  await montarParciais();
  ligarSair('pages/auth/login.html');
  carregarIndicadorPedidosPendentes();

  const tituloMes = selecionar('[data-mes-titulo]');
  const legendaCalendario = selecionar('[data-calendario-legenda]');
  const diasCalendario = selecionar('[data-calendario-dias]');
  const botaoAnterior = selecionar('[data-mes-anterior]');
  const botaoProximo = selecionar('[data-mes-proximo]');
  if (!tituloMes || !legendaCalendario || !diasCalendario || !botaoAnterior || !botaoProximo) return;

  let mesSelecionado = new Date(2026, 11, 3);

  async function atualizarMes(deslocamento) {
    mesSelecionado = new Date(mesSelecionado.getFullYear(), mesSelecionado.getMonth() + deslocamento, 1);
    await renderizarCalendario(mesSelecionado, DATA_ATUAL, tituloMes, legendaCalendario, diasCalendario);
  }

  ouvir(botaoAnterior, 'click', () => atualizarMes(-1));
  ouvir(botaoProximo, 'click', () => atualizarMes(1));
  await renderizarCalendario(mesSelecionado, DATA_ATUAL, tituloMes, legendaCalendario, diasCalendario);
}

async function renderizarCalendario(mes, hoje, tituloMes, legendaCalendario, diasCalendario) {
  const mesFormatado = capitalizar(MESES.format(mes));
  tituloMes.textContent = mesFormatado;
  legendaCalendario.textContent = `Calendário de entregas de ${mesFormatado.toLocaleLowerCase('pt-BR')}`;

  const primeiroDia = new Date(mes.getFullYear(), mes.getMonth(), 1);
  const ultimoDia = new Date(mes.getFullYear(), mes.getMonth() + 1, 0);
  const quantidadeDias = ultimoDia.getDate();
  const quantidadeCelulas = Math.ceil((primeiroDia.getDay() + quantidadeDias) / 7) * 7;
  const inicioGrade = new Date(mes.getFullYear(), mes.getMonth(), 1 - primeiroDia.getDay());
  const semanas = [];

  let entregas = [];
  try {
    entregas = await obterEntregas({ dataInicio: chaveData(primeiroDia), dataFim: chaveData(ultimoDia) });
  } catch (erro) {
    console.error('Não foi possível carregar os pedidos do calendário.', erro);
  }

  for (let indice = 0; indice < quantidadeCelulas; indice += 1) {
    const data = new Date(inicioGrade.getFullYear(), inicioGrade.getMonth(), inicioGrade.getDate() + indice);
    const semanaIndice = Math.floor(indice / 7);
    if (!semanas[semanaIndice]) semanas[semanaIndice] = criarElemento('tr');
    semanas[semanaIndice].append(criarCelulaDia(data, mes, hoje, entregas));
  }

  diasCalendario.replaceChildren(...semanas);
}

function criarCelulaDia(data, mesSelecionado, hoje, entregas) {
  const chave = chaveData(data);
  const pertenceAoMes = data.getMonth() === mesSelecionado.getMonth()
    && data.getFullYear() === mesSelecionado.getFullYear();
  const celula = criarElemento('td', {
    classes: ['painel-calendario__dia', ...(pertenceAoMes ? [] : ['painel-calendario__dia--adjacente'])],
    atributos: { 'aria-label': FORMATADOR_DATA.format(data) },
  });
  const numero = criarElemento('time', {
    classes: ['painel-calendario__numero', ...(chave === hoje ? ['painel-calendario__numero--hoje'] : [])],
    atributos: {
      datetime: chave,
      ...(chave === hoje ? { 'aria-current': 'date' } : {}),
    },
    texto: String(data.getDate()),
  });
  const eventos = criarElemento('div', { classes: ['painel-calendario__eventos'] });
  const entregasDoDia = entregas.filter((entrega) => entrega.data === chave);

  eventos.append(...entregasDoDia.map(criarEvento));
  celula.append(numero, eventos);
  return celula;
}

function criarEvento(entrega) {
  const evento = criarElemento('article', {
    classes: ['painel-calendario__evento', `painel-calendario__evento--${entrega.status}`],
    atributos: { 'data-pedido': entrega.pedidoId },
  });
  evento.append(
    criarElemento('time', { atributos: { datetime: entrega.horario }, texto: entrega.horario }),
    criarElemento('span', { texto: `${entrega.cliente} - ${entrega.resumo}` }),
  );
  return evento;
}

function chaveData(data) {
  const ano = data.getFullYear();
  const mes = String(data.getMonth() + 1).padStart(2, '0');
  const dia = String(data.getDate()).padStart(2, '0');
  return `${ano}-${mes}-${dia}`;
}

function capitalizar(texto) {
  return texto.charAt(0).toLocaleUpperCase('pt-BR') + texto.slice(1);
}

iniciarPainelCalendario();