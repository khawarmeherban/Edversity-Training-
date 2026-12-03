from decimal import Decimal
from typing import Annotated, Any

from fastapi import APIRouter, Query, Response, status

from .. import crud
from ..dependencies import CurrentUserDep, ProductDep, SessionDep
from ..models import (
    LowStockProduct,
    ProductCreate,
    ProductRead,
    ProductUpdate,
    StockDeliveryCreate,
    StockDeliveryRead,
)

router = APIRouter(prefix="/products", tags=["products"])


@router.get("", response_model=list[ProductRead])
def list_products(
    session: SessionDep,
    category_id: int | None = None,
    search: str | None = None,
    in_stock: bool | None = None,
    max_price: Decimal | None = None,
    limit: Annotated[int, Query(ge=1, le=100)] = 20,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> Any:
    return crud.list_products(
        session,
        category_id=category_id,
        search=search,
        in_stock=in_stock,
        max_price=max_price,
        limit=limit,
        offset=offset,
    )


@router.get("/low-stock", response_model=list[LowStockProduct])
def list_low_stock(
    session: SessionDep,
    below: Annotated[int, Query(ge=1)] = 30,
) -> list[LowStockProduct]:
    products = crud.list_low_stock(session, below=below)
    results = []
    for product in products:
        if product.product_id is None:
            raise RuntimeError("A persisted low-stock product must have an ID.")
        results.append(
            LowStockProduct(
                product_id=product.product_id,
                name=product.name,
                stock_quantity=product.stock_quantity,
                supplier_name=product.supplier.name,
                supplier_phone=product.supplier.phone,
            )
        )
    return results


@router.get("/{product_id}", response_model=ProductRead)
def get_product(product: ProductDep) -> Any:
    return product


@router.post(
    "", response_model=ProductRead, status_code=status.HTTP_201_CREATED
)
def create_product(
    payload: ProductCreate,
    session: SessionDep,
    _current_user: CurrentUserDep,
) -> Any:
    return crud.create_product(session, payload)


@router.patch("/{product_id}", response_model=ProductRead)
def update_product(
    product: ProductDep,
    payload: ProductUpdate,
    session: SessionDep,
    _current_user: CurrentUserDep,
) -> Any:
    return crud.update_product(session, product, payload)


@router.delete("/{product_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_product(
    product: ProductDep,
    session: SessionDep,
    _current_user: CurrentUserDep,
) -> Response:
    crud.delete_product(session, product)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post(
    "/{product_id}/deliveries",
    response_model=StockDeliveryRead,
    status_code=status.HTTP_201_CREATED,
)
def create_delivery(
    product: ProductDep,
    payload: StockDeliveryCreate,
    session: SessionDep,
    _current_user: CurrentUserDep,
) -> Any:
    return crud.create_delivery(session, product, payload)
