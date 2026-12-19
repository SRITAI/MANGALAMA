# Razorpay setup

Product pages and checkout are available at product.html?id=1 and checkout.html. Prices are calculated on the server from catalogue.json.

Create a private .env file using .env.example. Enter your Razorpay test keys locally. Never commit or share the secret. Run node --env-file=.env server.cjs from C:\UIT. Without keys, checkout stays visible and payment is disabled.

Test payments use the illustrative catalogue. Live keys also require CATALOGUE_APPROVED=true after actual inventory, prices, delivery charges and tax treatment are confirmed in catalogue.json and the checkout summary. The current total has no additional delivery fee and uses listed item prices. Enable automatic capture in your Razorpay dashboard.

The backend creates Razorpay orders, verifies callback signatures using the server order ID, and fetches the payment to confirm captured status and amount. Pending authorizations can be checked again from the checkout page. Orders and delivery details are persisted in private-data, which the static server does not serve. Protect this directory and .env.

Before production deployment add HTTPS, authenticated customer order access, delivery serviceability, merchant policies, order fulfilment workflows and webhook reconciliation for payments completed after a browser is closed. No real or test payment has been completed during implementation.
