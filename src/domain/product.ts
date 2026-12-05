// A list projection: absent prices are displayed as a placeholder.
export type Product = {
  readonly id: string;
  readonly name: string;
  readonly pricePence?: number;
  readonly description?: string;
};

// The complete set of editable fields: the service requires all of them.
export type ProductInput = {
  readonly id: string;
  readonly name: string;
  readonly pricePence: number;
  readonly description: string;
};

export type ProductValidationIssue = {
  readonly field: keyof ProductInput;
  readonly message: string;
};

// Editing rules, so obvious invalid edits fail before a request.
export function validateProductInput(
  input: ProductInput,
): readonly ProductValidationIssue[] {
  const issues: ProductValidationIssue[] = [];
  if (input.id.trim() === '') {
    issues.push({
      field: 'id',
      message: 'Product id must be a non-empty string.',
    });
  }
  if (input.name.trim() === '') {
    issues.push({
      field: 'name',
      message: 'Product name must be a non-empty string.',
    });
  }
  if (!Number.isSafeInteger(input.pricePence) || input.pricePence < 0) {
    issues.push({
      field: 'pricePence',
      message: 'Product pricePence must be a non-negative safe integer.',
    });
  }
  if (input.description.trim() === '') {
    issues.push({
      field: 'description',
      message: 'Product description must be a non-empty string.',
    });
  }
  return issues;
}
