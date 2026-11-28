export function aplicarMascara(entrada, limiteDigitos, separador) {
  const posicao = entrada.selectionStart ?? entrada.value.length;
  const digitosAtePosicao = entrada.value.slice(0, posicao).replace(/\D/g, '').length;
  const digitos = entrada.value.replace(/\D/g, '').slice(0, limiteDigitos);
  const posicoesSeparador = separador === '/' ? [2, 4] : [2];

  let valor = '';
  for (let indice = 0; indice < digitos.length; indice += 1) {
    if (posicoesSeparador.includes(indice)) valor += separador;
    valor += digitos[indice];
  }
  entrada.value = valor;

  const separadoresAntesCursor = posicoesSeparador.filter((indice) => (
    indice < digitos.length && indice <= digitosAtePosicao
  )).length;
  const novoCursor = Math.min(digitosAtePosicao, digitos.length) + separadoresAntesCursor;
  entrada.setSelectionRange(novoCursor, novoCursor);
}

export function mascararTelefone(valor) {
  const digitos = String(valor ?? '').replace(/\D/g, '').slice(0, 11);
  if (digitos.length <= 2) return digitos ? `(${digitos}` : '';
  const ddd = digitos.slice(0, 2);
  const resto = digitos.slice(2);
  const corte = digitos.length > 10 ? 5 : 4;
  if (resto.length <= corte) return `(${ddd}) ${resto}`;
  return `(${ddd}) ${resto.slice(0, corte)}-${resto.slice(corte)}`;
}
