import { ObjectId } from "mongodb";
import ErroHttp from "../utils/erro-http.js";
import { lerFiltros, lerBooleano } from "../utils/query.js";

const FORMATO_SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/; // ex.: "doces-tradicionais"

// GET /api/produtos?categoria=<slug>&disponivel=true
export function validarFiltrosProduto(req, res, next) {
  const { categoria, disponivel } = lerFiltros(req.query, ["categoria", "disponivel"]);
  if (categoria && !FORMATO_SLUG.test(categoria)) {
    return next(new ErroHttp(400, "categoria deve ser o slug da categoria (ex.: doces-tradicionais)"));
  }
  lerBooleano("disponivel", disponivel);
  next();
}

export function validarProduto(req, res, next) {
  const { nome, descricao, preco, categoriaId, imagemUrl, disponivel } = req.body;
  const erros = [];

  if (typeof nome !== "string" || !nome.trim()) {
    erros.push("nome é obrigatório");
  }

  if (descricao !== undefined && typeof descricao !== "string") {
    erros.push("descricao deve ser texto");
  }

  if (!Number.isInteger(preco) || preco <= 0) {
    erros.push("preco deve ser um inteiro positivo, em centavos (ex.: 2500 = R$ 25,00)");
  }

  if (!ObjectId.isValid(categoriaId)) {
    erros.push("categoriaId inválido");
  }

  if (imagemUrl !== undefined && typeof imagemUrl !== "string") {
    erros.push("imagemUrl deve ser texto");
  }

  if (disponivel !== undefined && typeof disponivel !== "boolean") {
    erros.push("disponivel deve ser true ou false");
  }

  if (erros.length) {
    return next(new ErroHttp(400, erros.join("; ")));
  }
  next();
}
