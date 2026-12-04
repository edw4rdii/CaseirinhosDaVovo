import ErroHttp from "../utils/erro-http.js";
import * as repositorio from "../repositories/pedido.repository.js";
import * as produtoRepositorio from "../repositories/produto.repository.js";
import * as fluxoCaixaService from "./fluxo-caixa.service.js";
import { STATUS_FINAIS, TRANSICOES_STATUS } from "../constants/status-pedido.js";
import { ETAPAS_PRODUCAO } from "../constants/etapas-producao.js";
import { paraDataBR, inicioDoDiaBR, fimDoDiaBR } from "../utils/datas.js";

function montarFiltro({ status, dataInicio, dataFim }) {
  const filtro = {};
  if (status) filtro.status = status;
  if (dataInicio || dataFim) {
    filtro.dataEntrega = {};
    if (dataInicio) filtro.dataEntrega.$gte = inicioDoDiaBR(dataInicio);
    if (dataFim) filtro.dataEntrega.$lte = fimDoDiaBR(dataFim);
  }
  return filtro;
}

async function buscarExistente(id) {
  const pedido = await repositorio.buscarPorId(id);
  if (!pedido) throw new ErroHttp(404, "Pedido não encontrado");
  return pedido;
}

function garantirNaoFinalizado(pedido) {
  if (STATUS_FINAIS.includes(pedido.status)) {
    throw new ErroHttp(400, `Pedido ${pedido.status} não pode ser alterado`);
  }
}

// Itens do catálogo usam nome e preço do banco (nunca o preço enviado pelo cliente).
// Itens avulsos só passam pelo validator na rota do painel.
async function montarItens(itens) {
  const ids = itens.filter((item) => item.produtoId).map((item) => item.produtoId);
  const produtos = ids.length ? await produtoRepositorio.buscarPorIds(ids) : [];

  return itens.map((item) => {
    if (!item.produtoId) {
      return { produtoId: null, nome: item.nome.trim(), precoUnitario: item.precoUnitario, quantidade: item.quantidade };
    }
    const produto = produtos.find((p) => p._id.equals(item.produtoId));
    if (!produto) throw new ErroHttp(400, `Produto ${item.produtoId} não encontrado`);
    if (produto.disponivel === false) throw new ErroHttp(400, `Produto "${produto.nome}" está indisponível`);
    return { produtoId: produto._id, nome: produto.nome, precoUnitario: produto.preco, quantidade: item.quantidade };
  });
}

const calcularTotal = (itens) => itens.reduce((soma, item) => soma + item.precoUnitario * item.quantidade, 0);

function montarEncomenda(encomenda) {
  return {
    tamanho: encomenda.tamanho.trim(),
    sabor: encomenda.sabor.trim(),
    recheio: encomenda.recheio.trim(),
    tema: encomenda.tema?.trim() ?? "",
    mensagem: encomenda.mensagem?.trim() ?? "",
    descricao: encomenda.descricao?.trim() ?? "",
    restricoes: encomenda.restricoes?.trim() ?? "",
    fotoUrl: encomenda.fotoUrl?.trim() ?? "",
  };
}

function montarEndereco(tipo, endereco) {
  if (tipo !== "entrega") return null;
  return {
    rua: endereco.rua.trim(),
    numero: endereco.numero.trim(),
    bairro: endereco.bairro.trim(),
    complemento: endereco.complemento?.trim() ?? "",
  };
}

// Pedido do catálogo: total calculado pelos itens.
// Encomenda: total fica null ("a confirmar") até a dona enviar o orçamento.
// Depois do orçamento, o total é o valor do orçamento e não é recalculado.
async function montarDados(dados, existente = null) {
  const itens = dados.encomenda ? [] : await montarItens(dados.itens);
  let total = dados.encomenda ? null : calcularTotal(itens);
  if (existente?.orcamento) total = existente.total;

  return {
    cliente: { nome: dados.cliente.nome.trim(), telefone: dados.cliente.telefone.trim() },
    itens,
    encomenda: dados.encomenda ? montarEncomenda(dados.encomenda) : null,
    total,
    observacoes: dados.observacoes?.trim() ?? "",
    tipo: dados.tipo,
    dataEntrega: paraDataBR(dados.dataEntrega),
    endereco: montarEndereco(dados.tipo, dados.endereco),
  };
}

export async function listar(query) {
  return repositorio.listar(montarFiltro(query));
}

export async function buscarPorId(id) {
  return buscarExistente(id);
}

export async function criar(dados, origem) {
  const pedido = await montarDados(dados);
  const numero = await repositorio.proximoNumero();
  const agora = new Date();

  return repositorio.inserir({
    numero,
    ...pedido,
    status: "pendente",
    etapaProducao: null,
    orcamento: null,
    recusa: null,
    origem,
    criadoEm: agora,
    atualizadoEm: agora,
  });
}

export async function atualizar(id, dados) {
  const existente = await buscarExistente(id);
  garantirNaoFinalizado(existente);

  const pedido = await montarDados(dados, existente);
  return repositorio.atualizar(id, { ...pedido, atualizadoEm: new Date() });
}

function dadosDoNovoStatus(status, existente, { orcamento, recusa }) {
  const agora = new Date();
  const dados = { status, atualizadoEm: agora };

  if (status === "aguardando_cliente") {
    dados.orcamento = { valor: orcamento.valor, mensagem: orcamento.mensagem?.trim() ?? "", enviadoEm: agora };
    dados.total = orcamento.valor;
  }
  if (status === "recusado") {
    dados.recusa = {
      motivo: recusa.motivo.trim(),
      mensagem: recusa.mensagem?.trim() ?? "",
      novaDataProposta: recusa.novaDataProposta ? paraDataBR(recusa.novaDataProposta) : null,
      recusadoEm: agora,
    };
  }
  if (status === "em_producao" && !existente.etapaProducao) {
    dados.etapaProducao = ETAPAS_PRODUCAO[0];
  }
  if (status === "concluido") {
    dados.concluidoEm = agora;
  }
  return dados;
}

export async function alterarStatus(id, status, extras = {}) {
  const existente = await buscarExistente(id);

  const permitidos = TRANSICOES_STATUS[existente.status];
  if (!permitidos.includes(status)) {
    const opcoes = permitidos.length ? permitidos.join(", ") : "nenhum (status final)";
    throw new ErroHttp(400, `Não é possível mudar de "${existente.status}" para "${status}". Permitido: ${opcoes}`);
  }

  const atualizado = await repositorio.atualizarSeStatus(id, existente.status, dadosDoNovoStatus(status, existente, extras));
  if (!atualizado) {
    throw new ErroHttp(409, "O pedido foi alterado por outra pessoa. Recarregue e tente novamente.");
  }

  if (status === "concluido") {
    try {
      await fluxoCaixaService.registrarEntradaDePedido(atualizado);
    } catch (erro) {
      await repositorio.atualizarSeStatus(id, "concluido", {
        status: existente.status,
        concluidoEm: null,
        atualizadoEm: existente.atualizadoEm,
      });
      throw erro;
    }
  }
  return atualizado;
}

export async function alterarEtapa(id, etapa) {
  const existente = await buscarExistente(id);

  if (existente.status !== "em_producao") {
    throw new ErroHttp(400, "Só pedidos em produção podem mudar de etapa");
  }

  const atualizado = await repositorio.atualizarSeStatus(id, "em_producao", { etapaProducao: etapa, atualizadoEm: new Date() });
  if (!atualizado) {
    throw new ErroHttp(409, "O pedido foi alterado por outra pessoa. Recarregue e tente novamente.");
  }
  return atualizado;
}
