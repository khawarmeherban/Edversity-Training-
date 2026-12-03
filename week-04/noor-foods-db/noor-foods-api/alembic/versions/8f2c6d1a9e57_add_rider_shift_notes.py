"""add notes to rider_shifts

Revision ID: 8f2c6d1a9e57
Revises: 3b1e9a7c2d40
"""
from typing import Sequence

from alembic import op
import sqlalchemy as sa

revision: str = "8f2c6d1a9e57"
down_revision: str | None = "3b1e9a7c2d40"
branch_labels: Sequence[str] | None = None
depends_on: Sequence[str] | None = None


def upgrade() -> None:
    op.add_column(
        "rider_shifts", sa.Column("notes", sa.Text(), nullable=True)
    )


def downgrade() -> None:
    op.drop_column("rider_shifts", "notes")
