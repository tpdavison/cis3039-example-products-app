import type { ProductDeps } from '../app/product-service';
import { FakeProductService } from '../infra/fake-product-service';
import { HttpProductService } from '../infra/http-product-service';

export function createProductDeps(): ProductDeps {
  if (import.meta.env.VITE_USE_FAKE_SERVICE === 'true') {
    return {
      productService: new FakeProductService([
        {
          id: 'notebook',
          name: 'A5 Notebook',
          pricePence: 499,
          description: 'An A5 notebook with lined pages.',
        },
        {
          id: 'pen-set',
          name: 'Gel Pen Set',
          pricePence: 650,
        },
        {
          id: 'desk-organiser',
          name: 'Desk Organiser',
          description: 'A wooden tray with three compartments.',
        },
      ]),
    };
  }

  let baseUrl: URL;
  try {
    // Default to the local Functions host when the setting is absent.
    baseUrl = new URL(
      import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:7071/api/',
    );
  } catch {
    throw new Error('VITE_API_BASE_URL must be an absolute HTTP(S) URL.');
  }

  if (
    (baseUrl.protocol !== 'http:' && baseUrl.protocol !== 'https:') ||
    baseUrl.username !== '' ||
    baseUrl.password !== '' ||
    baseUrl.search !== '' ||
    baseUrl.hash !== ''
  ) {
    throw new Error(
      'VITE_API_BASE_URL must be an HTTP(S) URL without credentials, query or fragment.',
    );
  }

  // Append products to the base path even if the setting omits a final slash.
  baseUrl.pathname = `${baseUrl.pathname.replace(/\/+$/, '')}/`;
  return {
    productService: new HttpProductService({ baseUrl: baseUrl.toString() }),
  };
}
