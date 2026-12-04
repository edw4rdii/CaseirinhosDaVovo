// Regras do upload de imagens (POST /api/uploads).
export const CONFIG_UPLOAD = Object.freeze({
  campo: "arquivo",                      // nome do campo no FormData enviado pelo front
  tamanhoMaximoBytes: 4 * 1024 * 1024,   // 4 MB: a Vercel recusa requisições acima de ~4,5 MB
  tiposAceitos: ["image/jpeg", "image/png"],
});
