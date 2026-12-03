export const STATUS_PEDIDO = ["pendente", "aguardando_cliente", "em_producao", "concluido", "recusado"];

export const STATUS_FINAIS = ["concluido", "recusado"];

export const TRANSICOES_STATUS = {
  pendente: ["aguardando_cliente", "recusado"],
  aguardando_cliente: ["em_producao", "recusado"],
  em_producao: ["concluido"],
  concluido: [],
  recusado: [],
};
