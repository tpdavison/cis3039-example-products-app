# Products frontend application

A Vue and TypeScript single-page application (SPA) for viewing, adding and updating products. It demonstrates a frontend organised around use cases, a service port and interchangeable infrastructure adapters, with configuration supplied by Vite environment variables.

The app can run entirely in the browser using a seeded in-memory fake, or connect to the [Products backend service](https://github.com/tpdavison/cis3039-example-products-svc), locally or in Azure. In HTTP mode the backend persists products in Cosmos DB.

This is a small teaching example and an optional foundation for further development. It does not implement authentication, authorisation, automatic HTTP retries or CI/CD. The matching backend exposes anonymous read and write endpoints; use disposable demonstration data only.

## Understand the code

| Location | Responsibility |
| --- | --- |
| [`src/domain/product.ts`](src/domain/product.ts) | Product read projection, complete editable product input and client-side validation. |
| [`src/app/product-service.ts`](src/app/product-service.ts) | `ProductService` port and dependency contract. |
| [`src/app/list-products.ts`](src/app/list-products.ts) | List products through the port. |
| [`src/app/upsert-product.ts`](src/app/upsert-product.ts) | Check input and save through the port. |
| [`src/infra/fake-product-service.ts`](src/infra/fake-product-service.ts) | In-memory implementation of the port. |
| [`src/infra/http-product-service.ts`](src/infra/http-product-service.ts) | Call the API and decode responses. |
| [`src/config/composition-root.ts`](src/config/composition-root.ts) | Select and configure the adapter. |
| [`src/composables/use-products.ts`](src/composables/use-products.ts) | Manage reactive product data, loading, saving and feedback. |
| [`src/views/Products.vue`](src/views/Products.vue) | Coordinate the product list and form. |
| [`src/components/ProductList.vue`](src/components/ProductList.vue), [`src/components/ProductForm.vue`](src/components/ProductForm.vue) | Present products and collect edits. |
| [`src/main.ts`](src/main.ts), [`src/router/`](src/router/) | Assemble the Vue app, provide dependencies and configure routing. |

### Ports, adapters and dependency injection

The components do not need to know whether products come from a local array or a remote API. Follow the flow from the view through the composable to the use cases and service port:

```text
Products.vue / ProductList.vue / ProductForm.vue
                   ↓
              useProducts
                   ↓
        listProducts / upsertProduct
                   ↓
           ProductService (port)
             ↑               ↑
  FakeProductService    HttpProductService
```

The composition root supplies the chosen implementation when the app starts. `main.ts` provides its dependencies through the Vue injection key in [`src/composables/products-key.ts`](src/composables/products-key.ts), and `useProducts()` obtains them using `inject()`. The HTTP adapter also accepts an injectable HTTP client, defaulting to the browser's `fetch()`.

| Behaviour | Fake mode | HTTP mode |
| --- | --- | --- |
| Reads and writes | In-memory array in the browser | HTTP requests to the configured API |
| Persistence | Changes lost on page reload | Changes stored by the backend in Cosmos DB |
| Backend required | No | Yes |
| Azure required | No for local use | Required for the matching Cosmos-backed service |
| Initial data | Three illustrative products in the composition root | Whatever the selected API returns |

The fake is useful for frontend development before the backend is ready. Its seed data deliberately differs from the backend's, making the selected data source recognisable. It is not a substitute for verifying end-to-end integration.

### Product model, input and validation

The read projection requires `id` and `name`; `pricePence` and `description` are optional. A missing price is displayed as a dash, not as zero. The write input requires all four fields. The form converts a price entered in pounds (for example, `4.99`) to integer pence (`499`), and the upsert use case validates the input before calling either adapter. Blank IDs, names or descriptions and invalid prices are rejected before an API request is made. The HTTP adapter independently checks response shapes and rejects duplicate IDs in a list or a mismatched ID in a write response.

Client-side validation improves usability; the backend remains authoritative for domain rules and must not trust the client. Input issues are displayed beside the form fields. HTTP or other operational failures currently produce a generic user-facing load or save error. A failed response does not necessarily prove that no write occurred; check the stored product before repeating an uncertain save.

The composable prevents overlapping load and save operations. The form is disabled until the first successful list load, and whilst loading or saving. Product Edit buttons are disabled during a save. A successful save updates the displayed list from the returned product and clears the form; a browser refresh obtains the current list again.

### API contract

The HTTP adapter appends `products` to the configured API base URL, preserving its `/api/` path.

| Request | Successful response from the matching backend |
| --- | --- |
| `GET /api/products` | HTTP 200 with a JSON array of product objects. |
| `PUT /api/products` | HTTP 200 with the saved product object. |

Example write body:

```json
{
  "id": "product-123",
  "name": "Example Product",
  "pricePence": 1999,
  "description": "An example product"
}
```

The ID determines whether a product is created or replaced (upsert). A write supplies all editable fields, not just the changed field. The backend supplies an `updatedAt` timestamp; the frontend's read projection does not need that field. The backend also accepts POST for the same operation, but this app uses PUT.

## Development environment

Use Visual Studio Code, Docker and the Dev Containers extension. The supplied Dev Container uses the course image `ghcr.io/tpdavison/devops-labs:2026-latest`. Use the Node.js 22 version specified in [`package.json`](package.json) if working outside the container.

1. Start Docker.
2. In the VS Code Command Palette, select **Git: Clone** and enter `https://github.com/tpdavison/cis3039-example-products-app.git`.
3. Open the cloned folder and select **Dev Containers: Reopen in Container**.

Run commands in Bash at the frontend repository root inside the Dev Container.

### Work in your own private repository

If you want to push changes, create an empty **private** GitHub repository of your own, without an initial README, licence or `.gitignore`. Copy its HTTPS URL and substitute your own details in the following commands:

```bash
git remote set-url origin https://github.com/YOUR_USERNAME/YOUR_PRIVATE_REPOSITORY.git
git remote -v
git branch --show-current
```

Check that both `origin` URLs refer to your own private repository and the branch is `main`, then push the existing history:

```bash
git push -u origin main
```

Do not reinitialise the repository or create a public fork. The frontend and backend remain separate repositories because they are independently built and deployed.

### Install dependencies and configure the app

```bash
npm ci
cp .env.example .env.local
```

Skip the copy if `.env.local` already exists. Edit the copy; [`.env.example`](.env.example) is the tracked non-secret template. `.env.local` and other real `.env` files are ignored by Git.

| Setting | Meaning |
| --- | --- |
| `VITE_USE_FAKE_SERVICE` | Exactly `true` selects the fake adapter. Set `false` for HTTP mode; an absent setting also selects HTTP mode. |
| `VITE_API_BASE_URL` | HTTP(S) API base URL including its `/api/` path. Defaults to `http://localhost:7071/api/` if absent in HTTP mode. |

The API URL is not used in fake mode. In HTTP mode the composition root requires an absolute HTTP(S) URL without credentials, query or fragment; it normalises the final slash before constructing the adapter. The template selects fake mode, but a fresh clone without a copied settings file defaults to HTTP mode.

These are **public, build-time settings**. Vite makes `VITE_*` values available to the browser bundle. Never place Cosmos keys, Storage keys, access tokens or other secrets in them.

## Run without a backend

Set the following in `.env.local`:

```dotenv
VITE_USE_FAKE_SERVICE=true
VITE_API_BASE_URL=http://localhost:7071/api/
```

Start the development server:

```bash
npm run dev
```

Open the URL reported by Vite, normally [http://localhost:5173](http://localhost:5173). If necessary, forward port 5173 using the VS Code **Ports** view. The server is configured to use that port strictly.

The list should contain A5 Notebook, Gel Pen Set and Desk Organiser. Some fields are intentionally absent in the seed data to demonstrate the read projection.

To add a product, enter a new ID, name, price in pounds and description in the form, then select **Save product**. To change an existing product, select its **Edit** button, amend the fields and save. Keep its ID unchanged to update that record; saving with any existing ID replaces the corresponding product. Fill in missing required fields when editing an incomplete fake record. Invalid input displays field messages; a successful save updates the list and displays a confirmation.

Reload the browser to see that fake changes are lost. No Products API request is needed for these operations.

## Run against a local backend

Open the [Products backend repository](https://github.com/tpdavison/cis3039-example-products-svc) in a separate VS Code window. Follow its README to configure the Cosmos target, seed the database and start its Functions host. Ensure its local `Host.CORS` setting in `local.settings.json` permits the frontend's actual origin (normally `http://localhost:5173`).

Check the API directly from a second terminal in the **backend** Dev Container, using the backend's reported port (or open the forwarded URL in your host browser):

```bash
curl -i http://localhost:7071/api/products
```

Expect HTTP 200 and the products in the selected development database. If the request fails, fix the backend before investigating the SPA.

Stop Vite with Ctrl+C and change `.env.local` to:

```dotenv
VITE_USE_FAKE_SERVICE=false
VITE_API_BASE_URL=http://localhost:7071/api/
```

Restart Vite:

```bash
npm run dev
```

Open the page and confirm it shows the API's data rather than the fake seed products. VS Code may need to forward backend port 7071 as well as frontend port 5173. Remember that the HTTP requests originate from the browser on your computer, not from the frontend Dev Container.

Use the browser's Network panel to inspect GET and PUT requests and their responses. Add or edit a product and confirm the write returns HTTP 200. Refresh the page and confirm that the subsequent GET returns the stored product. This distinguishes Cosmos persistence from in-memory fake behaviour. Invalid input should produce no write request.

## Run against a deployed backend

You can also run the SPA locally whilst its API runs in Azure. Deploy and configure the [Products backend](https://github.com/tpdavison/cis3039-example-products-svc) first. Use its actual Function App hostname and confirm that it connects to the intended test database.

Select and verify your Azure subscription in the Dev Container terminal:

```bash
az login
az account list --query '[].{subscriptionName:name,subscriptionId:id,isDefault:isDefault}' --output table
az account set --subscription "YOUR_SUBSCRIPTION_ID"
az account show --query '{subscriptionName:name,subscriptionId:id}' --output table
```

Replace `YOUR_FUNCTION_APP` and `YOUR_RESOURCE_GROUP` with the actual API resource names. Obtain the hostname rather than guessing it:

```bash
az functionapp show \
  --name "YOUR_FUNCTION_APP" --resource-group "YOUR_RESOURCE_GROUP" \
  --query defaultHostName --output tsv
```

Check the deployed API directly using the returned hostname:

```bash
curl -i https://YOUR_FUNCTION_HOSTNAME/api/products
```

Expect HTTP 200 and recognisable test data. Stop Vite and set `.env.local` to the actual HTTPS API base URL:

```dotenv
VITE_USE_FAKE_SERVICE=false
VITE_API_BASE_URL=https://YOUR_FUNCTION_HOSTNAME/api/
```

Allow the browser's exact local origin in the deployed Function App's CORS settings, replacing `http://localhost:5173` if your browser uses a different origin:

```bash
az functionapp cors add \
  --name "YOUR_FUNCTION_APP" --resource-group "YOUR_RESOURCE_GROUP" \
  --allowed-origins http://localhost:5173 --output none
az functionapp cors show \
  --name "YOUR_FUNCTION_APP" --resource-group "YOUR_RESOURCE_GROUP" --output json
```

Check that the origin is listed. Restart Vite with `npm run dev` and verify GET and PUT in the Network panel.

An origin consists of scheme, hostname and port (if applicable), without a path or trailing slash. `localhost` and `127.0.0.1` are different origins. CORS can prevent browser requests even when a direct curl request works. A JSON PUT may cause an OPTIONS preflight request before the write. CORS is not authentication and does not secure an anonymous API from non-browser callers.

## Build and publish the SPA to Azure

The SPA can be served by Azure Storage static website hosting. It needs no Node.js server in Azure: Vite produces HTML, JavaScript, CSS and other static assets. Those assets run in the user's browser, which calls the separately hosted API.

Use a separate Storage account for the SPA, not the Function App's hosting Storage account. Place it in the same test resource group as the deployed API for this example. If using separate resource groups, use the SPA's group for Storage operations and the API's actual group for CORS commands. The example assumes the backend has already been deployed and seeded. Both hosting and database resources can incur charges.

### Provision the static website

Use your recorded resource names and region. The placeholder `YOUR_FRONTEND_STORAGE` represents a globally unique Storage account name, such as `productstestYOUR_UIDspa` with the actual UID substituted (3–24 lowercase letters and digits, no hyphens). `YOUR_RESOURCE_GROUP` is the existing test resource group and `YOUR_REGION` is your permitted region.

Confirm the selected subscription and inspect the group before provisioning:

```bash
az account set --subscription "YOUR_SUBSCRIPTION_ID"
az account show --query '{subscriptionName:name,subscriptionId:id}' --output table
az group show --name "YOUR_RESOURCE_GROUP" \
  --query '{resourceGroupName:name,location:location}' --output table
az resource list --resource-group "YOUR_RESOURCE_GROUP" \
  --query '[].{resourceName:name,resourceType:type}' --output table
az storage account check-name --name "YOUR_FRONTEND_STORAGE" --output json
```

Proceed only if the group is correct and the Storage account name is available, or if deliberately reusing your own compatible account.

```bash
az storage account create \
  --name "YOUR_FRONTEND_STORAGE" \
  --resource-group "YOUR_RESOURCE_GROUP" \
  --location "YOUR_REGION" \
  --sku Standard_LRS \
  --kind StorageV2 \
  --output none

az storage blob service-properties update \
  --account-name "YOUR_FRONTEND_STORAGE" \
  --static-website true \
  --index-document index.html \
  --404-document index.html \
  --output none
```

Static website hosting creates the `$web` container. Verify in the Azure portal that static website hosting is enabled and both document names are correct. The 404 document can serve the SPA shell for client-side routes; it is not a general server-side rewrite rule and the HTTP status can still be 404. This example exposes the `/` route.

The Storage data commands use the CLI's default key-lookup behaviour. Your signed-in Azure identity needs the relevant permission. Do not put Storage account keys in the frontend.

### Configure, build and upload

Before building, ensure `.env.local` selects HTTP mode and the intended test API:

```dotenv
VITE_USE_FAKE_SERVICE=false
VITE_API_BASE_URL=https://YOUR_FUNCTION_HOSTNAME/api/
```

Use the actual HTTPS hostname retrieved earlier. Check for conflicting exported `VITE_*` values or mode-specific files such as `.env.production` and `.env.production.local`. Shell variables take precedence over files, and mode-specific files take precedence over generic files. Settings used by the Vite development server are not necessarily the settings used by a production build.

```bash
npm run build
```

The build runs TypeScript checking and creates the static website in `dist/`. It needs installed dependencies, not a running API. Do not upload anything if the build fails.

Upload the contents of `dist/` to the `$web` container, keeping `index.html` at the container root and retaining the `assets/` directory:

```bash
az storage blob upload-batch \
  --account-name "YOUR_FRONTEND_STORAGE" \
  --source ./dist \
  --destination '$web' \
  --overwrite true

SITE_URL=$(az storage account show \
  --name "YOUR_FRONTEND_STORAGE" \
  --resource-group "YOUR_RESOURCE_GROUP" \
  --query primaryEndpoints.web --output tsv)
printf '%s\n' "$SITE_URL"
```

Single quotes around `'$web'` prevent Bash treating it as a variable. Check the upload succeeded and `SITE_URL` is non-empty. Open the returned static website URL, not the blob endpoint or an assumed hostname.

### Allow the hosted browser origin

The backend must allow the static website origin in addition to the local development origin. Remove the trailing slash from the returned website URL, then add that origin to the Function App:

```bash
SITE_ORIGIN=$(printf '%s' "$SITE_URL" | sed 's:/$::')
az functionapp cors add \
  --name "YOUR_FUNCTION_APP" --resource-group "YOUR_RESOURCE_GROUP" \
  --allowed-origins "$SITE_ORIGIN" --output none
az functionapp cors show \
  --name "YOUR_FUNCTION_APP" --resource-group "YOUR_RESOURCE_GROUP" --output json
```

If the API is in a different resource group, use that group's name here. Confirm both intended origins are listed. Open the hosted website and inspect Network: GET must return the expected test products from the intended API. Add or edit a product using the form; confirm a successful PUT, then refresh and check that GET returns the persisted value. Verify the test write has not affected the development database if you maintain one.

### Update the deployed app

When the frontend code or its public configuration changes, run `npm run build` again and repeat the upload command above only after a successful build. The setting is embedded in the JavaScript at build time; editing `.env.local` after uploading does not change the hosted app. Refresh the browser and verify the requests go to the intended API. Overwriting replaces matching blobs but does not remove old files with different names.

## Automated testing

Vitest and its supporting libraries are already configured. No automated tests are supplied.

- [`vitest.config.ts`](vitest.config.ts) discovers `src/**/*.test.ts` and uses jsdom for frontend tests. Vue Test Utils supports mounting components; coverage uses the V8 provider.
- [`vitest.integration.config.ts`](vitest.integration.config.ts) discovers `tests/integration/**/*.test.ts` and runs those tests separately in Node.
- [`tsconfig.test.json`](tsconfig.test.json) supports checking test TypeScript separately from application files.

The service port, injected dependencies and injectable HTTP client provide useful seams for isolated testing. Tests can supply a fake or stub without requiring Azure, whilst integration tests can exercise the real adapter against a separately running disposable API. Browser checks are still necessary to verify CORS and actual rendered behaviour.

Once you have written tests, the provided npm commands support isolated tests (`npm test`), coverage (`npm run test:coverage`) and separate integration tests (`npm run test:integration`). A test command may fail with no matching tests until you implement some. Do not confuse preconfigured testing tools with evidence of tested functionality.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| Build or dependency restore fails | Check the supplied Dev Container, Node version, lockfile and first error. |
| App cannot start | Check `VITE_API_BASE_URL` in HTTP mode. It must be an absolute HTTP(S) URL without credentials, query or fragment. |
| Unexpected fake products appear | Check `VITE_USE_FAKE_SERVICE`; it must be `false` for HTTP. Check the active Vite settings and rebuild/restart as appropriate. |
| Local API unreachable | Check the backend host and port forwarding, and verify the GET directly. |
| Direct GET works but browser fails | Check CORS against the browser's actual origin. Inspect the browser Console and Network panels. |
| Form is disabled | Wait for the initial list to load or the save to finish. If loading failed, fix the error and select Retry. |
| Save reports a validation issue | Check all required fields and enter a non-negative price with no more than two decimal places. No write request should be sent for invalid input. |
| Save fails in HTTP mode | Inspect the PUT status and response. Check API configuration and availability; if the result is uncertain, read the stored product before retrying. |
| Saved data disappears after refreshing | Fake mode is intentionally non-persistent. In HTTP mode check the API target and whether the write was successful. |
| Hosted app calls the wrong API | Check Vite configuration overrides, rebuild and upload again; refresh the browser. |

## Clean up

Stop Vite with Ctrl+C and close browser tabs using the deployed app. Closing a browser or local Dev Container does not remove Azure resources.

If the test resource group is entirely disposable, verify the subscription, group and every resource before deleting it. Deleting the group also deletes any backend, database, monitoring resources and other services within it.

```bash
az account show --query '{subscriptionName:name,subscriptionId:id}' --output table
az group show --name "YOUR_RESOURCE_GROUP" \
  --query '{resourceGroupName:name,resourceGroupId:id,location:location}' --output table
az resource list --resource-group "YOUR_RESOURCE_GROUP" \
  --query '[].{resourceName:name,resourceType:type,resourceId:id}' --output table
```

If you need to retain the backend or any other resources in the group, do not delete the group; remove only the disposable SPA Storage account using the Azure portal. Otherwise, when you have confirmed the entire group is disposable:

```bash
az group delete --name "YOUR_RESOURCE_GROUP"
az group exists --name "YOUR_RESOURCE_GROUP"
```

Read the confirmation prompt and wait for deletion to finish. The existence check should return `false`. Check your Azure costs and remaining credit regularly.
