"""add rider_shifts table

Revision ID: 3b1e9a7c2d40
Revises:
"""
from typing import Sequence

from alembic import op
import sqlalchemy as sa

revision: str = "3b1e9a7c2d40"
down_revision: str | None = None
branch_labels: Sequence[str] | None = None
depends_on: Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "rider_shifts",
        sa.Column("shift_id", sa.Integer(), nullable=False),
        sa.Column("rider_id", sa.Integer(), nullable=False),
        sa.Column("shift_date", sa.Date(), nullable=False),
        sa.Column("starts_at", sa.Time(), nullable=False),
        sa.Column("ends_at", sa.Time(), nullable=False),
        sa.ForeignKeyConstraint(["rider_id"], ["riders.rider_id"]),
        sa.PrimaryKeyConstraint("shift_id"),
    )


def downgrade() -> None:
    op.drop_table("rider_shifts")
