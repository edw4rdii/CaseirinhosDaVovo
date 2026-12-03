import ErroHttp from "../utils/erro-http.js";
import { CATEGORIAS_FLUXO_CAIXA, TIPOS_LANCAMENTO } from "../constants/categorias-fluxo-caixa.js";
import { lerFiltros } from "../utils/query.js";
import { diaValido } from "../utils/datas.js";

const CAMPOS_PERMITIDOS = ["tipo", "categoria", "dataInicio", "dataFim"];
const CATEGORIAS_VALIDAS = new Set(Object.values(CATEGORIAS_FLUXO_CAIXA).flat());

export function validarFiltrosFluxoCaixa(query) {
  const filtros = lerFiltros(query, CAMPOS_PERMITIDOS);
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
  if (dataInicio && !diaValido(dataInicio)) {
    throw new ErroHttp(400, "dataInicio inválida (use AAAA-MM-DD)");
  }
  if (dataFim && !diaValido(dataFim)) {
    throw new ErroHttp(400, "dataFim inválida (use AAAA-MM-DD)");
  }
  if (dataInicio && dataFim && dataInicio > dataFim) {
    throw new ErroHttp(400, "dataInicio não pode ser posterior a dataFim");
  }

  return filtros;
}
