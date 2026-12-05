<script setup lang="ts">
import type { Product } from '@/domain/product';

defineProps<{
  products: readonly Product[];
  disabled?: boolean;
}>();

const emit = defineEmits<{
  edit: [product: Product];
}>();

const formatPrice = (p?: number) =>
  p === undefined ? '—' : `£${(p / 100).toFixed(2)}`;
</script>

<template>
  <ul class="list">
    <li v-for="p in products" :key="p.id" class="card">
      <div class="row">
        <strong class="name">{{ p.name }}</strong>
        <span class="price">{{ formatPrice(p.pricePence) }}</span>
      </div>
      <p v-if="p.description" class="desc">{{ p.description }}</p>
      <button
        type="button"
        class="link"
        :aria-label="`Edit ${p.name}`"
        :disabled="disabled"
        @click="emit('edit', p)"
      >
        Edit
      </button>
    </li>
  </ul>
</template>

<style scoped>
.list {
  list-style: none;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 1rem;
}
.card {
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  padding: 1rem;
  background: white;
}
.row {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
}
.name {
  color: #1f2937;
}
.price {
  color: #065f46;
  font-weight: 600;
}
.desc {
  color: #6b7280;
  margin-top: 0.5rem;
}
.link {
  margin-top: 0.5rem;
  padding: 0;
  border: none;
  background: none;
  color: #1d4ed8;
  text-decoration: underline;
  cursor: pointer;
}
.link:disabled {
  color: #9ca3af;
  cursor: not-allowed;
}
</style>
