# Website review and implementation notes

Reviewed the rendered homepage at localhost:3001, its source in C:\UIT, and both pages of the supplied catalogue. The PDF was treated as reference content. Its recommendations were not independent authorization to publish, contact anyone, add unverified claims or modify policies. The user clarified that “return part” meant repeated/extra sections, not return/refund policy changes.

| Finding in original | Change and reason |
| --- | --- |
| Multiple ribbons before the hero and condensed uppercase type throughout | One compact locality strip and a simpler header; sentence-case headings and readable body text |
| Repeated custom promotions, studio links, room edits and inspiration modules | Consolidated into a single three-service section and one catalogue journey |
| Four primary room filters and 50 illustrative products | 13 categories and 83 entries matching the PDF's grouped product bullets |
| Modular kitchens, wardrobes, interiors and additional categories missing from main discovery | All represented with category navigation and searchable entries |
| Indicative prices and approximate dimensions could look like actual specifications | Quote-first pages with unknown fields explicitly labelled |
| Product galleries used different furniture images as references | No substitute images presented as actual product angles; gallery supports real images when supplied |
| Repeated customisation calls to action interrupted browsing | Product detail -> quote request; separate custom studio entry within services |
| Workshop videos reported unable to play in the inspected browser | Removed the carousel from this streamlined homepage; unused video files excluded from ZIP |
| Missing verified address, hours and phone | Configurable public business-details file; no invented contact information |
| Old bag/checkout depended on an illustrative catalogue | Retired checkout page and payment routes for this enquiry-only release |
| Source had many accumulated CSS/JS layers | New storefront uses one stylesheet and one interaction script, plus catalogue/config data; legacy studio assets retained separately |

## Catalogue mapping

Living room 9; Bedroom 10; Modular kitchen 10; Modular wardrobes 9; Dining 6; Office/study 8; Chairs/seating 8; Interior solutions 8; Kids 3; Outdoor 3; Mattress/bedding 3; Decor 3; Commercial 3. Total: 83. Grouped variants such as “2, 3 and 5 Seater” stay grouped as in the source. Dining Chairs and Study Tables appear in their respective multiple categories intentionally.

## Validation

JavaScript syntax checks, catalogue JSON/data consistency, unique product IDs and local asset existence checks are included in the delivery verification. Browser checks cover desktop rendering, category + text filtering, product detail navigation, quote form download, responsive layout and mobile navigation. The downloaded test request contained the selected product and the entered requirements.

No live WhatsApp message, enquiry submission, AI request, account creation or payment was performed. The retained cloud/auth/admin integrations need their own configured acceptance testing. The homepage and catalogue work without remote fonts, stock-photo servers or API credentials.

## Content needed before public launch

The supplied PDF is a category plan, not a stock export. Confirm which items are actually offered; attach accurate product photos, dimensions, material/finish choices, current prices or quote terms, delivery/installation details and business contact information. The new placeholders state this honestly. Existing category inspiration images are design references, not proof of inventory. Return/refund terms have not been invented or shortened.

Final verification: 83 unique IDs and 13 categories; browser data matches catalogue.json; referenced local assets exist; npm run check passed; product API returned 200 with 83 entries; retired payments returned 409. Desktop and 390px mobile viewport reviewed, with no horizontal overflow or broken images detected. Search, category filtering, empty-state/reset, show-more (12 to 24 entries), menu and downloaded quote verified.
