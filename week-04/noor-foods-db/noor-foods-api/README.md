# Noor Foods API

FastAPI backend for Noor Foods products, low-stock reporting, orders, stock
deliveries, and staff logins. `GET /products/low-stock` lists active products
below a configurable stock threshold, ordered from lowest stock upward, with
supplier names and phone numbers. The application uses the existing PostgreSQL
schema; its migrations add the API tables and a nullable `products.image_url`
column without resetting or recreating existing data.

The low-stock threshold defaults to 30 and can be changed with `?below=100`.
The route returns `product_id`, `name`, `stock_quantity`, `supplier_name`, and
`supplier_phone`.

## Low-stock client brief

- **Problem:** Products sometimes run out before staff notice.
- **Users:** The owner and store manager, checking each morning.
- **Build:** `GET /products/low-stock` returns active products below the
  selected stock limit (30 by default), lowest first, with supplier contact
  details.
- **Not now:** Automated messages and a separate dashboard.
- **Done when:** The list matches a SQL check against `products` and
  `suppliers`, including when a different `below` value is supplied.

Client reply: "The low-stock list is ready. It shows products still for sale
with fewer than 30 left, lowest first, and includes the supplier's name and
phone number. You can change the stock limit in the request. Automated
notifications and a phone-friendly page can be planned as follow-up work."

## Setup

Install Python 3.14 and `uv`, start the course PostgreSQL service, and prepare
local settings:

```powershell
Copy-Item .env.example .env
# Set JWT_SECRET_KEY to a random value of at least 32 characters.
# Set STAFF_REGISTRATION_KEY before provisioning staff accounts.
uv sync
```

The example `.env` sets the course database URL
`postgresql+psycopg://postgres:postgres@localhost:5433/noor_foods`. The API
requires `DATABASE_URL` from `.env` or the environment; no database
credentials are embedded in application code. Never commit `.env`.
`STAFF_REGISTRATION_KEY` is required to register staff accounts, and
`CORS_ORIGINS` should contain only trusted browser origins. The Gemini settings
are optional; keep `GEMINI_API_KEY` empty until a provider key is available.

Run the API and open `/docs`:

```powershell
uv run fastapi dev
```

## Database migrations

Review generated migrations before applying them. Migrations add the rider
shifts, stock deliveries, staff users, and product image URL field while
leaving existing Noor Foods rows intact.

```powershell
uv run alembic history
uv run alembic check
uv run alembic upgrade head
```

After changing a model, generate and review a migration before upgrading:

```powershell
uv run alembic revision --autogenerate -m "describe the change"
```

## Tests and checks

Create a separate, empty `noor_foods_test` database before running the
PostgreSQL integration tests. Tests target that database by default and roll
back each test's transaction; they do not drop tables or data.

```powershell
uv run pytest
uv run ruff check --no-cache .
uv run ruff format --check .
uv run mypy .
uv run coverage run -m pytest
uv run coverage report
```

## Supplementary Week 7 LLM exercise

The official Week 7 lessons are unpublished. The API includes an optional
Gemini inventory-assessment module as supplementary practice. It validates
structured JSON with Pydantic and handles timeouts, retryable provider errors,
rate limits, and malformed responses.

With `GEMINI_API_KEY` configured in `.env`, run the repeatable evaluation:

```powershell
uv run python scripts/evaluate_inventory.py
```

The evaluator uses `tests/fixtures/inventory_eval.jsonl`, prints per-case and
overall accuracy, and exits non-zero below the requested threshold. Unit tests
use a mock HTTP transport; a live provider evaluation still requires an
authorized API key and network access.

## Agent workflow

See [CLAUDE.md](CLAUDE.md) for project instructions. The optional `.claude/`
configuration asks before database migrations, Docker operations, dependency
changes, and Git writes, and includes a tested hook that blocks secret `.env`
files while allowing `.env.example`.

## Docker and CI

`Dockerfile` builds the API image. `compose.app.yaml` runs it against the
existing database on the host; set `JWT_SECRET_KEY` before starting it. The
GitHub Actions workflow runs Ruff, mypy, and the PostgreSQL-backed test suite.
