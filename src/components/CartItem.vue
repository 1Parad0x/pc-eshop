<template>
  <div class="cart-item">
    <router-link :to="`/products/${item.product.id}`" class="item-image">
      <ProductImage :product="item.product" />
    </router-link>
    <div class="item-details">
      <router-link :to="`/products/${item.product.id}`" class="item-title-link">
        <h3 class="item-title">{{ item.product.name }}</h3>
      </router-link>
      <p class="item-category">{{ categoryName }}</p>
      <p class="item-price">{{ formattedPrice }} / ks</p>
    </div>
    <div class="item-quantity">
      <button
        class="quantity-btn"
        aria-label="Znížiť počet" @click="decrementQuantity"
        :disabled="item.quantity <= 1"
      >
        -
      </button>
      <input
        type="number"
        class="quantity-input"
        :value="item.quantity"
        @change="handleQuantityChange"
        min="1" max="999" aria-label="Počet kusov"
      />
      <button class="quantity-btn" aria-label="Zvýšiť počet" :disabled="item.quantity >= 999" @click="incrementQuantity">+</button>
    </div>
    <div class="item-total">
      <p class="total-label">Spolu:</p>
      <p class="total-price">{{ formattedTotal }}</p>
    </div>
    <button class="remove-btn" @click="removeItem" :aria-label="`Odstrániť ${item.product.name} z košíka`" title="Odstrániť z košíka">
      🗑️
    </button>
  </div>
</template>

<script lang="ts">
import ProductImage from "@/components/ProductImage.vue";
import { defineComponent } from "vue";
import { cents, formatPrice } from "@/pricing";
import type { CartItem } from "@/types";
import { useCartStore } from "@/stores/cart";
import { useProductsStore } from "@/stores/products";
import "@/assets/styles/components/CartItem.css";

export default defineComponent({
  name: "CartItem",
  components: { ProductImage },
  props: {
    item: {
      type: Object as () => CartItem,
      required: true,
    },
  },
  computed: {
    cartStore() {
      return useCartStore();
    },
    productsStore() {
      return useProductsStore();
    },
    formattedPrice() {
      return formatPrice(cents(this.item.product.price));
    },
    formattedTotal() {
      return formatPrice(cents(this.item.product.price) * this.item.quantity);
    },
    categoryName() {
      const category = this.productsStore.categories.find(
        (cat) => cat.id === this.item.product.category,
      );
      return category ? category.name : this.item.product.category;
    },
  },
  methods: {
    incrementQuantity() {
      this.cartStore.updateQuantity(this.item.product.id, this.item.quantity + 1);
    },
    decrementQuantity() {
      this.cartStore.updateQuantity(this.item.product.id, this.item.quantity - 1);
    },
    handleQuantityChange(event: Event) {
      const target = event.target as HTMLInputElement;
      if (!this.cartStore.updateQuantity(this.item.product.id, target.valueAsNumber)) {
        target.value = this.item.quantity.toString();
      }
    },
    removeItem() {
      this.cartStore.removeFromCart(this.item.product.id);
    },
  },
});
</script>
