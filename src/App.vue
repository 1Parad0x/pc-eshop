<script setup lang="ts">
import NavigationBar from "@/components/NavigationBar.vue";
import { useCartStore } from "@/stores/cart";

const cart = useCartStore();
cart.load();
</script>

<template>
  <NavigationBar />
  <p v-if="cart.error" role="alert">{{ cart.error }}</p>
  <RouterView />
</template>

<style>
[role="alert"] {
  position: sticky;
  top: 5rem;
  z-index: 20;
  padding: 1rem;
  background: #651c2b;
  color: white;
  text-align: center;
}
</style>
