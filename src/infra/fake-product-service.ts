import type { ProductService } from '../app/product-service';
import type { Product } from '../domain/product';

export class FakeProductService implements ProductService {
  private readonly products: readonly Product[];

  constructor(products: readonly Product[] = []) {
    this.products = products.map((product) => ({ ...product }));
  }

  async listProducts(): Promise<readonly Product[]> {
    return this.products.map((product) => ({ ...product }));
  }
}
