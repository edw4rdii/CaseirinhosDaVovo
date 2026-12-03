import ErroHttp from "../utils/erro-http.js";
import * as repositorio from "../repositories/upload.repository.js";
import { CONFIG_UPLOAD } from "../config/upload.js";

// Descobre o tipo REAL pelos primeiros bytes do arquivo ("assinatura").
// Não dá para confiar no nome nem no tipo que o navegador informa:
// um arquivo "foto.png" pode ser qualquer coisa.
function detectarTipo(conteudo) {
  const comecaCom = (bytes) => bytes.every((byte, i) => conteudo[i] === byte);
  if (comecaCom([0xff, 0xd8, 0xff])) return "image/jpeg";
  if (comecaCom([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "image/png";
  return null;
}

// Rota global: serve para a foto da encomenda, a imagem do produto, etc.
// Quem usa guarda a URL devolvida (encomenda.fotoUrl, produto.imagemUrl).
export async function salvar(arquivo) {
  if (!arquivo) {
    throw new ErroHttp(400, `Envie a imagem no campo "${CONFIG_UPLOAD.campo}" (multipart/form-data)`);
  }

  const tipo = detectarTipo(arquivo.buffer);
  if (!CONFIG_UPLOAD.tiposAceitos.includes(tipo)) {
    throw new ErroHttp(400, "Formato não aceito: envie uma imagem JPG ou PNG");
  }

  return repositorio.inserir({ conteudo: arquivo.buffer, tipo, tamanho: arquivo.size });
}

export async function buscar(id) {
  const arquivo = await repositorio.buscarPorId(id);
  if (!arquivo) throw new ErroHttp(404, "Arquivo não encontrado");
  return { conteudo: Buffer.from(arquivo.dados.buffer), tipo: arquivo.tipo };
}
