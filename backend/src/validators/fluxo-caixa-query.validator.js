import ErroHttp from "../utils/erro-http.js";
import { CATEGORIAS_FLUXO_CAIXA, TIPOS_LANCAMENTO } from "../constants/categorias-fluxo-caixa.js";

const CAMPOS_PERMITIDOS = new Set(["tipo", "categoria", "dataInicio", "dataFim"]);
const CATEGORIAS_VALIDAS = new Set(Object.values(CATEGORIAS_FLUXO_CAIXA).flat());
const FORMATO_DATA = /^\d{4}-\d{2}-\d{2}$/;

function dataISOValida(valor) {
  if (!FORMATO_DATA.test(valor)) return false;
  const data = new Date(`${valor}T00:00:00.000Z`);
  return Number.isFinite(data.getTime()) && data.toISOString().slice(0, 10) === valor;
}

export function validarFiltrosFluxoCaixa(query) {
  if (!query || typeof query !== "object" || Array.isArray(query)) {
    throw new ErroHttp(400, "Filtros de consulta inválidos");
  }

  for (const [campo, valor] of Object.entries(query)) {
    if (!CAMPOS_PERMITIDOS.has(campo)) {
      throw new ErroHttp(400, `Filtro "${campo}" não permitido`);
    }
    if (typeof valor !== "string") {
      throw new ErroHttp(400, `Filtro "${campo}" deve ser texto simples`);
    }
  }

  const filtros = Object.fromEntries(
    Object.entries(query).map(([campo, valor]) => [campo, valor.trim()]),
  );
  const { tipo, categoria, dataInicio, dataFim } = filtros;

  if (tipo && !TIPOS_LANCAMENTO.includes(tipo)) {
    throw new ErroHttp(400, `tipo deve ser: ${TIPOS_LANCAMENTO.join(", ")}`);
  }
  if (categoria && !CATEGORIAS_VALIDAS.has(categoria)) {
    throw new ErroHttp(400, "categoria inválida");
  }
  if (tipo && categoria && !CATEGORIAS_FLUXO_CAIXA[tipo].includes(categoria)) {
    throw new ErroHttp(400, `categoria não é válida para o tipo "${tipo}"`);
  }
  if (dataInicio && !dataISOValida(dataInicio)) {
    throw new ErroHttp(400, "dataInicio inválida (use AAAA-MM-DD)");
  }
  if (dataFim && !dataISOValida(dataFim)) {
    throw new ErroHttp(400, "dataFim inválida (use AAAA-MM-DD)");
  }
  if (dataInicio && dataFim && dataInicio > dataFim) {
    throw new ErroHttp(400, "dataInicio não pode ser posterior a dataFim");
  }

  return filtros;
}
