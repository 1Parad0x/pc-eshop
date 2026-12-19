<template>
  <div class="cart-view">
    <div class="container">
      <h1 class="page-title">Nákupný košík</h1>

      <div v-if="cartStore.items.length === 0" class="empty-cart">
        <div class="empty-cart-icon">🛒</div>
        <h2>Váš košík je prázdny</h2>
        <p>Pridajte produkty do košíka a zobrazte ich tu.</p>
        <router-link to="/products" class="btn btn-primary btn-lg">
          Pokračovať v nákupe
        </router-link>
      </div>

      <div v-else class="cart-content">
        <div class="cart-items">
          <CartItem
            v-for="item in cartStore.items"
            :key="item.product.id"
            :item="item"
          />
        </div>

        <div class="cart-summary">
          <div class="summary-card card">
            <h2 class="summary-title">Súhrn objednávky</h2>

            <OrderTotals :totals="cartStore.totals" />

            <div class="summary-actions">
              <router-link to="/checkout" class="buy-btn">
                Pokračovať k pokladni
              </router-link>
              <button class="btn-continue" @click="handleClearCart">
                Vyprázdniť košík
              </button>
            </div>

            <div class="summary-info">
              <p>Ukážkový obchod bez skutočnej platby.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import { defineComponent } from "vue";
import { useCartStore } from "@/stores/cart";
import OrderTotals from "@/components/OrderTotals.vue";
import CartItem from "@/components/CartItem.vue";
import "@/assets/styles/views/CartView.css";

export default defineComponent({
  name: "CartView",
  components: {
    CartItem,
    OrderTotals,
  },
  computed: {
    cartStore() {
      return useCartStore();
    },
  },
  methods: {
    handleClearCart() {
      this.cartStore.clearCart();
    },
  },
});
</script>
