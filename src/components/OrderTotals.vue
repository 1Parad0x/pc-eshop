<script setup lang="ts">
import type { Totals } from "@/types";
import { formatPrice } from "@/pricing";

defineProps<{ totals: Totals }>();
</script>

<template>
  <div class="summary-totals">
    <div class="summary-row">
      <span>Produkty</span><span>{{ formatPrice(totals.subtotalCents) }}</span>
    </div>
    <div class="summary-row">
      <span>Doprava</span
      ><span>{{
        totals.shippingCents ? formatPrice(totals.shippingCents) : "Zadarmo"
      }}</span>
    </div>
    <div class="summary-row">
      <span>DPH (20 %)</span><span>{{ formatPrice(totals.taxCents) }}</span>
    </div>
    <div class="summary-row total-row">
      <span>Celkom</span
      ><span class="total-value">{{ formatPrice(totals.totalCents) }}</span>
    </div>
  </div>
</template>
