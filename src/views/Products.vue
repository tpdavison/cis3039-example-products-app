<script setup lang="ts">
import { computed, onMounted, ref, useTemplateRef } from 'vue';
import ProductForm from '@/components/ProductForm.vue';
import ProductList from '@/components/ProductList.vue';
import { useProducts } from '@/composables/use-products';
import type { Product, ProductInput } from '@/domain/product';

const {
  products,
  loading,
  error,
  loaded,
  fetchProducts,
  saving,
  saveError,
  validationIssues,
  saveProduct,
} = useProducts();

onMounted(() => {
  fetchProducts();
});

const productForm = useTemplateRef('productForm');
const savedMessage = ref<string | null>(null);
const existingIds = computed(() => products.value.map((p) => p.id));

// Edits need the current list, so the form waits for a successful load and
// stays disabled while a load or save is in progress.
const formDisabled = computed(
  () => saving.value || loading.value || !loaded.value,
);
const formDisabledMessage = computed(() =>
  !loaded.value && !loading.value
    ? 'You can add or update products once the list has loaded.'
    : null,
);

const clearFeedback = () => {
  savedMessage.value = null;
  saveError.value = null;
  validationIssues.value = [];
};

const editProduct = (product: Product) => {
  clearFeedback();
  productForm.value?.edit(product);
};

const save = async (input: ProductInput) => {
  savedMessage.value = null;
  if (await saveProduct(input)) {
    productForm.value?.reset();
    savedMessage.value = `“${input.name}” has been saved.`;
  }
};
</script>

<template>
  <div class="products-view">
    <h1>Products</h1>

    <div v-if="loading" class="loading" role="status">Loading products…</div>
    <div v-else-if="error" class="error" role="alert">
      <p>Error: {{ error }}</p>
      <button :disabled="saving" @click="fetchProducts(true)">Retry</button>
    </div>
    <div v-else-if="products.length === 0" class="empty">
      No products found.
    </div>
    <ProductList
      v-else
      :products="products"
      :disabled="saving"
      @edit="editProduct"
    />

    <ProductForm
      ref="productForm"
      :existing-ids="existingIds"
      :disabled="formDisabled"
      :disabled-message="formDisabledMessage"
      :saving="saving"
      :save-error="saveError"
      :saved-message="savedMessage"
      :validation-issues="validationIssues"
      @save="save"
      @clear="clearFeedback"
    />
  </div>
</template>

<style scoped>
.products-view {
  max-width: 960px;
  margin: 0 auto;
  padding: 2rem;
}
.loading,
.error,
.empty {
  text-align: center;
  padding: 2rem;
}
.error button {
  margin-top: 0.5rem;
}
</style>
