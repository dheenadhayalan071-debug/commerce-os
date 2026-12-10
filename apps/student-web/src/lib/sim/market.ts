/**
 * Supply and demand, as arithmetic rather than as a curve someone drew.
 *
 * Qd = a − b·P, Qs = c + d·(P − tax). The student sets a price and the market tells
 * them what happens: a surplus nobody wants, a shortage they cannot fill, or a clear.
 */

export interface MarketParams {
  a: number; // demand intercept
  b: number; // demand slope
  c: number; // supply intercept
  d: number; // supply slope
  tax?: number; // per-unit tax, borne by sellers
}

export const DEFAULT_MARKET: MarketParams = { a: 200, b: 2, c: 20, d: 2, tax: 0 };

export function quantityDemanded(price: number, p: MarketParams) {
  return Math.max(0, p.a - p.b * price);
}

export function quantitySupplied(price: number, p: MarketParams) {
  return Math.max(0, p.c + p.d * (price - (p.tax ?? 0)));
}

export function equilibrium(p: MarketParams) {
  const tax = p.tax ?? 0;
  const price = (p.a - p.c + p.d * tax) / (p.b + p.d);
  return { price: Math.round(price * 100) / 100, qty: Math.round(quantityDemanded(price, p) * 100) / 100 };
}

export function atPrice(price: number, p: MarketParams) {
  const demanded = quantityDemanded(price, p);
  const supplied = quantitySupplied(price, p);
  const gap = Math.round((supplied - demanded) * 100) / 100;
  return {
    demanded,
    supplied,
    gap,
    state: Math.abs(gap) < 0.5 ? ("clear" as const) : gap > 0 ? ("surplus" as const) : ("shortage" as const),
  };
}

/** What the tax actually did: the student compares before and after. */
export function taxImpact(base: MarketParams, tax: number) {
  const before = equilibrium(base);
  const after = equilibrium({ ...base, tax });
  return {
    before,
    after,
    priceRise: Math.round((after.price - before.price) * 100) / 100,
    qtyFall: Math.round((before.qty - after.qty) * 100) / 100,
  };
}
