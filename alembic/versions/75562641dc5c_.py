"""empty message

Revision ID: 75562641dc5c
Revises: b8f4c3e9d1a2
Create Date: 2025-07-30 08:41:19.140312

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '75562641dc5c'
down_revision: Union[str, None] = 'b8f4c3e9d1a2'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    pass


def downgrade() -> None:
    pass
