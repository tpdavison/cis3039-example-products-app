import { inject, ref } from 'vue';
import { listProducts } from '../app/list-products';
import { upsertProduct } from '../app/upsert-product';
import type { UpsertProductCommand } from '../app/upsert-product';
import type { Product, ProductValidationIssue } from '../domain/product';
import { PRODUCT_DEPS_KEY } from './products-key';

export function useProducts() {
  const deps = inject(PRODUCT_DEPS_KEY);
  if (!deps) throw new Error('Product dependencies were not provided');

  const products = ref<readonly Product[]>([]);
  const loading = ref(false);
  const error = ref<string | null>(null);
  // True once the list has loaded successfully at least once.
  const loaded = ref(false);

  const saving = ref(false);
  const saveError = ref<string | null>(null);
  const validationIssues = ref<readonly ProductValidationIssue[]>([]);

  const fetchProducts = async (_force = false): Promise<void> => {
    // Loading and saving never overlap, so a save can't be overwritten by a
    // list that was read before it completed.
    if (loading.value || saving.value) return;
    loading.value = true;
    error.value = null;
    try {
      const result = await listProducts(deps);
      products.value = result.data;
      loaded.value = true;
    } catch {
      console.error('Product list request failed.');
      error.value = 'Products could not be loaded. Please try again.';
    } finally {
      loading.value = false;
    }
  };

  // Resolves true when the product was stored; otherwise the reason is in
  // validationIssues or saveError. Saving waits for a successful list load and
  // never overlaps a load.
  const saveProduct = async (
    command: UpsertProductCommand,
  ): Promise<boolean> => {
    if (saving.value || loading.value || !loaded.value) return false;
    saving.value = true;
    saveError.value = null;
    validationIssues.value = [];
    try {
      const result = await upsertProduct(deps, command);
      if (!result.success) {
        validationIssues.value = result.issues;
        return false;
      }
      const stored = result.data;
      const exists = products.value.some(({ id }) => id === stored.id);
      products.value = exists
        ? products.value.map((product) =>
            product.id === stored.id ? stored : product,
          )
        : [...products.value, stored];
      return true;
    } catch {
      console.error('Product save request failed.');
      saveError.value = 'The product could not be saved. Please try again.';
      return false;
    } finally {
      saving.value = false;
    }
  };

  return {
    products,
    loading,
    error,
    loaded,
    fetchProducts,
    saving,
    saveError,
    validationIssues,
    saveProduct,
  };
}
