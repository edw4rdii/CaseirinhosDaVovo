import ErroHttp from "../utils/erro-http.js";
import { lerFiltros, lerBooleano } from "../utils/query.js";

export function validarFiltrosCategoria(req, res, next) {
  const { ativa } = lerFiltros(req.query, ["ativa"]);
  lerBooleano("ativa", ativa);
  next();
}

export function validarCategoria(req, res, next) {
  const { nome, ordem, ativa } = req.body;
  const erros = [];

  if (typeof nome !== "string" || !nome.trim()) {
    erros.push("nome é obrigatório");
  }

  if (ordem !== undefined && (!Number.isInteger(ordem) || ordem < 0)) {
    erros.push("ordem deve ser um inteiro maior ou igual a zero");
  }

  if (ativa !== undefined && typeof ativa !== "boolean") {
    erros.push("ativa deve ser true ou false");
  }

  if (erros.length) {
    return next(new ErroHttp(400, erros.join("; ")));
  }
  next();
}
