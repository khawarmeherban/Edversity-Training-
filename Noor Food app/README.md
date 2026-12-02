# Noor Foods catalogue

A responsive, read-only product catalogue for the Week 4 Noor Foods API. It
supports server-side product search, category filtering, and an in-stock-only
filter. Product and category data are loaded from the API; this page does not
include customer order submission.

## Run locally

Start the API and PostgreSQL database using the Week 4 API project's
instructions. From this directory, start a static web server:

```powershell
python -m http.server 5500
```

Open `http://localhost:5500`. The API must allow read-only CORS requests from
that origin. The API base URL is `http://127.0.0.1:8000` in `js/app.js`.

The order endpoint requires an authenticated staff token and the API's browser
CORS policy is read-only. This app therefore does not submit orders or weaken
those protections.
