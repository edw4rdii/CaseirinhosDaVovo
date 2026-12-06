import ErroHttp from "../utils/erro-http.js";
import { verificarToken } from "../utils/token.js";

// Espera o cabeçalho "Authorization: Bearer <token>".
// Se estiver tudo certo, deixa o usuário em req.usuario para as próximas camadas.
export default function autenticar(req, res, next) {
  const [tipo, token] = (req.headers.authorization ?? "").split(" ");

  if (tipo !== "Bearer" || !token) {
    return next(new ErroHttp(401, "Autenticação necessária"));
  }

  try {
    const { sub, perfil } = verificarToken(token);
    req.usuario = { id: sub, perfil };
    next();
  } catch (erro) {
    // Assinatura inválida ou token expirado. Falha de configuração (sem segredo) vira 500.
    if (erro.name === "JsonWebTokenError" || erro.name === "TokenExpiredError" || erro.name === "NotBeforeError") {
      return next(new ErroHttp(401, "Token inválido ou expirado"));
    }
    next(erro);
  }
}
