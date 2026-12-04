import { requisitar } from './api.js';

// POST /api/uploads (multipart, campo "arquivo") → devolve a URL da imagem salva.
// Rota global: serve para a foto da encomenda e, no futuro, para a imagem do produto.
export async function enviarImagem(arquivo) {
  const corpo = new FormData();
  corpo.append('arquivo', arquivo);
  const { url } = await requisitar('/uploads', { metodo: 'POST', corpo });
  return url;
}
