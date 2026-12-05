import { validateProductInput } from '../domain/product';
import type {
  Product,
  ProductInput,
  ProductValidationIssue,
} from '../domain/product';
import type { ProductDeps } from './product-service';

export type UpsertProductCommand = ProductInput;

export type UpsertProductResult =
  | { readonly success: true; readonly data: Product }
  | {
      readonly success: false;
      readonly reason: 'validation';
      readonly issues: readonly ProductValidationIssue[];
    };

export async function upsertProduct(
  deps: ProductDeps,
  command: UpsertProductCommand,
): Promise<UpsertProductResult> {
  const issues = validateProductInput(command);
  if (issues.length > 0) {
    return { success: false, reason: 'validation', issues };
  }

  const data = await deps.productService.upsertProduct(command);
  return { success: true, data };
}
