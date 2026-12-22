/**
 * Calcula a diferença entre duas datas e retorna uma string legível em anos e meses.
 * @param locale Idioma do texto (ex.: 'pt-BR').
 * @param firstDate Data inicial no formato ISO (YYYY-MM-DD).
 * @param secondDate Data final no formato ISO (YYYY-MM-DD). Padrão é a data atual.
 * @returns String como "3 anos e 8 meses" ou "3 years and 8 months".
 */
export default (locale: string, firstDate: string, secondDate: string = new Date().toISOString()) => {
  const start = new Date(firstDate);
  const end = new Date(secondDate);

  // Em UTC, como as datas ISO são lidas: no fuso local, o dia 1º cairia no mês anterior.
  const totalMonths = (end.getUTCFullYear() - start.getUTCFullYear()) * 12 + (end.getUTCMonth() - start.getUTCMonth());
  const parts = ([['year', Math.floor(totalMonths / 12)], ['month', totalMonths % 12]] as const)
    .filter(([, amount]) => amount > 0)
    .map(([unit, amount]) => new Intl.NumberFormat(locale, { style: 'unit', unit, unitDisplay: 'long' }).format(amount));

  return new Intl.ListFormat(locale, { type: 'conjunction' }).format(parts);
};
