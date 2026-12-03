"""add product image URLs

Revision ID: b5b77dde62e2
Revises: ff867fbb354f
Create Date: 2026-11-30 14:35:13.402961

"""

from typing import Sequence, Union

import sqlalchemy as sa

from alembic import op

revision: str = "b5b77dde62e2"
down_revision: Union[str, Sequence[str], None] = "ff867fbb354f"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("products", sa.Column("image_url", sa.Text(), nullable=True))
    op.execute(
        """
        UPDATE products
        SET image_url = CASE category_id
            WHEN 1 THEN 'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=900&q=85'
            WHEN 2 THEN 'https://images.unsplash.com/photo-1627485937980-221c88ac04f9?auto=format&fit=crop&w=900&q=85'
            WHEN 3 THEN 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&w=900&q=85'
            WHEN 4 THEN 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=900&q=85'
            WHEN 5 THEN 'https://images.unsplash.com/photo-1518977676601-b53f82aba655?auto=format&fit=crop&w=900&q=85'
            WHEN 6 THEN 'https://images.unsplash.com/photo-1544787219-7f47ccb76574?auto=format&fit=crop&w=900&q=85'
            WHEN 7 THEN 'https://images.unsplash.com/photo-1563636619-e9143da7973b?auto=format&fit=crop&w=900&q=85'
            WHEN 8 THEN 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&w=900&q=85'
            WHEN 9 THEN 'https://images.unsplash.com/photo-1544145945-f90425340c7e?auto=format&fit=crop&w=900&q=85'
            WHEN 10 THEN 'https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=900&q=85'
            WHEN 11 THEN 'https://images.unsplash.com/photo-1488477181946-6428a0291777?auto=format&fit=crop&w=900&q=85'
        END
        """
    )


def downgrade() -> None:
    op.drop_column("products", "image_url")
