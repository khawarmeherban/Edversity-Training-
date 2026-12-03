from decimal import Decimal

import jwt
import pytest
from fastapi.testclient import TestClient
from pydantic import ValidationError

from noor_foods_api.config import get_settings
from noor_foods_api.models import (
    NewOrderItem,
    OrderCreate,
    ProductCreate,
    ProductUpdate,
)
from noor_foods_api.security import (
    JWT_ALGORITHM,
    create_access_token,
    get_password_hash,
    verify_password,
)


def test_product_create_rejects_non_positive_price():
    with pytest.raises(ValidationError):
        ProductCreate(
            sku="RIC-002",
            name="Brown rice",
            category_id=1,
            supplier_id=1,
            unit_price=Decimal("0"),
        )


def test_product_update_only_emits_fields_that_were_set():
    payload = ProductUpdate(unit_price=Decimal("15.00"))
    assert payload.model_dump(exclude_unset=True) == {
        "unit_price": payload.unit_price
    }


def test_order_payload_validates_quantity_and_nonempty_items():
    with pytest.raises(ValidationError):
        NewOrderItem(product_id=1, quantity=0)
    with pytest.raises(ValidationError):
        OrderCreate(items=[])


def test_password_hashing_and_token_signing():
    password = "a-private-test-password"
    password_hash = get_password_hash(password)
    assert password_hash != password
    assert verify_password(password, password_hash)
    assert not verify_password("wrong-password", password_hash)

    token = create_access_token(subject="42")
    claims = jwt.decode(
        token,
        get_settings().jwt_secret_key.get_secret_value(),
        algorithms=[JWT_ALGORITHM],
    )
    assert claims["sub"] == "42"
    assert "exp" in claims


def test_docs_and_query_validation(public_client: TestClient):
    docs = public_client.get("/docs")
    assert docs.status_code == 200
    assert "Noor Foods API" in docs.text

    response = public_client.get("/products?limit=500")
    assert response.status_code == 422


def test_cors_allows_the_local_web_app_to_place_orders(
    public_client: TestClient,
):
    origin = "http://localhost:5500"
    response = public_client.options(
        "/customers/1/orders",
        headers={
            "Origin": origin,
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "authorization,content-type",
        },
    )
    assert response.status_code == 200
    assert response.headers["access-control-allow-origin"] == origin
    allowed_headers = response.headers["access-control-allow-headers"].lower()
    assert "authorization" in allowed_headers
    assert "content-type" in allowed_headers


def test_cors_does_not_allow_unlisted_origins(public_client: TestClient):
    response = public_client.options(
        "/products",
        headers={
            "Origin": "https://not-our-site.example",
            "Access-Control-Request-Method": "GET",
        },
    )
    assert response.status_code == 400
