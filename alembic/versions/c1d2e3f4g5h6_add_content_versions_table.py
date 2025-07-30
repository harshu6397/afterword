"""Add content_versions table

Revision ID: c1d2e3f4g5h6
Revises: 01a42afaddbc
Create Date: 2025-07-30 10:25:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'c1d2e3f4g5h6'
down_revision: Union[str, None] = 'a8914dc2c777'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create content_versions table
    op.create_table('content_versions',
        sa.Column('id', sa.Integer(), primary_key=True, index=True),
        sa.Column('content_id', sa.Integer(), sa.ForeignKey('contents.id'), nullable=False),
        sa.Column('version_number', sa.Integer(), nullable=False),
        sa.Column('title', sa.String(500), nullable=False),
        sa.Column('generated_content', sa.Text(), nullable=True),
        sa.Column('content_metadata', sa.Text(), nullable=True),
        sa.Column('word_count', sa.Integer(), nullable=True),
        sa.Column('change_description', sa.String(1000), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )


def downgrade() -> None:
    # Drop content_versions table
    op.drop_table('content_versions')