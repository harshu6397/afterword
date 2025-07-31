"""Add soft delete fields to Content, ContentFolder, and ShareLink tables

Revision ID: f4g5h6i7j8k9
Revises: e3f4g5h6i7j8
Create Date: 2025-07-30 15:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'f4g5h6i7j8k9'
down_revision: Union[str, None] = 'e3f4g5h6i7j8'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Add soft delete fields to contents table
    op.add_column('contents', sa.Column('is_deleted', sa.Boolean(), nullable=False, server_default='0'))
    op.add_column('contents', sa.Column('deleted_at', sa.DateTime(timezone=True), nullable=True))
    op.add_column('contents', sa.Column('deleted_by', sa.Integer(), nullable=True))
    op.create_foreign_key('fk_contents_deleted_by', 'contents', 'users', ['deleted_by'], ['id'])
    
    # Add soft delete fields to content_folders table
    op.add_column('content_folders', sa.Column('is_deleted', sa.Boolean(), nullable=False, server_default='0'))
    op.add_column('content_folders', sa.Column('deleted_at', sa.DateTime(timezone=True), nullable=True))
    op.add_column('content_folders', sa.Column('deleted_by', sa.Integer(), nullable=True))
    op.create_foreign_key('fk_content_folders_deleted_by', 'content_folders', 'users', ['deleted_by'], ['id'])
    
    # Add soft delete fields to share_links table
    op.add_column('share_links', sa.Column('is_deleted', sa.Boolean(), nullable=False, server_default='0'))
    op.add_column('share_links', sa.Column('deleted_at', sa.DateTime(timezone=True), nullable=True))
    op.add_column('share_links', sa.Column('deleted_by', sa.Integer(), nullable=True))
    op.create_foreign_key('fk_share_links_deleted_by', 'share_links', 'users', ['deleted_by'], ['id'])


def downgrade() -> None:
    # Remove soft delete fields from share_links table
    op.drop_constraint('fk_share_links_deleted_by', 'share_links', type_='foreignkey')
    op.drop_column('share_links', 'deleted_by')
    op.drop_column('share_links', 'deleted_at')
    op.drop_column('share_links', 'is_deleted')
    
    # Remove soft delete fields from content_folders table
    op.drop_constraint('fk_content_folders_deleted_by', 'content_folders', type_='foreignkey')
    op.drop_column('content_folders', 'deleted_by')
    op.drop_column('content_folders', 'deleted_at')
    op.drop_column('content_folders', 'is_deleted')
    
    # Remove soft delete fields from contents table
    op.drop_constraint('fk_contents_deleted_by', 'contents', type_='foreignkey')
    op.drop_column('contents', 'deleted_by')
    op.drop_column('contents', 'deleted_at')
    op.drop_column('contents', 'is_deleted')