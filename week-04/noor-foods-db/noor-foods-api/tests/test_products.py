from fastapi.testclient import TestClient
from sqlmodel import Session

from noor_foods_api.models import Product


def new_product(shop: dict[str, int], sku: str = "RIC-002") -> dict:
    return {
        "sku": sku,
        "name": "Sunehri brown basmati rice 1 kg",
        "category_id": shop["category_id"],
        "supplier_id": shop["supplier_id"],
        "unit_price": "640.00",
        "stock_quantity": 25,
    }


def test_list_products(client: TestClient, shop: dict[str, int]):
    response = client.get("/products")
    assert response.status_code == 200
    assert [product["sku"] for product in response.json()] == ["RIC-001"]


def test_product_search_filters_and_paging(
    client: TestClient,
    shop: dict[str, int],
    auth_headers: dict[str, str],
):
    create_response = client.post(
        "/products", json=new_product(shop), headers=auth_headers
    )
    assert create_response.status_code == 201
    response = client.get(
        "/products",
        params={
            "category_id": shop["category_id"],
            "search": "BROWN",
            "in_stock": "true",
            "max_price": "700.00",
            "limit": 1,
        },
    )
    assert response.status_code == 200
    assert [product["sku"] for product in response.json()] == ["RIC-002"]


def test_low_stock_lists_active_products_in_stock_order_with_supplier(
    client: TestClient,
    session: Session,
    shop: dict[str, int],
):
    session.add(
        Product(
            sku="RIC-003",
            name="Low stock rice",
            category_id=shop["category_id"],
            supplier_id=shop["supplier_id"],
            unit_price="500.00",
            stock_quantity=4,
        )
    )
    session.add(
        Product(
            sku="RIC-004",
            name="Discontinued rice",
            category_id=shop["category_id"],
            supplier_id=shop["supplier_id"],
            unit_price="500.00",
            stock_quantity=1,
            is_discontinued=True,
        )
    )
    session.commit()

    response = client.get("/products/low-stock")

    assert response.status_code == 200
    products = response.json()
    assert [
        (product["name"], product["stock_quantity"]) for product in products
    ] == [
        ("Low stock rice", 4),
        ("Sunehri sella basmati rice 5 kg", 10),
    ]
    assert all(
        product["supplier_name"] == "Indus Rice Mills"
        and product["supplier_phone"] == "021-111-0001"
        for product in products
    )
    assert set(products[0]) == {
        "product_id",
        "name",
        "stock_quantity",
        "supplier_name",
        "supplier_phone",
    }
    assert client.get("/products/low-stock?below=5").json() == products[:1]
    assert client.get("/products/low-stock?below=0").status_code == 422


def test_get_product_not_found(client: TestClient):
    response = client.get("/products/9999")
    assert response.status_code == 404
    assert response.json() == {"detail": "Product not found"}


def test_create_product(
    client: TestClient,
    shop: dict[str, int],
    auth_headers: dict[str, str],
):
    response = client.post(
        "/products", json=new_product(shop), headers=auth_headers
    )
    assert response.status_code == 201
    body = response.json()
    assert body["sku"] == "RIC-002"
    assert body["unit_price"] == "640.00"
    assert body["stock_quantity"] == 25


def test_product_image_url_is_returned_and_stored(
    client: TestClient,
    shop: dict[str, int],
    auth_headers: dict[str, str],
):
    image_url = "https://images.unsplash.com/photo-1586201375761-83865001e31c"
    payload = new_product(shop)
    payload["image_url"] = image_url

    response = client.post("/products", json=payload, headers=auth_headers)

    assert response.status_code == 201
    product_id = response.json()["product_id"]
    assert response.json()["image_url"] == image_url
    assert (
        client.get(f"/products/{product_id}").json()["image_url"] == image_url
    )


def test_duplicate_sku_is_a_conflict(
    client: TestClient,
    shop: dict[str, int],
    auth_headers: dict[str, str],
):
    response = client.post(
        "/products",
        json=new_product(shop, sku="RIC-001"),
        headers=auth_headers,
    )
    assert response.status_code == 409


def test_update_product_preserves_unsent_fields(
    client: TestClient,
    shop: dict[str, int],
    auth_headers: dict[str, str],
):
    response = client.patch(
        f"/products/{shop['product_id']}",
        json={"unit_price": "2550.00"},
        headers=auth_headers,
    )
    assert response.status_code == 200
    assert response.json()["unit_price"] == "2550.00"
    assert response.json()["stock_quantity"] == 10


def test_delete_product(
    client: TestClient,
    shop: dict[str, int],
    auth_headers: dict[str, str],
):
    response = client.delete(
        f"/products/{shop['product_id']}", headers=auth_headers
    )
    assert response.status_code == 204
    assert client.get(f"/products/{shop['product_id']}").status_code == 404


def test_cannot_delete_a_product_that_was_ordered(
    client: TestClient,
    shop: dict[str, int],
    auth_headers: dict[str, str],
):
    client.post(
        f"/customers/{shop['customer_id']}/orders",
        json={"items": [{"product_id": shop["product_id"], "quantity": 1}]},
        headers=auth_headers,
    )
    response = client.delete(
        f"/products/{shop['product_id']}", headers=auth_headers
    )
    assert response.status_code == 409


def test_delivery_adds_stock(
    client: TestClient,
    shop: dict[str, int],
    auth_headers: dict[str, str],
):
    delivery = {
        "supplier_id": shop["supplier_id"],
        "quantity": 50,
        "unit_cost": "2100.00",
        "invoice_number": "INV-1001",
    }
    response = client.post(
        f"/products/{shop['product_id']}/deliveries",
        json=delivery,
        headers=auth_headers,
    )
    assert response.status_code == 201
    product = client.get(f"/products/{shop['product_id']}").json()
    assert product["stock_quantity"] == 60


def test_duplicate_delivery_invoice_is_a_conflict_and_does_not_add_stock_twice(
    client: TestClient,
    session: Session,
    shop: dict[str, int],
    auth_headers: dict[str, str],
):
    delivery = {
        "supplier_id": shop["supplier_id"],
        "quantity": 50,
        "unit_cost": "2100.00",
        "invoice_number": "INV-2001",
    }
    first = client.post(
        f"/products/{shop['product_id']}/deliveries",
        json=delivery,
        headers=auth_headers,
    )
    duplicate = client.post(
        f"/products/{shop['product_id']}/deliveries",
        json=delivery,
        headers=auth_headers,
    )

    assert first.status_code == 201
    assert duplicate.status_code == 409
    session.rollback()
    assert (
        client.get(f"/products/{shop['product_id']}").json()["stock_quantity"]
        == 60
    )


def test_health(client: TestClient):
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "healthy"}
