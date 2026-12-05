import type { ProductService } from '../app/product-service';
import type { Product, ProductInput } from '../domain/product';

export class FakeProductService implements ProductService {
  private products: readonly Product[];

  constructor(products: readonly Product[] = []) {
    this.products = products.map((product) => ({ ...product }));
  }

  async listProducts(): Promise<readonly Product[]> {
    return this.products.map((product) => ({ ...product }));
  }

  async upsertProduct(input: ProductInput): Promise<Product> {
    const stored: Product = { ...input };
    const exists = this.products.some(({ id }) => id === stored.id);
    this.products = exists
      ? this.products.map((existing) =>
          existing.id === stored.id ? stored : existing,
        )
      : [...this.products, stored];
    return { ...stored };
  }
}
