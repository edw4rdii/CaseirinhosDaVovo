import { ObjectId, Binary } from "mongodb";
import conectarAoBanco from "../config/database.js";

// Imagens guardadas na collection "arquivos".
// Cada documento tem no máximo 4 MB (limite do upload), bem abaixo dos 16 MB por documento do MongoDB.
async function colecao() {
  const cliente = await conectarAoBanco();
  return cliente.db(process.env.DB_NAME).collection("arquivos");
}

export async function inserir({ conteudo, tipo, tamanho }) {
  const documento = { dados: new Binary(conteudo), tipo, tamanho, criadoEm: new Date() };
  const resultado = await (await colecao()).insertOne(documento);
  return { _id: resultado.insertedId, tipo, tamanho };
}

/** @param {string} id */
export async function buscarPorId(id) {
  return (await colecao()).findOne({ _id: new ObjectId(id) });
}
