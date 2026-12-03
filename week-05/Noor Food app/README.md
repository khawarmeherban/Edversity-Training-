# Noor Foods catalogue and staff ordering

A responsive storefront for the Noor Foods API. It loads live products and
categories, supports server-side search and filters, shows product details,
and provides a staff-authenticated order form.

## Run locally

Start PostgreSQL and the API using the Week 4 API project's instructions.
Ensure the API's `CORS_ORIGINS` includes the storefront origin
(`http://localhost:5500` or `http://127.0.0.1:5500`). From this directory,
start a static web server:

```powershell
python -m http.server 5500
```

Open `http://localhost:5500`. The API base URL is configured in the
`api-base-url` meta tag in `index.html`; update it if the API runs on a
different host or port.

## Orders and authorization

The staff sign-in form obtains a bearer token from `POST /auth/token` and keeps
it in memory for the current page. The order form sends that token to
`POST /customers/{customer_id}/orders`. The API checks stock and places orders
transactionally; the frontend never bypasses those rules.

Create staff accounts through the protected API registration route using the
separately configured `STAFF_REGISTRATION_KEY`. Do not put that key or a staff
password in browser code. If there are no provisioned staff credentials, the
catalogue and product details still work, but order submission requires an
authorized account.
