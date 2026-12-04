import 'dotenv/config';
import express from "express";
import cors from "cors";
import rotas from "./routes/index.js";
import naoEncontrado from "./middlewares/nao-encontrado.middleware.js";
import tratarErros from "./middlewares/erros.middleware.js";

// Front publicado na Vercel: sempre liberado. CORS_ORIGINS (opcional) acrescenta outros domínios,
// separados por vírgula (ex.: um domínio próprio no futuro).
const FRONT_PRODUCAO = 'https://caseirosdavovo.vercel.app';
const corsOrigens = [FRONT_PRODUCAO, ...(process.env.CORS_ORIGINS || '').split(',')]
  .map((origem) => origem.trim().replace(/\/+$/, ''))
  .filter(Boolean);

// Em desenvolvimento o front pode subir em qualquer porta (Live Server usa 5500, 5501...),
// então qualquer http://localhost:PORTA ou http://127.0.0.1:PORTA é aceito.
const ORIGEM_LOCAL = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;

const corsOptions = {
  origin(origem, callback) {
    callback(null, !origem || ORIGEM_LOCAL.test(origem) || corsOrigens.includes(origem));
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  optionsSuccessStatus: 200
};

const app = express();

// Na Vercel a requisição passa por um proxy: isso faz req.protocol ser "https"
// (usado para montar a URL das imagens em POST /api/uploads).
app.set("trust proxy", true);

app.use(cors(corsOptions));
// A API recebe JSON. A única exceção é POST /api/uploads (multipart), tratado pelo upload.middleware.
app.use(express.json());
app.use('/api', rotas);

// Sempre por último: 404 para rota inexistente e depois o tratamento de erros.
app.use(naoEncontrado);
app.use(tratarErros);

// A Vercel importa este app (ver vercel.json) e chama ele por requisição.
export default app;
