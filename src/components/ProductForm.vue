<script setup lang="ts">
import { computed, reactive, useTemplateRef } from 'vue';
import type {
  Product,
  ProductInput,
  ProductValidationIssue,
} from '@/domain/product';

const props = defineProps<{
  existingIds: readonly string[];
  // Disables every input and button, e.g. while loading or saving.
  disabled: boolean;
  // Explains why the form is disabled, when the reason isn't obvious.
  disabledMessage?: string | null;
  saving: boolean;
  saveError: string | null;
  savedMessage: string | null;
  validationIssues: readonly ProductValidationIssue[];
}>();

const emit = defineEmits<{
  save: [input: ProductInput];
  clear: [];
}>();

// The form works in pounds as typed; the service stores whole pence.
const form = reactive({ id: '', name: '', price: '', description: '' });
const section = useTemplateRef<HTMLElement>('section');

const isEditing = computed(() => props.existingIds.includes(form.id.trim()));

const fieldMessages: Record<keyof ProductInput, string> = {
  id: 'Enter a product ID.',
  name: 'Enter a name.',
  pricePence: 'Enter a price in pounds and pence, such as 4.99.',
  description: 'Enter a description.',
};

const fieldError = (field: keyof ProductInput) =>
  props.validationIssues.some((issue) => issue.field === field)
    ? fieldMessages[field]
    : null;

const toPence = (price: string): number => {
  const trimmed = price.trim().replace(/^£/, '');
  if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) return Number.NaN;
  return Math.round(Number(trimmed) * 100);
};

const reset = () => {
  form.id = '';
  form.name = '';
  form.price = '';
  form.description = '';
};

const edit = (product: Product) => {
  form.id = product.id;
  form.name = product.name;
  form.price =
    product.pricePence === undefined
      ? ''
      : (product.pricePence / 100).toFixed(2);
  form.description = product.description ?? '';
  section.value?.scrollIntoView({ behavior: 'smooth' });
};

const clear = () => {
  reset();
  emit('clear');
};

const submit = () => {
  emit('save', {
    id: form.id.trim(),
    name: form.name.trim(),
    pricePence: toPence(form.price),
    description: form.description.trim(),
  });
};

defineExpose({ edit, reset });
</script>

<template>
  <section ref="section" class="form-section" aria-labelledby="form-title">
    <h2 id="form-title">
      {{ isEditing ? 'Update product' : 'Add a product' }}
    </h2>
    <p class="hint">
      Choose Edit on a product above to change it, or fill in the form to add a
      new one. Saving with an existing product ID replaces that product.
    </p>

    <p v-if="savedMessage" class="success" role="status">
      {{ savedMessage }}
    </p>
    <p v-if="saveError" class="error-message" role="alert">
      {{ saveError }}
    </p>

    <p v-if="disabled && disabledMessage" class="hint" role="status">
      {{ disabledMessage }}
    </p>

    <form novalidate @submit.prevent="submit">
      <fieldset class="form" :disabled="disabled">
        <div class="field">
          <label for="product-id">Product ID</label>
          <input
            id="product-id"
            v-model="form.id"
            autocomplete="off"
            :aria-invalid="fieldError('id') !== null"
            aria-describedby="product-id-error"
          />
          <span id="product-id-error" class="field-error">
            {{ fieldError('id') }}
          </span>
        </div>

        <div class="field">
          <label for="product-name">Name</label>
          <input
            id="product-name"
            v-model="form.name"
            autocomplete="off"
            :aria-invalid="fieldError('name') !== null"
            aria-describedby="product-name-error"
          />
          <span id="product-name-error" class="field-error">
            {{ fieldError('name') }}
          </span>
        </div>

        <div class="field">
          <label for="product-price">Price (£)</label>
          <input
            id="product-price"
            v-model="form.price"
            inputmode="decimal"
            placeholder="0.00"
            autocomplete="off"
            :aria-invalid="fieldError('pricePence') !== null"
            aria-describedby="product-price-error"
          />
          <span id="product-price-error" class="field-error">
            {{ fieldError('pricePence') }}
          </span>
        </div>

        <div class="field">
          <label for="product-description">Description</label>
          <textarea
            id="product-description"
            v-model="form.description"
            rows="3"
            :aria-invalid="fieldError('description') !== null"
            aria-describedby="product-description-error"
          ></textarea>
          <span id="product-description-error" class="field-error">
            {{ fieldError('description') }}
          </span>
        </div>

        <div class="actions">
          <button type="submit" :disabled="saving">
            {{ saving ? 'Saving…' : 'Save product' }}
          </button>
          <button type="button" class="secondary" @click="clear">Clear</button>
        </div>
      </fieldset>
    </form>
  </section>
</template>

<style scoped>
.form-section {
  margin-top: 2.5rem;
  border-top: 1px solid #e5e7eb;
  padding-top: 1.5rem;
}
.hint {
  color: #6b7280;
}
.form {
  display: grid;
  gap: 1rem;
  max-width: 480px;
  margin: 0;
  padding: 0;
  border: none;
  min-width: 0;
}
.field input:disabled,
.field textarea:disabled {
  background: #f3f4f6;
  color: #6b7280;
}
.field {
  display: grid;
  gap: 0.25rem;
}
.field label {
  font-weight: 600;
  color: #1f2937;
}
.field input,
.field textarea {
  padding: 0.5rem;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  font: inherit;
}
.field [aria-invalid='true'] {
  border-color: #b91c1c;
}
.field-error,
.error-message {
  color: #b91c1c;
}
.field-error:empty {
  display: none;
}
.success {
  color: #065f46;
}
.actions {
  display: flex;
  gap: 0.5rem;
}
.actions button {
  padding: 0.5rem 1rem;
  border-radius: 6px;
  border: 1px solid #065f46;
  background: #065f46;
  color: white;
  font: inherit;
  cursor: pointer;
}
.actions button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}
.actions .secondary {
  background: white;
  color: #065f46;
}
</style>
