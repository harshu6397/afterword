"""Add content folders and update versioning system

Revision ID: d2e3f4g5h6i7
Revises: c1d2e3f4g5h6
Create Date: 2025-07-30 10:30:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'd2e3f4g5h6i7'
down_revision: Union[str, None] = 'c1d2e3f4g5h6'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create content_folders table
    op.create_table('content_folders',
        sa.Column('id', sa.Integer(), primary_key=True, index=True),
        sa.Column('user_id', sa.Integer(), sa.ForeignKey('users.id'), nullable=False),
        sa.Column('folder_name', sa.String(500), nullable=False),
        sa.Column('youtube_url', sa.String(1000), nullable=False),
        sa.Column('content_type', sa.Enum('BLOG', 'NOTES', 'ARTICLE', 'TRANSLATION', name='contenttype'), nullable=False),
        sa.Column('video_title', sa.String(500), nullable=True),
        sa.Column('total_versions', sa.Integer(), default=0),
        sa.Column('last_generated_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now()),
    )
    
    # Add folder_id and version_number columns to contents table
    op.add_column('contents', sa.Column('folder_id', sa.Integer(), sa.ForeignKey('content_folders.id'), nullable=True))
    op.add_column('contents', sa.Column('version_number', sa.Integer(), default=1))


def downgrade() -> None:
    # Remove columns from contents table
    op.drop_column('contents', 'version_number')
    op.drop_column('contents', 'folder_id')
    
    # Drop content_folders table
    op.drop_table('content_folders')