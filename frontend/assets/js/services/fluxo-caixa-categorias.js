// Mesmas categorias que o backend aceita (backend/src/constants/categorias-fluxo-caixa.js).
export const CATEGORIAS_POR_TIPO = Object.freeze({
  entrada: Object.freeze(['venda', 'outros']),
  saida: Object.freeze(['ingredientes', 'embalagens', 'transporte', 'equipamentos', 'outros']),
});

export const ROTULO_CATEGORIA = Object.freeze({
  venda: 'Venda',
  outros: 'Outros',
  ingredientes: 'Ingredientes',
  embalagens: 'Embalagens',
  transporte: 'Transporte',
  equipamentos: 'Equipamentos',
});
