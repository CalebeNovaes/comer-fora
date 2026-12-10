// Regras de negócio determinísticas. A IA sugere; este arquivo decide.

export type Rules = {
  cmv_percent: number;         // custo da mercadoria, % do preço cheio
  min_margin_percent: number;  // margem mínima, em pontos % do preço cheio
  salon_discount_cap: number;  // teto de desconto definido pelo dono
};

// Política anticanibalização: que fração do desconto o cliente recebe
// conforme os pedidos de delivery que fez NESTE restaurante nos últimos 30 dias.
// >>> Para mudar a política ao vivo, edite só esta lista. <<<
export const CANNIBALIZATION_TIERS = [
  { maxOrders: 0, share: 1.0 },          // sem delivery recente: demanda nova, desconto total
  { maxOrders: 2, share: 0.5 },          // delivery ocasional: metade do desconto
  { maxOrders: Infinity, share: 0.25 },  // delivery frequente: desconto mínimo
];

// Desconto máximo que preserva a margem mínima:
// (1 - d) - cmv >= margem_minima  =>  d <= 100 - cmv - margem_minima
export function marginCeiling(r: Rules): number {
  return Math.max(0, 100 - r.cmv_percent - r.min_margin_percent);
}

export type DiscountDecision = {
  requested: number;   // o que a IA (ou o parceiro) pediu
  approved: number;    // o que o código aprovou
  applied: boolean;    // true = a trava reduziu o valor
  reasons: string[];
};

export function approveDiscount(requested: number, r: Rules): DiscountDecision {
  const req = Number.isFinite(requested) ? Math.max(0, requested) : 0;
  const reasons: string[] = [];
  let approved = req;

  const byMargin = marginCeiling(r);
  if (approved > byMargin) {
    approved = byMargin;
    reasons.push(`Reduzido para ${byMargin}% para preservar a margem mínima`);
  }
  if (approved > r.salon_discount_cap) {
    approved = r.salon_discount_cap;
    reasons.push(`Reduzido para ${r.salon_discount_cap}% pelo teto definido pelo restaurante`);
  }

  approved = Math.round(approved * 10) / 10;
  return { requested: req, approved, applied: approved < req, reasons };
}

export function cannibalizationShare(orders30d: number): number {
  const tier = CANNIBALIZATION_TIERS.find((t) => orders30d <= t.maxOrders);
  return tier ? tier.share : 0;
}

// Cliente sem delivery recente no restaurante = demanda incremental (a métrica do case).
export function isIncremental(orders30d: number): boolean {
  return orders30d === 0;
}

// Desconto que ESTE cliente recebe, dado o desconto aprovado da campanha.
export function discountForCustomer(campaignDiscount: number, orders30d: number): number {
  return Math.round(campaignDiscount * cannibalizationShare(orders30d) * 10) / 10;
}

// Giftback pós-consumo, em centavos. Nunca passa do que a margem suporta.
// avgTicket está em reais: reais * pct = centavos (pct/100 * 100).
export function giftbackCents(rating: number, avgTicket: number, r: Rules): number {
  const pct = rating >= 4 ? 10 : rating <= 2 ? 15 : 0; // alta: fidelizar; baixa: recuperar
  return Math.round(avgTicket * Math.min(pct, marginCeiling(r)));
}
