<script setup lang="ts">
import { ref } from "vue";
import type { Product } from "@/types";

defineProps<{ product: Product }>();
const failed = ref("");
</script>

<template>
  <img
    v-if="product.image && failed !== product.image"
    :src="product.image"
    :alt="product.name"
    referrerpolicy="no-referrer"
    @error="failed = product.image"
  />
  <span v-else role="img" class="missing-image" :aria-label="product.name"
    >Bez obrázka</span
  >
</template>

<style scoped>
.missing-image {
  display: grid;
  place-content: center;
  height: 100%;
  color: #aaa;
  text-align: center;
  font-size: 0.85rem;
}
</style>
