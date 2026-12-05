import { requisitar, ErroApi } from './api.js';
import { enviarImagem } from './upload-service.js';

export const CHAVE_ULTIMO_PEDIDO = 'caseirinhos:ultimoPedido';

export const ROTULOS_STATUS = Object.freeze({
  pendente: 'Pendente de aprovação',
  aprovado: 'Aprovado',
  recusado: 'Recusado',
});

// Encomenda de bolo (tela encomenda.html), em dois passos:
//   1. se houver foto: POST /api/uploads → url da imagem
//   2. POST /api/pedidos (JSON) { cliente, tipo, dataEntrega, encomenda: { ..., fotoUrl } }
//      → 201 { numero, status: "pendente", ... }
// O número do pedido vem sempre do backend; a tela de sucesso só abre se ele vier na resposta.
export async function criarEncomenda(dados) {
  const fotoUrl = dados.foto ? await enviarImagem(dados.foto) : undefined;
  const opcional = (valor) => valor || undefined; // campo vazio não é enviado

  const corpo = {
    cliente: { nome: dados.nome, telefone: dados.whatsapp.replace(/\D/g, '') },
    tipo: dados.recebimento,                       // "retirada" | "entrega"
    ...(dados.recebimento === 'entrega' && {
      endereco: {
        rua: dados.rua,
        numero: dados.numeroEndereco,
        bairro: dados.bairro,
        complemento: opcional(dados.complemento),
      },
    }),
    dataEntrega: `${dados.data}T${dados.horario}`, // AAAA-MM-DDTHH:MM
    encomenda: {
      tamanho: `${dados.tamanho} kg`,
      sabor: dados.sabor,
      recheio: dados.recheio,
      tema: opcional(dados.tema),
      mensagem: opcional(dados.mensagem),
      descricao: opcional(dados.descricao),
      restricoes: opcional(dados.restricoes),
      fotoUrl,
    },
  };

  const resposta = await requisitar('/pedidos', {
    metodo: 'POST',
    corpo: JSON.stringify(corpo),
    cabecalhos: { 'Content-Type': 'application/json' },
  });
  if (resposta?.numero === undefined || resposta?.numero === null) {
    throw new ErroApi('O servidor não confirmou o registro do pedido.');
  }
  return { numero: resposta.numero, status: resposta.status };
}
