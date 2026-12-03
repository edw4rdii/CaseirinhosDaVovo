import ErroHttp from "./erro-http.js";

export function lerFiltros(query, camposPermitidos) {
  const filtros = {};
  for (const [campo, valor] of Object.entries(query ?? {})) {
    if (!camposPermitidos.includes(campo)) {
      throw new ErroHttp(400, `Filtro "${campo}" não permitido`);
    }
    if (typeof valor !== "string") {
      throw new ErroHttp(400, `Filtro "${campo}" deve ser texto simples`);
    }
    filtros[campo] = valor.trim();
  }
  return filtros;
}

// Para filtros "true"/"false" vindos da URL.
export function lerBooleano(campo, valor) {
  if (valor === undefined || valor === "") return undefined;
  if (valor !== "true" && valor !== "false") {
    throw new ErroHttp(400, `${campo} deve ser true ou false`);
  }
  return valor === "true";
}
