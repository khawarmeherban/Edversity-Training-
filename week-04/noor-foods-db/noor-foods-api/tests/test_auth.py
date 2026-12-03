from fastapi.testclient import TestClient
from pydantic import SecretStr

from noor_foods_api import config
from noor_foods_api.routers import auth

REGISTRATION_HEADERS = {
    "X-Registration-Key": "test-only-registration-key-with-at-least-32-bytes"
}


def test_register_login_and_read_current_user(client: TestClient):
    registration = client.post(
        "/auth/register",
        json={
            "email": "ayesha@noorfoods.example",
            "password": "chai-and-code",
        },
        headers=REGISTRATION_HEADERS,
    )
    assert registration.status_code == 201
    user = registration.json()
    assert user["email"] == "ayesha@noorfoods.example"
    assert "password" not in user
    assert "hashed_password" not in user

    token_response = client.post(
        "/auth/token",
        data={
            "username": "ayesha@noorfoods.example",
            "password": "chai-and-code",
        },
    )
    assert token_response.status_code == 200
    token = token_response.json()["access_token"]

    me = client.get("/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me.status_code == 200
    assert me.json()["email"] == "ayesha@noorfoods.example"


def test_wrong_password_is_unauthorized(client: TestClient):
    client.post(
        "/auth/register",
        json={
            "email": "ayesha@noorfoods.example",
            "password": "chai-and-code",
        },
        headers=REGISTRATION_HEADERS,
    )
    response = client.post(
        "/auth/token",
        data={
            "username": "ayesha@noorfoods.example",
            "password": "incorrect",
        },
    )
    assert response.status_code == 401
    assert response.json() == {"detail": "Incorrect email or password."}


def test_registration_requires_a_valid_key(client: TestClient):
    response = client.post(
        "/auth/register",
        json={
            "email": "unauthorized@noorfoods.example",
            "password": "chai-and-code",
        },
    )
    assert response.status_code == 403
    assert response.json() == {
        "detail": "A valid staff registration key is required."
    }


def test_registration_is_disabled_for_a_blank_key(
    client: TestClient,
    monkeypatch,
):
    settings = config.Settings(
        database_url="postgresql://test:test@localhost/test",
        jwt_secret_key=SecretStr(
            "test-only-signing-key-with-at-least-32-bytes"
        ),
        staff_registration_key=SecretStr(""),
    )
    monkeypatch.setattr(auth, "get_settings", lambda: settings)

    response = client.post(
        "/auth/register",
        json={
            "email": "disabled@noorfoods.example",
            "password": "chai-and-code",
        },
        headers=REGISTRATION_HEADERS,
    )

    assert response.status_code == 503
    assert response.json() == {"detail": "Staff registration is disabled."}


def test_write_endpoints_require_a_token(public_client: TestClient):
    response = public_client.post(
        "/products",
        json={
            "sku": "RIC-002",
            "name": "Brown rice",
            "category_id": 1,
            "supplier_id": 1,
            "unit_price": "10.00",
        },
    )
    assert response.status_code == 401
