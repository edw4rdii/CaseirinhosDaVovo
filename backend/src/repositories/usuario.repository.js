import { ObjectId } from "mongodb";
import conectarAoBanco from "../config/database.js";

async function colecao() {
  const cliente = await conectarAoBanco();
  return cliente.db(process.env.DB_NAME).collection("usuarios");
}

/** @param {string} email */
export async function buscarPorEmail(email) {
  return (await colecao()).findOne({ email });
}

/** @param {string} id */
export async function buscarPorId(id) {
  return (await colecao()).findOne({ _id: new ObjectId(id) });
}

/** @param {string} email */
export async function emailExiste(email) {
  return (await (await colecao()).countDocuments({ email }, { limit: 1 })) > 0;
}

export async function inserir(usuario) {
  const resultado = await (await colecao()).insertOne(usuario);
  return { _id: resultado.insertedId, ...usuario };
}