"""Add current_version column to contents table

Revision ID: 01a42afaddbc
Revises: 75562641dc5c
Create Date: 2025-07-30 08:41:41.774933

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '01a42afaddbc'
down_revision: Union[str, None] = '75562641dc5c'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Add current_version column to contents table
    op.add_column('contents', sa.Column('current_version', sa.Integer(), server_default='1', nullable=True))


def downgrade() -> None:
    # Remove current_version column from contents table
    op.drop_column('contents', 'current_version')
