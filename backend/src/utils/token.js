import jwt from "jsonwebtoken";

const VALIDADE = "1d";

function lerSegredo() {
  const segredo = process.env.SEGREDO_JWT;
  if (!segredo) throw new Error("SEGREDO_JWT não definida nas variáveis de ambiente.");
  return segredo;
}

// O token guarda só o id (sub) e o perfil. Nada de senha, hash ou e-mail.
export function gerarToken(usuario) {
  return jwt.sign({ perfil: usuario.perfil }, lerSegredo(), {
    subject: String(usuario._id),
    expiresIn: VALIDADE,
    algorithm: "HS256",
  });
}

// Lança erro se a assinatura for inválida ou se o token estiver expirado.
export function verificarToken(token) {
  return jwt.verify(token, lerSegredo(), { algorithms: ["HS256"] });
}
