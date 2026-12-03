import os
from collections.abc import Generator
from datetime import UTC, datetime
from decimal import Decimal

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import text
from sqlalchemy.engine import make_url
from sqlalchemy.exc import OperationalError
from sqlmodel import Session, SQLModel, create_engine

os.environ.setdefault(
    "DATABASE_URL",
    "postgresql+psycopg://postgres:postgres@localhost:5433/noor_foods",
)
os.environ.setdefault(
    "JWT_SECRET_KEY", "test-only-signing-key-with-at-least-32-bytes"
)
os.environ.setdefault(
    "STAFF_REGISTRATION_KEY",
    "test-only-registration-key-with-at-least-32-bytes",
)

from noor_foods_api.database import get_session
from noor_foods_api.main import app
from noor_foods_api.models import Category, City, Customer, Product, Supplier

TEST_DATABASE_URL = os.environ.get(
    "TEST_DATABASE_URL",
    "postgresql+psycopg://postgres:postgres@localhost:5433/noor_foods_test",
)


@pytest.fixture(name="session")
def session_fixture(postgres_available: None) -> Generator[Session]:
    engine = create_engine(
        TEST_DATABASE_URL,
        connect_args={"connect_timeout": 5},
        pool_pre_ping=True,
    )
    SQLModel.metadata.create_all(engine)
    connection = engine.connect()
    transaction = connection.begin()
    try:
        with Session(
            bind=connection, join_transaction_mode="create_savepoint"
        ) as session:
            yield session
    finally:
        transaction.rollback()
        connection.close()
        engine.dispose()


@pytest.fixture(scope="session")
def postgres_available() -> None:
    is_ci = os.environ.get("CI", "").lower() == "true"
    test_url = make_url(TEST_DATABASE_URL)
    application_url = make_url(os.environ["DATABASE_URL"])
    if not is_ci and test_url == application_url:
        raise RuntimeError(
            "TEST_DATABASE_URL must point to a database separate from "
            "DATABASE_URL; tests write and roll back data."
        )

    engine = create_engine(
        TEST_DATABASE_URL,
        connect_args={"connect_timeout": 5},
        pool_pre_ping=True,
    )
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))
    except OperationalError as exc:
        if is_ci:
            raise
        pytest.skip(
            f"PostgreSQL test database is unavailable ({type(exc).__name__})."
        )
    finally:
        engine.dispose()


@pytest.fixture(name="client")
def client_fixture(session: Session) -> Generator[TestClient]:
    def get_session_override() -> Generator[Session]:
        yield session

    app.dependency_overrides[get_session] = get_session_override
    try:
        with TestClient(app) as client:
            yield client
    finally:
        app.dependency_overrides.clear()


@pytest.fixture(name="public_client")
def public_client_fixture() -> Generator[TestClient]:
    app.dependency_overrides.clear()
    try:
        with TestClient(app) as client:
            yield client
    finally:
        app.dependency_overrides.clear()


@pytest.fixture()
def shop(session: Session) -> dict[str, int]:
    """Create the smallest set of related rows needed by API tests."""
    city = City(name="Karachi", province="Sindh")
    category = Category(name="Rice")
    session.add_all([city, category])
    session.commit()
    assert city.city_id is not None
    assert category.category_id is not None

    supplier = Supplier(
        name="Indus Rice Mills", city_id=city.city_id, phone="021-111-0001"
    )
    customer = Customer(
        full_name="Waqas Farooq",
        email="waqas@example.com",
        city_id=city.city_id,
        signed_up_at=datetime(2025, 1, 1, tzinfo=UTC),
    )
    session.add_all([supplier, customer])
    session.commit()
    assert supplier.supplier_id is not None
    assert customer.customer_id is not None

    product = Product(
        sku="RIC-001",
        name="Sunehri sella basmati rice 5 kg",
        category_id=category.category_id,
        supplier_id=supplier.supplier_id,
        unit_price=Decimal("2450.00"),
        stock_quantity=10,
    )
    session.add(product)
    session.commit()
    assert product.product_id is not None

    return {
        "category_id": category.category_id,
        "supplier_id": supplier.supplier_id,
        "customer_id": customer.customer_id,
        "product_id": product.product_id,
    }


@pytest.fixture()
def auth_headers(client: TestClient) -> dict[str, str]:
    email = "staff@noorfoods.example"
    password = "test-password-123"
    registration = client.post(
        "/auth/register",
        json={"email": email, "password": password},
        headers={
            "X-Registration-Key": (
                "test-only-registration-key-with-at-least-32-bytes"
            )
        },
    )
    assert registration.status_code == 201
    token_response = client.post(
        "/auth/token",
        data={"username": email, "password": password},
    )
    assert token_response.status_code == 200
    token = token_response.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}
