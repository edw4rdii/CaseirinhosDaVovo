import ErroHttp from "../utils/erro-http.js";
import { PERFIL_ADMIN } from "../constants/perfis.js";

// Sempre depois do middleware de autenticação.
// Uso: router.get("/", autenticar, exigirPerfil("admin"), controller)
export function exigirPerfil(...perfisPermitidos) {
  return (req, res, next) => {
    if (!req.usuario) {
      return next(new ErroHttp(401, "Autenticação necessária"));
    }
    if (!perfisPermitidos.includes(req.usuario.perfil)) {
      return next(new ErroHttp(403, "Você não tem permissão para acessar este recurso"));
    }
    next();
  };
}

export const somenteAdmin = exigirPerfil(PERFIL_ADMIN);
