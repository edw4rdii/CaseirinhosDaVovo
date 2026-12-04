import multer from "multer";
import ErroHttp from "../utils/erro-http.js";
import { CONFIG_UPLOAD } from "../config/upload.js";

// memoryStorage: o arquivo fica em req.file.buffer (memória), não numa pasta.
// Na Vercel não dá para gravar em disco, então quem guarda o arquivo é o MongoDB.
const receber = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: CONFIG_UPLOAD.tamanhoMaximoBytes, files: 1 },
}).single(CONFIG_UPLOAD.campo);

const megas = CONFIG_UPLOAD.tamanhoMaximoBytes / 1024 / 1024;

// Recebe UM arquivo no campo "arquivo" e transforma os erros do multer no formato padrão da API.
export function receberArquivo(req, res, next) {
  receber(req, res, (erro) => {
    if (!erro) return next();
    if (erro.code === "LIMIT_FILE_SIZE") return next(new ErroHttp(413, `Arquivo maior que ${megas} MB`));
    if (erro instanceof multer.MulterError) {
      return next(new ErroHttp(400, `Envie um único arquivo no campo "${CONFIG_UPLOAD.campo}"`));
    }
    next(erro);
  });
}
