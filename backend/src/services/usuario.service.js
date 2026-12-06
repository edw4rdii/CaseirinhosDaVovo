import ErroHttp from "../utils/erro-http.js";
import * as repositorio from "../repositories/usuario.repository.js";

// Único formato de usuário que sai da API: nunca inclui senhaHash.
export function paraUsuarioPublico(usuario) {
  return {
    id: String(usuario._id),
    nome: usuario.nome,
    email: usuario.email,
    perfil: usuario.perfil,
    telefone: usuario.telefone ?? null,
  };
}

export async function buscarPorId(id) {
  const usuario = await repositorio.buscarPorId(id);
  if (!usuario) throw new ErroHttp(404, "Usuário não encontrado");
  return paraUsuarioPublico(usuario);
}
