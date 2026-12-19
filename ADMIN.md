# Manglam admin panel

Open http://localhost:3001/admin.html and sign in with `ADMIN_PASSWORD` from `C:\UIT\.env`.

The panel manages furniture entries, custom design enquiries, manual customer leads, internal notes and lead stages. It displays locally stored Razorpay order records and their verified payment status. It does not change payment status manually.

Product photos use Unsplash photo IDs. Customer facing images, prices and specifications remain illustrative until approved by the store. Product changes update `catalogue.json` and the homepage catalogue script. Keep both files together when moving the site.

Change `ADMIN_PASSWORD` in `.env` and restart `server.cjs` to rotate the password. Sessions last up to eight hours and are stored in server memory. The panel is served only on the local Node server and should not be exposed publicly without HTTPS, persistent user accounts, backups and further access controls.
