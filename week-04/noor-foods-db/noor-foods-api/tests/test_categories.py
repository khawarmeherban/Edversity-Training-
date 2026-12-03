from fastapi.testclient import TestClient


def test_get_category(client: TestClient, shop: dict[str, int]):
    response = client.get(f"/categories/{shop['category_id']}")
    assert response.status_code == 200
    assert response.json() == {
        "category_id": shop["category_id"],
        "name": "Rice",
    }


def test_get_category_not_found(client: TestClient):
    response = client.get("/categories/99")
    assert response.status_code == 404
    assert response.json() == {"detail": "Category not found"}


def test_get_category_requires_integer_id(client: TestClient):
    response = client.get("/categories/tea")
    assert response.status_code == 422
