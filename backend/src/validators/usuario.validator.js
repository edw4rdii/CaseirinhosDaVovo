import { ObjectId } from "mongodb";
import ErroHttp from "../utils/erro-http.js";

// Roda depois do middleware de autenticação: garante que o id guardado no token é válido.
export function validarUsuarioAutenticado(req, res, next) {
  if (!ObjectId.isValid(req.usuario?.id)) {
    return next(new ErroHttp(401, "Token inválido"));
  }
  next();
}
