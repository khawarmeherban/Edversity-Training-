"""add stock_deliveries table

Revision ID: 54855aad18f4
Revises: d4a7b0e3c612
"""
from typing import Sequence

from alembic import op
import sqlalchemy as sa

revision: str = "54855aad18f4"
down_revision: str | None = "d4a7b0e3c612"
branch_labels: Sequence[str] | None = None
depends_on: Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "stock_deliveries",
        sa.Column("delivery_id", sa.Integer(), nullable=False),
        sa.Column("supplier_id", sa.Integer(), nullable=False),
        sa.Column("product_id", sa.Integer(), nullable=False),
        sa.Column("quantity", sa.Integer(), nullable=False),
        sa.Column("unit_cost", sa.Numeric(precision=10, scale=2), nullable=False),
        sa.Column("invoice_number", sa.Text(), nullable=False),
        sa.Column(
            "received_at",
            sa.DateTime(timezone=True),
            nullable=False,
        ),
        sa.CheckConstraint("quantity > 0"),
        sa.CheckConstraint("unit_cost > 0"),
        sa.ForeignKeyConstraint(
            ["product_id"], ["products.product_id"]
        ),
        sa.ForeignKeyConstraint(
            ["supplier_id"], ["suppliers.supplier_id"]
        ),
        sa.PrimaryKeyConstraint("delivery_id"),
        sa.UniqueConstraint("invoice_number"),
    )
    op.create_index(
        "ix_stock_deliveries_product_id",
        "stock_deliveries",
        ["product_id"],
        unique=False,
    )


def downgrade() -> None:
    op.drop_index(
        "ix_stock_deliveries_product_id", table_name="stock_deliveries"
    )
    op.drop_table("stock_deliveries")
