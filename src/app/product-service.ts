import type { Product, ProductInput } from '../domain/product';

export type ProductDeps = {
  readonly productService: ProductService;
};

export interface ProductService {
  // No ordering promise. Operational failures reject, including invalid records.
  listProducts(): Promise<readonly Product[]>;

  // Creates the product, or replaces the one with the same ID, and resolves
  // with the stored record. Operational failures reject, including rejected input.
  upsertProduct(input: ProductInput): Promise<Product>;
}
