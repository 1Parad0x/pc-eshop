import type { CartItem, OrderLine, Totals } from "./types/index.ts";

export function cents(euros: number) {
  if (
    !Number.isFinite(euros) ||
    euros < 0 ||
    !/^\d+(\.\d{1,2})?$/.test(String(euros))
  )
    throw Error("Expected a euro price with at most two decimals");
  const amount = Math.round(euros * 100);
  if (!Number.isSafeInteger(amount)) throw Error("Price out of range");
  return amount;
}

export function formatPrice(amount: number) {
  return `${(amount / 100).toFixed(2)} €`;
}

export function validQuantity(value: number) {
  return Number.isInteger(value) && value >= 1 && value <= 999;
}

export function orderLines(items: CartItem[]): OrderLine[] {
  return items.map(({ product, quantity }) => ({
    id: product.id,
    name: product.name,
    unitCents: cents(product.price),
    quantity,
  }));
}

export function calculate(items: OrderLine[]): Totals {
  let subtotalCents = 0;
  for (const { unitCents, quantity } of items) {
    if (
      !validQuantity(quantity) ||
      !Number.isSafeInteger(unitCents) ||
      unitCents < 0
    )
      throw Error("Invalid order line");
    subtotalCents += unitCents * quantity;
  }
  const shippingCents = items.length && subtotalCents <= 50000 ? 999 : 0;
  const taxCents = Math.round(subtotalCents / 5);
  const totalCents = subtotalCents + shippingCents + taxCents;
  if (!Number.isSafeInteger(totalCents)) throw Error("Total out of range");
  return { subtotalCents, shippingCents, taxCents, totalCents };
}
