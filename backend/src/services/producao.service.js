import * as pedidoRepositorio from "../repositories/pedido.repository.js";
import { ETAPAS_PRODUCAO } from "../constants/etapas-producao.js";
import { STATUS_PEDIDO } from "../constants/status-pedido.js";
import { hojeBR, diaBR, inicioDoDiaBR, fimDoDiaBR } from "../utils/datas.js";

export async function kanban() {
  const pedidos = await pedidoRepositorio.listar({ status: "em_producao" });
  const colunas = Object.fromEntries(ETAPAS_PRODUCAO.map((etapa) => [etapa, []]));
  pedidos.forEach((pedido) => colunas[pedido.etapaProducao]?.push(pedido));
  return colunas;
}

function paraContagem(chaves, grupos) {
  const contagem = Object.fromEntries(chaves.map((chave) => [chave, 0]));
  grupos.forEach(({ _id, total }) => {
    if (_id in contagem) contagem[_id] = total;
  });
  return contagem;
}

function contarEntregas(diaInicio, diaFim) {
  return pedidoRepositorio.contar({
    status: { $ne: "recusado" },
    dataEntrega: { $gte: inicioDoDiaBR(diaInicio), $lte: fimDoDiaBR(diaFim) },
  });
}

export async function painel() {
  const hoje = hojeBR();
  const amanha = diaBR(1);
  const daquiA6Dias = diaBR(6);

  const [porStatus, porEtapa, entregasHoje, entregasAmanha, entregas7Dias] = await Promise.all([
    pedidoRepositorio.contarAgrupado("status", {}),
    pedidoRepositorio.contarAgrupado("etapaProducao", { status: "em_producao" }),
    contarEntregas(hoje, hoje),
    contarEntregas(amanha, amanha),
    contarEntregas(hoje, daquiA6Dias),
  ]);

  return {
    porStatus: paraContagem(STATUS_PEDIDO, porStatus),
    porEtapa: paraContagem(ETAPAS_PRODUCAO, porEtapa),
    entregas: { hoje: entregasHoje, amanha: entregasAmanha, proximos7Dias: entregas7Dias },
  };
}
