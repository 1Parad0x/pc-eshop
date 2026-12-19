import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { createPinia, setActivePinia } from "pinia";
import { useCartStore } from "../src/stores/cart.ts";
import { useProductsStore } from "../src/stores/products.ts";
import { calculate, cents } from "../src/pricing.ts";

let raw, cart, product;
beforeEach(() => {
  raw = null;
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: () => raw,
      setItem: (_, value) => {
        raw = value;
      },
    },
  });
  setActivePinia(createPinia());
  product = useProductsStore().getProductById(3);
  cart = useCartStore();
  cart.load();
});

test("shipping is free only above €500 and tax rounds once on the subtotal", () => {
  for (const [price, shipping, tax, total] of [
    [100, 999, 2000, 12999],
    [500, 999, 10000, 60999],
    [500.01, 0, 10000, 60001],
    [0.02, 999, 0, 1001],
    [0.03, 999, 1, 1003],
  ]) {
    const unitCents = cents(price);
    assert.deepEqual(calculate([{ unitCents, quantity: 1 }]), {
      subtotalCents: unitCents,
      shippingCents: shipping,
      taxCents: tax,
      totalCents: total,
    });
  }
  assert.equal(calculate([]).totalCents, 0);
  assert.throws(() => cents(5.123));
  assert.equal(
    calculate([1, 2].map((unitCents) => ({ unitCents, quantity: 1 }))).taxCents,
    1,
  );
});

test("checkout stores an independent snapshot and cannot repeat", () => {
  assert.equal(cart.checkout(), undefined);
  cart.addToCart(product);
  assert.equal(cart.totals.totalCents, 12999);
  const order = cart.checkout();
  product.price = 42;
  assert.equal(order.items[0].unitCents, 10000);
  assert.equal(order.totalCents, 12999);
  assert.equal(cart.checkout(), undefined);
  cart.load();
  assert.deepEqual(cart.orders, [order]);
  assert.equal(cart.itemsCount, 0);
});

test("only catalog items with valid quantities contribute to totals", () => {
  cart.addToCart({ ...product, id: 1000 });
  cart.addToCart(useProductsStore().getProductById(5));
  cart.addToCart(product);
  cart.addToCart(useProductsStore().getProductById(4));
  cart.updateQuantity(3, 2);
  for (const invalid of [-1, 0, 1.5, 1000, NaN])
    cart.updateQuantity(3, invalid);
  cart.load();
  assert.equal(cart.itemsCount, 3);
  assert.equal(cart.totals.subtotalCents, 39900);
});

test("old orders stay in euros, while active prices come from the catalog", () => {
  const items = [{ product: { ...product, price: 4.99 }, quantity: 1 }];
  const legacy = {
    items,
    id: "ORD-1",
    date: new Date().toISOString(),
    total: 4.99,
  };
  raw = JSON.stringify({ items, orders: [legacy] });
  cart.load();
  cart.checkout();
  for (let i = 0; i < 2; i++) {
    cart.load();
    assert.deepEqual(cart.orders[0], legacy);
    assert.equal(cart.orders[1].totalCents, 12999);
  }
});

test("malformed history, stale IDs and invalid quantities block writes", () => {
  for (const value of [
    "",
    "{",
    "null",
    "[]",
    '{"items":[],"orders":[{}]}',
    ...[
      [-1, 1],
      [3, 0],
      [3, -1],
      [3, 0.1],
      [3, "2"],
    ].map(([id, quantity]) =>
      JSON.stringify({ version: 2, items: [{ id, quantity }], orders: [] }),
    ),
  ]) {
    raw = value;
    cart.load();
    cart.addToCart(product);
    assert.ok(cart.error);
    assert.equal(raw, value);
  }
});

test("failed storage operations and stale tabs never report success", () => {
  cart.addToCart(product);
  localStorage.setItem = () => {
    throw Error("quota");
  };
  assert.equal(cart.checkout(), undefined);
  assert.equal(cart.itemsCount, 1);
  assert.equal(cart.orders.length, 0);
  raw = null;
  assert.equal(cart.checkout(), undefined);
  assert.match(cart.error, /inom okne/);
  localStorage.getItem = () => {
    throw Error("blocked");
  };
  cart.load();
  assert.equal(cart.locked, true);
});

test("adding more than the remaining quantity reports the limit without changing the saved cart", () => {
  cart.addToCart(product, 998);
  const saved = raw;
  assert.equal(cart.addToCart(product, 2), false);
  assert.match(cart.error, /999/);
  assert.equal(raw, saved);
  assert.equal(cart.itemsCount, 998);
  assert.equal(cart.addToCart(product), true);
  assert.equal(cart.error, "");
});
