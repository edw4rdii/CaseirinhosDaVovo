import bcrypt from "bcryptjs";
import ErroHttp from "../utils/erro-http.js";
import { gerarToken } from "../utils/token.js";
import { PERFIL_CLIENTE } from "../constants/perfis.js";
import * as repositorio from "../repositories/usuario.repository.js";
import { paraUsuarioPublico } from "./usuario.service.js";

const CUSTO_HASH = 10;
const MSG_EMAIL_EXISTENTE = "E-mail já cadastrado";

// Usado quando o e-mail não existe, para o login demorar o mesmo tempo
// nos dois casos (e-mail inexistente ou senha errada).
const HASH_FALSO = bcrypt.hashSync("senha-falsa", CUSTO_HASH);

export async function cadastrar(dados) {
  const email = dados.email.trim().toLowerCase();

  if (await repositorio.emailExiste(email)) {
    throw new ErroHttp(400, MSG_EMAIL_EXISTENTE);
  }

  // Monta o usuário campo a campo: o perfil é sempre "cliente" e nunca vem do body.
  const telefone = String(dados.telefone ?? "").replace(/\D/g, "");
  const usuario = {
    nome: dados.nome.trim(),
    email,
    senhaHash: await bcrypt.hash(dados.senha, CUSTO_HASH),
    perfil: PERFIL_CLIENTE,
    telefone: telefone || null,
    criadoEm: new Date(),
  };

  try {
    return paraUsuarioPublico(await repositorio.inserir(usuario));
  } catch (erro) {
    // 11000 = violação do índice único de e-mail (dois cadastros ao mesmo tempo)
    if (erro.code === 11000) throw new ErroHttp(400, MSG_EMAIL_EXISTENTE);
    throw erro;
  }
}

export async function entrar({ email, senha }) {
  const usuario = await repositorio.buscarPorEmail(email.trim().toLowerCase());
  const senhaConfere = await bcrypt.compare(senha, usuario?.senhaHash ?? HASH_FALSO);

  if (!usuario || !senhaConfere) {
    throw new ErroHttp(401, "E-mail ou senha incorretos");
  }

  return { token: gerarToken(usuario), usuario: paraUsuarioPublico(usuario) };
}
