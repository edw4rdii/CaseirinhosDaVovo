import * as pedidoRepositorio from "../repositories/pedido.repository.js";
import { ETAPAS_PRODUCAO } from "../constants/etapas-producao.js";
import { STATUS_FINAIS } from "../constants/status-pedido.js";
import { hojeBR, inicioDoDiaBR, fimDoDiaBR } from "../utils/datas.js";

const FILTRO_ATIVOS = { status: { $nin: STATUS_FINAIS } };

export async function kanban() {
  const pedidos = await pedidoRepositorio.listar(FILTRO_ATIVOS);
  const colunas = Object.fromEntries(ETAPAS_PRODUCAO.map((etapa) => [etapa, []]));
  pedidos.forEach((pedido) => colunas[pedido.etapaProducao]?.push(pedido));
  return colunas;
}

export async function painel() {
  const hoje = hojeBR();
  const [ativos, doDia] = await Promise.all([
    pedidoRepositorio.listar(FILTRO_ATIVOS),
    pedidoRepositorio.listar({
      status: { $ne: "cancelado" },
      dataEntrega: { $gte: inicioDoDiaBR(hoje), $lte: fimDoDiaBR(hoje) },
    }),
  ]);

  const porEtapa = Object.fromEntries(ETAPAS_PRODUCAO.map((etapa) => [etapa, 0]));
  ativos.forEach((pedido) => {
    if (pedido.etapaProducao in porEtapa) porEtapa[pedido.etapaProducao]++;
  });

  return { totalAtivos: ativos.length, porEtapa, entregasHoje: doDia.length };
}
