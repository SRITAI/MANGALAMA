# Mangalam Furniture: catalogue refresh

Extract this ZIP and open the `mangalam-antigravity` folder in Antigravity. This is an updated copy of the website reviewed at localhost:3001. The running original in C:\UIT was not modified.

## Preview

With Node.js installed, double-click `START-PREVIEW.cmd`, or run `npm run preview`. Open http://localhost:3002. No dependency installation is needed for the catalogue preview. You can also open index.html directly for the core catalogue; the custom studio requires the full server.

The original custom studio, customer account, admin and backend source is retained. To run those integrations, use a current Node.js release supporting process.loadEnvFile, run `npm ci`, configure your own `.env` from `.env.example`, and run `npm start`. The full server defaults to port 3001. If the original site is running there, set PORT to another port in your terminal. Do not overwrite the original site or its configuration until you have reviewed this copy.

No production keys, customer records, .env, node_modules or unused workshop video files are included. The preview server serves frontend files only; it does not implement account, AI, admin or database APIs. Those existing integrations require valid configuration and were not tested against live services.

## What changed

- The old 50 illustrative furniture products were replaced by 83 product-type entries across all 13 categories in SOURCE-CATALOGUE.pdf. They are enquiry categories, not verified stock items or SKUs.
- The homepage now has six main sections: introduction, categories, catalogue, services, visit/contact and FAQs. Repeated custom-design banners, room edits, comparison table, games, material widgets and video carousel were removed from the homepage.
- Sentence-case typography, local Manrope font, dark text, calmer colours, clearer buttons, mobile navigation, keyboard focus indicators and reduced-motion support improve readability.
- The original pop-art hero and storefront image are retained. Category images are labelled style inspiration. Missing product photos use labelled category illustrations, not unrelated photographs presented as actual items.
- Search, category filter, empty states, incremental results, direct product links, quote downloads and a configurable WhatsApp action are implemented.
- Product pages show dimensions, material, finish, colours, customisation and price fields. Unknown values are explicitly unconfirmed. Images can be added as local paths to each product's images array.
- Checkout is replaced by a quote-first explanation; payment API routes return 409. Legacy payment code is retained but not active. Do not enable checkout using unverified prices.
- `/api/products` serves the new local catalogue. Existing Supabase stock records are not migrated and cannot overwrite the new public catalogue. Admin inventory is not the source of truth for this release.

## Update content

1. Edit `catalogue.json`. Keep IDs stable. Add verified dimensions (include units), material, finish, colours, price, customisation and real image paths. Run `npm run catalogue:sync` after each edit to update the browser data.
2. Category metadata lives in the first line of `catalogue-data.js`. Product entries below it are generated; do not edit both data sources independently.
3. Edit `site-config.js` with the verified WhatsApp number (country code and digits only), showroom address and hours. The WhatsApp button stays hidden until a valid-format number is configured. No number was supplied in the PDF.
4. Quotes download locally. A download does not submit an enquiry. WhatsApp opens a reviewable message; the customer sends it themselves. The existing studio has its own separately configured submission flow.
5. Review `AUDIT.md` for observations and remaining content work. Run `npm run check` for syntax checks.

## Suggested Antigravity handoff prompt

Open START-HERE-ANTIGRAVITY.md and AUDIT.md. Keep this catalogue refresh and the simplified homepage. Add only business-verified photos, dimensions, materials, finishes, colours, prices and contact details. Keep catalogue.json as the source of truth, then run npm run catalogue:sync. Preserve keyboard/mobile usability and quote-first behaviour. Do not restore the old illustrative products or duplicate homepage sections. Configure and separately verify the retained custom studio and admin integrations before deployment.
