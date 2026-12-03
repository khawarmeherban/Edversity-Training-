"""limit rider_shifts notes to 200 characters

Revision ID: d4a7b0e3c612
Revises: 8f2c6d1a9e57
"""
from typing import Sequence

from alembic import op
import sqlalchemy as sa
import sqlmodel

revision: str = "d4a7b0e3c612"
down_revision: str | None = "8f2c6d1a9e57"
branch_labels: Sequence[str] | None = None
depends_on: Sequence[str] | None = None


def upgrade() -> None:
    op.alter_column(
        "rider_shifts",
        "notes",
        existing_type=sa.Text(),
        type_=sqlmodel.sql.sqltypes.AutoString(length=200),
        existing_nullable=True,
    )


def downgrade() -> None:
    op.alter_column(
        "rider_shifts",
        "notes",
        existing_type=sqlmodel.sql.sqltypes.AutoString(length=200),
        type_=sa.Text(),
        existing_nullable=True,
    )
