// Prepara o banco do zero: cria as collections, os índices e os dados mínimos.
// Uso (na pasta backend, com o .env preenchido):  npm run db:popular
// Pode rodar mais de uma vez: o que já existe não é duplicado nem sobrescrito.
//
// Opções:
//   --sem-demo   não cria os usuários de demonstração (admin e cliente)
//
// Usuários de demonstração (para avaliação do sistema):
//   admin    admin@caseirinhos.demo    Demo@Admin2026
//   cliente  cliente@caseirinhos.demo  Demo@Cliente2026
// Troque as senhas ou apague essas contas depois da avaliação.
import "dotenv/config";
import bcrypt from "bcryptjs";
import conectarAoBanco from "../../src/config/database.js";
import { CATEGORIAS, PRODUTOS } from "./dados-iniciais.js";

const USUARIOS_DEMO = [
  { nome: "Administrador Demo", email: "admin@caseirinhos.demo", senha: "Demo@Admin2026", perfil: "admin" },
  { nome: "Cliente Demo", email: "cliente@caseirinhos.demo", senha: "Demo@Cliente2026", perfil: "cliente" },
];

const COLLECTIONS = ["usuarios", "categorias", "produtos", "pedidos", "lancamentos", "contadores", "arquivos"];

const INDICES = [
  ["usuarios", { email: 1 }, { unique: true }],
  ["categorias", { slug: 1 }, { unique: true }],
  ["produtos", { categoriaId: 1 }, {}],
  ["pedidos", { numero: 1 }, { unique: true }],
  ["pedidos", { status: 1 }, {}],
  ["pedidos", { dataEntrega: 1 }, {}],
  ["lancamentos", { data: -1 }, {}],
];

if (!process.env.DB_NAME) {
  console.error("Defina DB_NAME no .env (nome do banco no Atlas).");
  process.exit(1);
}

const cliente = await conectarAoBanco();
const banco = cliente.db(process.env.DB_NAME);

try {
  console.log(`Banco: ${process.env.DB_NAME}\n`);

  const existentes = (await banco.listCollections({}, { nameOnly: true }).toArray()).map((c) => c.name);
  for (const nome of COLLECTIONS) {
    if (existentes.includes(nome)) continue;
    await banco.createCollection(nome);
    console.log(`collection criada: ${nome}`);
  }

  for (const [nome, chaves, opcoes] of INDICES) {
    await banco.collection(nome).createIndex(chaves, opcoes);
  }
  console.log(`${INDICES.length} índices garantidos`);

  // Categorias: identificadas pelo slug. Se já existe, não mexe.
  for (const categoria of CATEGORIAS) {
    await banco.collection("categorias").updateOne(
      { slug: categoria.slug },
      { $setOnInsert: { ...categoria, ativa: true } },
      { upsert: true }
    );
  }
  console.log(`${CATEGORIAS.length} categorias garantidas`);

  // Produtos: identificados por nome + categoria. Troca o slug pelo _id da categoria.
  let novos = 0;
  for (const { categoria: slug, ...produto } of PRODUTOS) {
    const categoria = await banco.collection("categorias").findOne({ slug });
    const resultado = await banco.collection("produtos").updateOne(
      { nome: produto.nome, categoriaId: categoria._id },
      { $setOnInsert: { ...produto, descricao: "", categoriaId: categoria._id, disponivel: true, criadoEm: new Date() } },
      { upsert: true }
    );
    novos += resultado.upsertedCount;
  }
  console.log(`${PRODUTOS.length} produtos garantidos (${novos} novos)`);

  if (process.argv.includes("--sem-demo")) {
    console.log("usuários de demonstração: ignorados (--sem-demo)");
  } else {
    for (const { senha, ...usuario } of USUARIOS_DEMO) {
      await banco.collection("usuarios").updateOne(
        { email: usuario.email },
        { $setOnInsert: { ...usuario, senhaHash: await bcrypt.hash(senha, 10), telefone: null, criadoEm: new Date() } },
        { upsert: true }
      );
    }
    console.log("usuários de demonstração garantidos (veja as credenciais no README)");
  }

  console.log("\nBanco pronto.");
} finally {
  await cliente.close();
}
