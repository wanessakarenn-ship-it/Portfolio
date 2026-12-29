// A cohort counts distinct people reaching each stage, not current CRM statuses.
const jfStages = ["visitors", "leads", "mql", "sql", "proposals", "sales"];
const jfCounts = {
  visitors: "Visitantes", adConversions: "Conversões de anúncios", analytics: "Conversões no Analytics",
  leads: "Leads no CRM", mql: "MQL", sql: "SQL", proposals: "Propostas", sales: "Novos clientes",
};
const jfAmounts = {
  spend: "Mídia", otherCosts: "Outros custos de aquisição", revenue: "Receita",
  variableCosts: "Custos variáveis e impostos", ltv: "LTV",
};

/** Missing inputs remain unknown. All intermediate money sums use integer cents. */
function jfReadMeasures(input, errors) {
  const values = {};
  for (const [key, label] of Object.entries(jfCounts)) {
    const n = input[key];
    if (n != null && (!Number.isSafeInteger(n) || n < 0)) {
      errors.push(`Informe um inteiro não negativo em “${label}”.`);
    } else if (n != null) values[key] = n;
  }
  for (const [key, label] of Object.entries(jfAmounts)) {
    const n = input[key];
    if (n == null) continue;
    const cents = Number.isFinite(n) ? Math.round(n * 100) : NaN;
    if (!Number.isSafeInteger(cents) || n < 0 || cents / 100 !== n) {
      errors.push(`Confira “${label}”. Use um valor não negativo com até duas casas decimais.`);
    } else values[key] = cents;
  }
  let previous;
  for (const key of jfStages) {
    if (values[key] == null) continue;
    if (previous && values[key] > values[previous]) {
      errors.push(`“${jfCounts[key]}” não pode superar “${jfCounts[previous]}” na mesma coorte.`);
    }
    previous = key;
  }
  return values;
}

/** @typedef {{from: string, to: string, value: number | null, drop: number | null}} StageRate */

/**
 * Evaluate one channel and period. Money is in reais, conversion and ROI in %, ratios in multiples.
 * @param {Partial<Record<keyof typeof jfCounts | keyof typeof jfAmounts, number | null>> &
 *   {channel?: string, period?: string}} input
 * @returns {{errors: string[], rates: StageRate[], bottleneck: StageRate | null,
 *   adGap: number | null, analyticsGap: number | null, cpl: number | null, cac: number | null,
 *   roi: number | null, roas: number | null, ltvCac: number | null, net: number | null}}
 */
export function evaluateChannel(input) {
  const errors = [];
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    errors.push("Confira os dados do canal.");
  }
  const v = jfReadMeasures(errors.length ? {} : input, errors);
  const acquisition = v.spend != null && v.otherCosts != null ? v.spend + v.otherCosts : null;
  const balance = v.revenue != null && v.variableCosts != null && acquisition != null
    ? v.revenue - v.variableCosts - acquisition : null;
  if ([acquisition, balance].some(n => n != null && !Number.isSafeInteger(n))) {
    errors.push("Os totais excedem o limite de cálculo em centavos.");
  }

  const rates = jfStages.slice(1).map((to, i) => {
    const from = jfStages[i];
    const known = !errors.length && v[from] != null && v[to] != null;
    return {
      from, to,
      value: known && v[from] > 0 ? 100 * v[to] / v[from] : null,
      drop: known ? v[from] - v[to] : null,
    };
  });
  const result = {
    errors, rates, bottleneck: null, adGap: null, analyticsGap: null,
    cpl: null, cac: null, roi: null, roas: null, ltvCac: null, net: null,
  };
  if (errors.length) return result;
  for (const rate of rates) {
    if (rate.drop > 0 && (!result.bottleneck || rate.value < result.bottleneck.value)) {
      result.bottleneck = rate;
    }
  }
  // Positive gaps mean that the platform counted more conversions than the CRM.
  if (v.leads != null) {
    if (v.adConversions != null) result.adGap = v.adConversions - v.leads;
    if (v.analytics != null) result.analyticsGap = v.analytics - v.leads;
  }
  if (v.spend != null && v.leads > 0) result.cpl = v.spend / v.leads / 100;
  if (v.revenue != null && v.spend > 0) result.roas = v.revenue / v.spend;
  if (acquisition != null && v.sales > 0) {
    result.cac = acquisition / v.sales / 100;
    if (v.ltv != null && acquisition > 0) result.ltvCac = v.ltv / (acquisition / v.sales);
  }
  if (balance != null) {
    result.net = balance / 100;
    if (acquisition > 0) result.roi = 100 * balance / acquisition;
  }
  return result;
}
