import { defineStore } from "pinia";
import type { Product, CartItem, Order, LegacyOrder } from "../types/index.ts";
import { calculate, orderLines, validQuantity } from "../pricing.ts";
import { useProductsStore } from "./products.ts";

type HistoryEntry = Order | LegacyOrder;

function validOrder(order: HistoryEntry) {
  if (
    typeof order.id !== "string" ||
    !order.id ||
    typeof order.date !== "string" ||
    !Number.isFinite(Date.parse(order.date)) ||
    !Array.isArray(order.items) ||
    !order.items.length
  )
    return false;

  if (order.version === undefined) {
    if (!Number.isFinite(order.total) || order.total < 0) return false;
    return order.items.every(
      ({ product, quantity }) =>
        validQuantity(quantity) &&
        Number.isSafeInteger(product.id) &&
        typeof product.name === "string" &&
        Number.isFinite(product.price) &&
        product.price >= 0,
    );
  }
  if (
    order.version !== 2 ||
    order.currency !== "EUR" ||
    !order.items.every(
      (line) => Number.isSafeInteger(line.id) && typeof line.name === "string",
    )
  )
    return false;
  const expected = calculate(order.items);
  return (
    order.subtotalCents === expected.subtotalCents &&
    order.taxCents === expected.taxCents &&
    order.shippingCents === expected.shippingCents &&
    order.totalCents === expected.totalCents
  );
}

function restore(raw: string): { items: CartItem[]; orders: HistoryEntry[] } {
  const data = JSON.parse(raw);
  if (
    (data.version !== undefined && data.version !== 2) ||
    !Array.isArray(data.items) ||
    !Array.isArray(data.orders) ||
    !data.orders.every(validOrder)
  )
    throw Error("Invalid cart history");

  const catalog = useProductsStore();
  const items: CartItem[] = [];
  for (const line of data.items) {
    const id = data.version === 2 ? line.id : line.product.id;
    const product = catalog.getProductById(id);
    if (
      !product?.inStock ||
      !validQuantity(line.quantity) ||
      items.some((item) => item.product.id === id)
    )
      throw Error("Invalid cart item");
    items.push({ product, quantity: line.quantity });
  }
  return { items, orders: data.orders };
}

export const useCartStore = defineStore("cart", {
  state: () => ({
    items: [] as CartItem[],
    orders: [] as HistoryEntry[],
    error: "",
    saved: null as string | null,
    locked: false,
  }),

  getters: {
    itemsCount: (state) =>
      state.items.reduce((sum, item) => sum + item.quantity, 0),
    totals: (state) => calculate(orderLines(state.items)),
    isInCart: (state) => (id: number) =>
      state.items.some((item) => item.product.id === id),
  },

  actions: {
    load() {
      try {
        const raw = localStorage.getItem("cart");
        const cart = raw === null ? { items: [], orders: [] } : restore(raw);
        this.$patch({ ...cart, saved: raw, locked: false, error: "" });
      } catch {
        this.locked = true;
        this.error =
          "Košík sa nedá načítať. Uložené údaje zostali nezmenené. Skontrolujte úložisko a obnovte stránku.";
      }
    },

    // Write the entire change once, before replacing the visible state.
    persist(items: CartItem[], history?: HistoryEntry[]) {
      const orders = history ?? this.orders;
      if (this.locked) return false;
      try {
        if (localStorage.getItem("cart") !== this.saved) {
          this.error = "Košík sa zmenil v inom okne. Obnovte stránku.";
          return false;
        }
        const saved = JSON.stringify({
          version: 2,
          items: items.map(({ product, quantity }) => ({
            id: product.id,
            quantity,
          })),
          orders,
        });
        localStorage.setItem("cart", saved);
        this.$patch({ items, orders, saved, error: "" });
        return true;
      } catch {
        this.error =
          "Zmeny sa nepodarilo uložiť. Skontrolujte úložisko a skúste to znova.";
        return false;
      }
    },

    addToCart(product: Product, quantity = 1) {
      const current = useProductsStore().getProductById(product.id);
      if (!current?.inStock || !validQuantity(quantity)) return;
      const item = this.items.find((row) => row.product.id === current.id);
      if (item) {
        const next = item.quantity + quantity;
        if (!validQuantity(next)) {
          this.error = "V košíku môžete mať najviac 999 kusov jedného produktu.";
          return false;
        }
        return this.updateQuantity(current.id, next);
      }
      return this.persist([...this.items, { product: current, quantity }]);
    },

    updateQuantity(id: number, quantity: number) {
      if (!validQuantity(quantity) || !this.isInCart(id)) return false;
      return this.persist(
        this.items.map((item) =>
          item.product.id === id ? { ...item, quantity } : item,
        ),
      );
    },

    removeFromCart(id: number) {
      this.persist(this.items.filter((item) => item.product.id !== id));
    },

    clearCart() {
      this.persist([]);
    },

    checkout(): Order | undefined {
      if (!this.items.length) return;
      const order: Order = {
        version: 2,
        id: `ORD-${crypto.randomUUID()}`,
        date: new Date().toISOString(),
        currency: "EUR",
        items: orderLines(this.items),
        ...this.totals,
      };
      if (this.persist([], [...this.orders, order])) return order;
    },
  },
});
