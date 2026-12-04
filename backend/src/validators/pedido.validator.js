import { ObjectId } from "mongodb";
import ErroHttp from "../utils/erro-http.js";
import { STATUS_PEDIDO } from "../constants/status-pedido.js";
import { ETAPAS_PRODUCAO } from "../constants/etapas-producao.js";
import { TIPOS_PEDIDO } from "../constants/tipos-pedido.js";
import { dataValida, diaValido } from "../utils/datas.js";
import { lerFiltros } from "../utils/query.js";

const textoPreenchido = (valor) => typeof valor === "string" && valor.trim() !== "";
const textoOpcional = (valor) => valor === undefined || typeof valor === "string";
const valorEmCentavos = (valor) => Number.isInteger(valor) && valor > 0;

export function validarFiltrosPedido(req, res, next) {
  const { status, dataInicio, dataFim } = lerFiltros(req.query, ["status", "dataInicio", "dataFim"]);

  if (status && !STATUS_PEDIDO.includes(status)) {
    return next(new ErroHttp(400, `status deve ser: ${STATUS_PEDIDO.join(", ")}`));
  }
  if (dataInicio && !diaValido(dataInicio)) return next(new ErroHttp(400, "dataInicio inválida (use AAAA-MM-DD)"));
  if (dataFim && !diaValido(dataFim)) return next(new ErroHttp(400, "dataFim inválida (use AAAA-MM-DD)"));
  if (dataInicio && dataFim && dataInicio > dataFim) {
    return next(new ErroHttp(400, "dataInicio não pode ser posterior a dataFim"));
  }
  next();
}

function validarItem(item, posicao, aceitaAvulso) {
  const erros = [];
  if (!item || typeof item !== "object") return [`itens[${posicao}] inválido`];

  if (!Number.isInteger(item.quantidade) || item.quantidade < 1) {
    erros.push(`itens[${posicao}].quantidade deve ser um inteiro maior que zero`);
  }

  if (item.produtoId != null) {
    if (!ObjectId.isValid(item.produtoId)) erros.push(`itens[${posicao}].produtoId inválido`);
  } else if (!aceitaAvulso) {
    erros.push(`itens[${posicao}].produtoId é obrigatório (itens fora do catálogo só pelo painel)`);
  } else {
    if (!textoPreenchido(item.nome)) erros.push(`itens[${posicao}] precisa de produtoId ou nome`);
    if (!valorEmCentavos(item.precoUnitario)) {
      erros.push(`itens[${posicao}].precoUnitario deve ser um inteiro positivo, em centavos`);
    }
  }
  return erros;
}

// Bolo sob encomenda (tela encomenda.html): o valor só é definido depois, no orçamento.
function validarEncomenda(encomenda) {
  if (!encomenda || typeof encomenda !== "object") return ["encomenda inválida"];
  const erros = [];
  ["tamanho", "sabor", "recheio"].forEach((campo) => {
    if (!textoPreenchido(encomenda[campo])) erros.push(`encomenda.${campo} é obrigatório`);
  });
  ["tema", "mensagem", "descricao", "restricoes", "fotoUrl"].forEach((campo) => {
    if (!textoOpcional(encomenda[campo])) erros.push(`encomenda.${campo} deve ser texto`);
  });
  return erros;
}

// O pedido é OU uma lista de itens do catálogo OU uma encomenda — nunca os dois.
function validarConteudo({ itens, encomenda }, aceitaAvulso) {
  if (itens !== undefined && encomenda !== undefined) {
    return ["envie itens OU encomenda, não os dois"];
  }
  if (encomenda !== undefined) return validarEncomenda(encomenda);
  if (!Array.isArray(itens) || itens.length === 0) {
    return ["envie itens (pelo menos um) ou encomenda"];
  }
  return itens.flatMap((item, i) => validarItem(item, i, aceitaAvulso));
}

function validarCorpoPedido(body, aceitaAvulso) {
  const { cliente, observacoes, tipo, dataEntrega, endereco } = body;
  const erros = [];

  if (!cliente || typeof cliente !== "object") {
    erros.push("cliente é obrigatório (nome e telefone)");
  } else {
    if (!textoPreenchido(cliente.nome)) erros.push("cliente.nome é obrigatório");
    const digitos = String(cliente.telefone ?? "").replace(/\D/g, "");
    if (digitos.length !== 10 && digitos.length !== 11) erros.push("cliente.telefone inválido (DDD + número)");
  }

  erros.push(...validarConteudo(body, aceitaAvulso));

  if (!textoOpcional(observacoes)) erros.push("observacoes deve ser texto");

  if (!TIPOS_PEDIDO.includes(tipo)) {
    erros.push(`tipo deve ser: ${TIPOS_PEDIDO.join(", ")}`);
  }

  if (dataEntrega === undefined || !dataValida(dataEntrega)) {
    erros.push("dataEntrega inválida (use AAAA-MM-DD ou AAAA-MM-DDTHH:MM)");
  }

  if (tipo === "entrega") {
    if (!endereco || typeof endereco !== "object") {
      erros.push("endereco é obrigatório para entrega (rua, numero, bairro)");
    } else {
      ["rua", "numero", "bairro"].forEach((campo) => {
        if (!textoPreenchido(endereco[campo])) erros.push(`endereco.${campo} é obrigatório`);
      });
      if (!textoOpcional(endereco.complemento)) erros.push("endereco.complemento deve ser texto");
    }
  }

  return erros;
}

function responder(erros, next) {
  if (erros.length) return next(new ErroHttp(400, erros.join("; ")));
  next();
}

export function validarPedidoLoja(req, res, next) {
  responder(validarCorpoPedido(req.body, false), next);
}

export function validarPedidoPainel(req, res, next) {
  responder(validarCorpoPedido(req.body, true), next);
}

export function validarStatus(req, res, next) {
  const { status, orcamento, recusa } = req.body;
  const erros = [];

  if (!STATUS_PEDIDO.includes(status)) {
    return next(new ErroHttp(400, `status deve ser: ${STATUS_PEDIDO.join(", ")}`));
  }

  if (status === "aguardando_cliente") {
    if (!orcamento || typeof orcamento !== "object") {
      erros.push("orcamento é obrigatório para enviar ao cliente ({ valor, mensagem })");
    } else {
      if (!valorEmCentavos(orcamento.valor)) erros.push("orcamento.valor deve ser um inteiro positivo, em centavos");
      if (!textoOpcional(orcamento.mensagem)) erros.push("orcamento.mensagem deve ser texto");
    }
  }

  if (status === "recusado") {
    if (!recusa || typeof recusa !== "object") {
      erros.push("recusa é obrigatória ({ motivo, mensagem, novaDataProposta })");
    } else {
      if (!textoPreenchido(recusa.motivo)) erros.push("recusa.motivo é obrigatório");
      if (!textoOpcional(recusa.mensagem)) erros.push("recusa.mensagem deve ser texto");
      if (recusa.novaDataProposta !== undefined && !dataValida(recusa.novaDataProposta)) {
        erros.push("recusa.novaDataProposta inválida (use AAAA-MM-DD ou AAAA-MM-DDTHH:MM)");
      }
    }
  }

  responder(erros, next);
}

export function validarEtapa(req, res, next) {
  if (!ETAPAS_PRODUCAO.includes(req.body.etapa)) {
    return next(new ErroHttp(400, `etapa deve ser: ${ETAPAS_PRODUCAO.join(", ")}`));
  }
  next();
}
