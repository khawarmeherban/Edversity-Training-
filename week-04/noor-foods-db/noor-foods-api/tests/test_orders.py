from fastapi.testclient import TestClient


def place_order(
    client: TestClient,
    shop: dict[str, int],
    quantity: int,
    headers: dict[str, str],
):
    return client.post(
        f"/customers/{shop['customer_id']}/orders",
        json={
            "items": [{"product_id": shop["product_id"], "quantity": quantity}]
        },
        headers=headers,
    )


def test_place_order(
    client: TestClient,
    shop: dict[str, int],
    auth_headers: dict[str, str],
):
    response = place_order(client, shop, quantity=2, headers=auth_headers)
    assert response.status_code == 201
    order = response.json()
    assert order["status"] == "pending"
    assert order["customer_name"] == "Waqas Farooq"
    assert order["items_total"] == "4900.00"
    assert (
        client.get(f"/products/{shop['product_id']}").json()["stock_quantity"]
        == 8
    )


def test_not_enough_stock(
    client: TestClient,
    shop: dict[str, int],
    auth_headers: dict[str, str],
):
    response = place_order(client, shop, quantity=11, headers=auth_headers)
    assert response.status_code == 409
    assert response.json() == {
        "detail": "Only 10 of Sunehri sella basmati rice 5 kg left"
    }
    assert client.get("/orders").json() == []
    assert (
        client.get(f"/products/{shop['product_id']}").json()["stock_quantity"]
        == 10
    )


def test_failed_multi_item_order_rolls_back_earlier_stock_changes(
    client: TestClient,
    shop: dict[str, int],
    auth_headers: dict[str, str],
):
    response = client.post(
        f"/customers/{shop['customer_id']}/orders",
        json={
            "items": [
                {"product_id": shop["product_id"], "quantity": 3},
                {"product_id": 9999, "quantity": 1},
            ]
        },
        headers=auth_headers,
    )

    assert response.status_code == 409
    assert response.json() == {"detail": "Product 9999 is not for sale"}
    assert client.get("/orders").json() == []
    assert (
        client.get(f"/products/{shop['product_id']}").json()["stock_quantity"]
        == 10
    )


def test_unknown_customer(
    client: TestClient,
    shop: dict[str, int],
    auth_headers: dict[str, str],
):
    response = client.post(
        "/customers/9999/orders",
        json={"items": [{"product_id": shop["product_id"], "quantity": 1}]},
        headers=auth_headers,
    )
    assert response.status_code == 404
    assert response.json() == {"detail": "Customer not found"}


def test_list_orders_filter_by_status(
    client: TestClient,
    shop: dict[str, int],
    auth_headers: dict[str, str],
):
    first = place_order(client, shop, quantity=1, headers=auth_headers).json()
    place_order(client, shop, quantity=1, headers=auth_headers)
    client.patch(
        f"/orders/{first['order_id']}",
        json={"status": "delivered"},
        headers=auth_headers,
    )

    response = client.get("/orders", params={"status": "delivered"})
    assert response.status_code == 200
    assert [order["order_id"] for order in response.json()] == [
        first["order_id"]
    ]


def test_order_list_supports_keyset_pagination(
    client: TestClient,
    shop: dict[str, int],
    auth_headers: dict[str, str],
):
    first = place_order(client, shop, quantity=1, headers=auth_headers).json()
    second = place_order(client, shop, quantity=1, headers=auth_headers).json()

    first_page = client.get("/orders", params={"limit": 1})
    assert [order["order_id"] for order in first_page.json()] == [
        second["order_id"]
    ]

    next_page = client.get(
        "/orders",
        params={"before_order_id": second["order_id"], "limit": 10},
    )
    assert [order["order_id"] for order in next_page.json()] == [
        first["order_id"]
    ]


def test_delivered_order_gets_a_delivery_time(
    client: TestClient,
    shop: dict[str, int],
    auth_headers: dict[str, str],
):
    order = place_order(client, shop, quantity=1, headers=auth_headers).json()
    response = client.patch(
        f"/orders/{order['order_id']}",
        json={"status": "delivered"},
        headers=auth_headers,
    )
    assert response.status_code == 200
    assert response.json()["delivered_at"] is not None


def test_discontinued_product_cannot_be_ordered(
    client: TestClient,
    shop: dict[str, int],
    auth_headers: dict[str, str],
):
    client.patch(
        f"/products/{shop['product_id']}",
        json={"is_discontinued": True},
        headers=auth_headers,
    )
    response = place_order(client, shop, quantity=1, headers=auth_headers)
    assert response.status_code == 409
    assert response.json() == {
        "detail": f"Product {shop['product_id']} is not for sale"
    }
