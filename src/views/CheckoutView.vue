<script setup lang="ts">
import { computed } from "vue";
import { useRoute, useRouter } from "vue-router";
import OrderTotals from "@/components/OrderTotals.vue";
import { useCartStore } from "@/stores/cart";
import { formatPrice, orderLines } from "@/pricing";
import "@/assets/styles/views/CheckoutView.css";

const cart = useCartStore();
const route = useRoute();
const router = useRouter();
const completed = computed(() =>
  cart.orders.find(
    (order) => order.version === 2 && order.id === route.query.order,
  ),
);
const lines = computed(() => orderLines(cart.items));

function submit() {
  const order = cart.checkout();
  if (order) router.replace({ name: "checkout", query: { order: order.id } });
}
</script>

<template>
  <div class="checkout-view">
    <div class="container">
      <h1 class="page-title">Pokladňa</h1>
      <div v-if="completed && completed.version === 2" class="order-success">
        <div class="success-icon">✓</div>
        <h2>Ukážková objednávka je uložená</h2>
        <p>{{ completed.id }}</p>
        <p v-for="line in completed.items" :key="line.id">
          {{ line.name }} · {{ line.quantity }} ×
          {{ formatPrice(line.unitCents) }}
        </p>
        <OrderTotals :totals="completed" />
        <p>
          Údaje sú iba v tomto prehliadači. Platba, odoslanie tovaru ani e-mailu
          neprebehli.
        </p>
        <router-link to="/products" class="return-btn"
          >Pokračovať v nákupe</router-link
        >
      </div>
      <div v-else-if="!cart.items.length" class="empty-checkout">
        <h2>Košík je prázdny</h2>
        <router-link to="/products" class="btn btn-primary"
          >Zobraziť produkty</router-link
        >
      </div>
      <form v-else class="checkout-form" @submit.prevent="submit">
        <section class="form-section">
          <h2 class="section-title">Ukážkový nákup</h2>
          <p>
            Objednávka sa uloží iba v tomto prehliadači. Nič neplatíte, tovar
            ani e-mail neodosielame.
          </p>
          <p>
            Doprava je zadarmo pri hodnote produktov nad 500 €. DPH je
            ilustračná.
          </p>
          <router-link to="/cart">Upraviť košík</router-link>
        </section>
        <aside class="order-summary">
          <div class="summary-card card">
            <h2 class="summary-title">Vaša objednávka</h2>
            <div class="order-items">
              <div v-for="line in lines" :key="line.id" class="order-item">
                <div class="order-item-details">
                  <h4>{{ line.name }}</h4>
                  <p>{{ line.quantity }} × {{ formatPrice(line.unitCents) }}</p>
                </div>
                <div class="order-item-price">
                  {{ formatPrice(line.unitCents * line.quantity) }}
                </div>
              </div>
            </div>
            <OrderTotals :totals="cart.totals" />
            <button type="submit" class="btn btn-primary btn-lg submit-btn">
              Uložiť objednávku
            </button>
          </div>
        </aside>
      </form>
    </div>
  </div>
</template>
