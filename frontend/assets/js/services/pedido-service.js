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

export async function criarPedidoCarrinho(dados) {
  if (!Array.isArray(dados.itens) || !dados.itens.length) {
    throw new ErroApi('O carrinho não possui itens para enviar.');
  }

  const produtos = await requisitar('/produtos?disponivel=true');
  if (!Array.isArray(produtos)) {
    throw new ErroApi('O catálogo do servidor retornou uma resposta inválida.');
  }

  const produtosDoPedido = new Map();
  const itens = dados.itens.map((item) => {
    const chaveNome = normalizarNomeProduto(item.nome);
    const correspondencias = produtos.filter((produto) => (
      produto.disponivel !== false && normalizarNomeProduto(produto.nome) === chaveNome
    ));

    if (correspondencias.length === 0) {
      throw new ErroApi(`O produto "${item.nome}" não está cadastrado como disponível no catálogo do servidor.`);
    }
    if (correspondencias.length > 1) {
      throw new ErroApi(`O produto "${item.nome}" corresponde a mais de um item no catálogo do servidor.`);
    }

    const produto = correspondencias[0];
    const produtoId = normalizarIdMongo(produto._id);
    if (!produtoId) {
      throw new ErroApi(`O produto "${item.nome}" não possui um identificador MongoDB válido.`);
    }
    if (!Number.isInteger(item.quantidade) || item.quantidade < 1) {
      throw new ErroApi(`A quantidade do produto "${item.nome}" é inválida.`);
    }

    produtosDoPedido.set(produtoId, item);
    return { produtoId, quantidade: item.quantidade };
  });

  const corpo = {
    cliente: {
      nome: dados.nome.trim(),
      telefone: dados.telefone.replace(/\D/g, ''),
    },
    itens,
    tipo: dados.tipo,
    dataEntrega: dados.dataEntrega,
    ...(dados.tipo === 'entrega' && {
      endereco: {
        rua: dados.endereco.rua,
        numero: dados.endereco.numero,
        bairro: dados.endereco.bairro,
        ...(dados.endereco.complemento && { complemento: dados.endereco.complemento }),
      },
    }),
  };

  const resposta = await requisitar('/pedidos', {
    metodo: 'POST',
    corpo: JSON.stringify(corpo),
    cabecalhos: { 'Content-Type': 'application/json' },
  });

  if (resposta?.numero === undefined || resposta?.numero === null) {
    throw new ErroApi('O servidor não confirmou o registro do pedido.');
  }
  if (!Array.isArray(resposta.itens) || resposta.itens.length !== itens.length) {
    throw new ErroApi(`O pedido nº ${resposta.numero} foi recebido, mas o servidor retornou um resumo incompleto.`);
  }
  if (!Number.isSafeInteger(resposta.total) || resposta.total <= 0) {
    throw new ErroApi(`O pedido nº ${resposta.numero} foi recebido, mas o servidor não retornou um total válido.`);
  }
  if (typeof resposta.status !== 'string' || !resposta.status.trim()
    || !resposta.cliente || typeof resposta.cliente.nome !== 'string' || typeof resposta.cliente.telefone !== 'string'
    || !['retirada', 'entrega'].includes(resposta.tipo)
    || !resposta.dataEntrega || !resposta.criadoEm
    || !Number.isFinite(new Date(resposta.dataEntrega).getTime())
    || !Number.isFinite(new Date(resposta.criadoEm).getTime())) {
    throw new ErroApi(`O pedido nº ${resposta.numero} foi recebido, mas os dados de confirmação estão incompletos.`);
  }

  const itensConfirmacao = resposta.itens.map((item) => {
    const produtoId = normalizarIdMongo(item.produtoId);
    const itemCarrinho = produtosDoPedido.get(produtoId);
    if (!itemCarrinho || !Number.isInteger(item.quantidade) || !Number.isSafeInteger(item.precoUnitario)
      || item.quantidade < 1 || item.precoUnitario <= 0
      || !Number.isSafeInteger(item.precoUnitario * item.quantidade) || typeof item.nome !== 'string') {
      throw new ErroApi(`O pedido nº ${resposta.numero} foi recebido, mas um item retornou dados inválidos.`);
    }

    return {
      id: produtoId,
      nome: item.nome,
      categoria: itemCarrinho.categoria,
      unidade: itemCarrinho.unidade,
      quantidade: item.quantidade,
      precoUnitarioCentavos: item.precoUnitario,
      subtotalCentavos: item.precoUnitario * item.quantidade,
    };
  });

  return {
    numero: resposta.numero,
    status: resposta.status,
    nome: resposta.cliente.nome,
    telefone: resposta.cliente.telefone,
    tipo: resposta.tipo,
    dataEntrega: resposta.dataEntrega,
    endereco: resposta.endereco,
    criadoEm: resposta.criadoEm,
    quantidadeItens: itensConfirmacao.reduce((total, item) => total + item.quantidade, 0),
    subtotalCentavos: resposta.total,
    itens: itensConfirmacao,
  };
}

function normalizarNomeProduto(nome) {
  return String(nome ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((parte) => parte && !['de', 'da', 'das', 'do', 'dos', 'com', 'e'].includes(parte))
    .join('-');
}

function normalizarIdMongo(valor) {
  const id = typeof valor === 'string'
    ? valor
    : typeof valor?.$oid === 'string'
      ? valor.$oid
      : typeof valor?.toHexString === 'function'
        ? valor.toHexString()
        : '';
  return /^[\da-f]{24}$/i.test(id) ? id : '';
}
