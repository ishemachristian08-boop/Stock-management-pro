Quick fallback: use the existing vanilla static frontend

This project already contains a working vanilla frontend in the `public/` folder (HTML, CSS, JS). It's served by the Express backend via `express.static('public')`.

How to use it now:

1. Start the backend server (from the repo root):

```powershell
node server.js
```

2. Open the app in your browser:

- Dashboard: http://localhost:5000/index.html
- Suppliers: http://localhost:5000/suppliers.html
- Products: http://localhost:5000/products.html

Notes:

- The static frontend includes `public/js/config.js` which points to `http://localhost:5000/api` when running locally.
- Authentication stores a JWT in localStorage under `token` and sends it in `x-auth-token` header.

If you still want a Next.js app:

- The `frontend/` folder contains a starter Next.js app. Installing dependencies failed due to network/optional native bindings. See `frontend/README.md` for troubleshooting steps.
- I can continue trying to get the Next.js dev server running or convert the static pages into Next.js pages locally without installing new packages (but running the dev server will still require `next`, `react`, `react-dom`).
