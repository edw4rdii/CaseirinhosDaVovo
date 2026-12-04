import { ObjectId } from "mongodb";
import conectarAoBanco from "../config/database.js";

async function colecao() {
  const cliente = await conectarAoBanco();
  return cliente.db(process.env.DB_NAME).collection("categorias");
}

export async function listar(filtro) {
  return (await colecao()).find(filtro).sort({ ordem: 1, nome: 1 }).toArray();
}

/** @param {string} id */
export async function buscarPorId(id) {
  return (await colecao()).findOne({ _id: new ObjectId(id) });
}

/** @param {string} slug */
export async function buscarPorSlug(slug) {
  return (await colecao()).findOne({ slug });
}

export async function inserir(categoria) {
  const resultado = await (await colecao()).insertOne(categoria);
  return { _id: resultado.insertedId, ...categoria };
}

/** @param {string} id */
export async function atualizar(id, dados) {
  return (await colecao()).findOneAndUpdate(
    { _id: new ObjectId(id) },
    { $set: dados },
    { returnDocument: "after" }
  );
}

/** @param {string} id */
export async function remover(id) {
  const resultado = await (await colecao()).deleteOne({ _id: new ObjectId(id) });
  return resultado.deletedCount > 0;
}
