# KMS Store — Week 5

A vanilla HTML, CSS, and JavaScript storefront for the Noor Foods PostgreSQL-backed FastAPI service. This repository contains the frontend only; the database and API are maintained in the [noor-foods-db repository](https://github.com/shahhassan24/noor-foods-db).

## Run locally

Start the backend in one terminal:

```powershell
git clone https://github.com/shahhassan24/noor-foods-db.git
cd noor-foods-db
docker compose up -d --wait
cd noor-foods-api
uv run alembic upgrade head
uv run fastapi dev
```

In another terminal, from the KMS Store project folder, serve the frontend:

```powershell
python -m http.server 5500
```

Open `http://localhost:5500`.

The API base URL is defined once in `js/api.js` as `http://127.0.0.1:8000`. The local API permits read-only CORS requests from `http://localhost:5500` and `http://127.0.0.1:5500`.

## API contract and honest fallbacks

`GET /products` and `GET /products/{product_id}` return product IDs, SKU, name, category ID, unit price, stock quantity, discontinued status, and JSON attributes. `GET /categories` returns category IDs and names. The frontend maps the actual response fields, derives product summaries and details from returned attributes, and filters through `category_id`.

Product image URLs are stored in the database and returned as `image_url`. Seed data uses category-level Unsplash imagery for this fictional catalogue, so products in a category share that category's image rather than claiming to show exact packaging. Product descriptions and a contact endpoint are still not part of the API; the storefront uses returned attributes for summaries and the contact form reports honestly that no message was sent or saved.
