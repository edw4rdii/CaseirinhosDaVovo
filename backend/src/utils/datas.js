export const FUSO_BR = "-03:00";

const SO_DATA = /^\d{4}-\d{2}-\d{2}$/;
const DATA_HORA_SEM_FUSO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?$/;

// Converte o que veio do front em Date, tratando como horário de Brasília
// quando a string não informa o fuso. Strings com "Z" ou "+hh:mm" são respeitadas.
export function paraDataBR(valor) {
  if (valor instanceof Date) return valor;
  if (typeof valor === "string") {
    if (SO_DATA.test(valor)) return new Date(`${valor}T00:00:00${FUSO_BR}`);
    if (DATA_HORA_SEM_FUSO.test(valor)) return new Date(`${valor}${FUSO_BR}`);
  }
  return new Date(valor);
}

// Para filtros por período (?dataInicio=2026-11-01&dataFim=2026-11-30)
export function inicioDoDiaBR(dia) {
  return new Date(`${dia}T00:00:00.000${FUSO_BR}`);
}

export function fimDoDiaBR(dia) {
  return new Date(`${dia}T23:59:59.999${FUSO_BR}`);
}

export function dataValida(valor) {
  return !isNaN(paraDataBR(valor).getTime());
}

// Dia atual em Brasília no formato AAAA-MM-DD (en-CA formata assim).
export function hojeBR() {
  return diaBR(0);
}

// Dia em Brasília daqui a N dias (N negativo = dias atrás), no formato AAAA-MM-DD.
export function diaBR(diasAPartirDeHoje) {
  const instante = Date.now() + diasAPartirDeHoje * 24 * 60 * 60 * 1000;
  return new Date(instante).toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
}
export function diaValido(valor) {
  if (typeof valor !== "string" || !SO_DATA.test(valor)) return false;
  const data = new Date(`${valor}T00:00:00.000Z`);
  return Number.isFinite(data.getTime()) && data.toISOString().slice(0, 10) === valor;
}
