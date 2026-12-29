# EasyShop

A private, responsive shop counter. Open the demo to try the sample catalog. Open Settings and select Open my shop to keep separate records for a real shop. The current shop selection is a browser preference. Sales and shop records are stored in D1 and scoped to the authenticated visitor.

## Using the counter

- Add a product with a price in rupees, a selling unit, and the number of those units on hand. For loose rice, set the unit to kg and the price per kg. In the cart, tap the quantity to sell 0.75 kg.
- Type or scan a product code into search. Camera scanning needs browser support. A scanner that types the code and sends Enter also works.
- Voice sale uses the browser speech recognition service. Enter optional voice names separated by commas when creating products. A merchant can use names like chawal and چاول for the same item. Review the matches before adding them. Unavailable speech services have a text fallback.
- Choose Cash for a fully paid sale or Udhar for credit. Pick a customer and enter any amount received immediately. Open Udhar Book and the customer to record a later payment.
- Edit a product in Products to change its stock on hand. Removing a product hides it from the catalog and keeps earlier receipts.
- Reporting uses Pakistan time. Settings can export the current shop as JSON. Exports include customer details and should be treated as private.

## Run locally

Use Node.js 22.13 or later and npm. From a clean checkout, run the following commands.

```sh
npm ci
npm run build
npm run db:local
npm run dev
```

Open the address printed by the dev server. Run the initial database migration only once per local database. Building first generates the local Wrangler configuration used by the migration.

The development server supports a local preview shop without sign-in. Local database files stay under the ignored `.wrangler/` directory. Never use the development server as a public deployment.

## Tests

```sh
npm test
npm run typecheck
```

## Hosting and records

EasyShop uses React, Vinext, a Worker and a D1 database bound as `DB`. Apply the SQL migration in `drizzle/` before using the app. The hosted app depends on an authenticated gateway that sets `oai-authenticated-user-id` and strips any client-supplied value for that header. When deploying elsewhere, use a trusted identity provider and derive the owner in `app/api/store/route.ts` from the verified server session. Never trust an identity header supplied directly by a visitor.

The changes table has unique constraints for each shop revision and request ID. One database batch records the revision, receipt if any, products and balances. Concurrent writes return a refresh conflict so the seller can review changes. Money is stored as integer paisa and stock in thousandths of the selling unit.

The app needs an internet connection and loads the full history for the current shop. It is intended for small shops. Sample products use example prices. No private account records, deployment credentials or hosted database contents are included.
