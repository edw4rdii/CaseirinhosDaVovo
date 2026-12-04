import { ObjectId } from "mongodb";
import conectarAoBanco from "../config/database.js";

async function colecao() {
  const cliente = await conectarAoBanco();
  return cliente.db(process.env.DB_NAME).collection("produtos");
}

export async function listar(filtro) {
  return (await colecao()).find(filtro).sort({ nome: 1 }).toArray();
}

/** @param {string} id */
export async function buscarPorId(id) {
  return (await colecao()).findOne({ _id: new ObjectId(id) });
}

/** @param {string[]} ids */
export async function buscarPorIds(ids) {
  return (await colecao()).find({ _id: { $in: ids.map((id) => new ObjectId(id)) } }).toArray();
}

export async function inserir(produto) {
  const resultado = await (await colecao()).insertOne(produto);
  return { _id: resultado.insertedId, ...produto };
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

/** @param {string} categoriaId */
export async function contarPorCategoria(categoriaId) {
  return (await colecao()).countDocuments({ categoriaId: new ObjectId(categoriaId) });
}
