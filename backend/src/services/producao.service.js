import * as pedidoRepositorio from "../repositories/pedido.repository.js";
import { ETAPAS_PRODUCAO } from "../constants/etapas-producao.js";
import { STATUS_PEDIDO } from "../constants/status-pedido.js";
import { hojeBR, inicioDoDiaBR, fimDoDiaBR } from "../utils/datas.js";

export async function kanban() {
  const pedidos = await pedidoRepositorio.listar({ status: "em_producao" });
  const colunas = Object.fromEntries(ETAPAS_PRODUCAO.map((etapa) => [etapa, []]));
  pedidos.forEach((pedido) => colunas[pedido.etapaProducao]?.push(pedido));
  return colunas;
}

export async function painel() {
  const hoje = hojeBR();
  const [todos, doDia] = await Promise.all([
    pedidoRepositorio.listar({}),
    pedidoRepositorio.listar({
      status: { $ne: "recusado" },
      dataEntrega: { $gte: inicioDoDiaBR(hoje), $lte: fimDoDiaBR(hoje) },
    }),
  ]);

  const porStatus = Object.fromEntries(STATUS_PEDIDO.map((status) => [status, 0]));
  const porEtapa = Object.fromEntries(ETAPAS_PRODUCAO.map((etapa) => [etapa, 0]));

  todos.forEach((pedido) => {
    if (pedido.status in porStatus) porStatus[pedido.status]++;
    if (pedido.status === "em_producao" && pedido.etapaProducao in porEtapa) porEtapa[pedido.etapaProducao]++;
  });

  return { porStatus, porEtapa, entregasHoje: doDia.length };
}
