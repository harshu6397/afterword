"""Update ContentType enum values to uppercase

Revision ID: a8914dc2c777
Revises: 01a42afaddbc
Create Date: 2025-07-30 09:03:24.889600

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'a8914dc2c777'
down_revision: Union[str, None] = '01a42afaddbc'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Update existing data to uppercase
    op.execute("UPDATE contents SET content_type = 'BLOG' WHERE content_type = 'blog'")
    op.execute("UPDATE contents SET content_type = 'NOTES' WHERE content_type = 'notes'") 
    op.execute("UPDATE contents SET content_type = 'ARTICLE' WHERE content_type = 'article'")
    op.execute("UPDATE contents SET content_type = 'TRANSLATION' WHERE content_type = 'translation'")
    
    op.execute("UPDATE usage_logs SET content_type = 'BLOG' WHERE content_type = 'blog'")
    op.execute("UPDATE usage_logs SET content_type = 'NOTES' WHERE content_type = 'notes'")
    op.execute("UPDATE usage_logs SET content_type = 'ARTICLE' WHERE content_type = 'article'")
    op.execute("UPDATE usage_logs SET content_type = 'TRANSLATION' WHERE content_type = 'translation'")
    
    # Recreate the enum with uppercase values
    op.execute("ALTER TABLE contents MODIFY COLUMN content_type ENUM('BLOG', 'NOTES', 'ARTICLE', 'TRANSLATION') NOT NULL")
    op.execute("ALTER TABLE usage_logs MODIFY COLUMN content_type ENUM('BLOG', 'NOTES', 'ARTICLE', 'TRANSLATION')")


def downgrade() -> None:
    # Revert data to lowercase
    op.execute("UPDATE contents SET content_type = 'blog' WHERE content_type = 'BLOG'")
    op.execute("UPDATE contents SET content_type = 'notes' WHERE content_type = 'NOTES'")
    op.execute("UPDATE contents SET content_type = 'article' WHERE content_type = 'ARTICLE'") 
    op.execute("UPDATE contents SET content_type = 'translation' WHERE content_type = 'TRANSLATION'")
    
    op.execute("UPDATE usage_logs SET content_type = 'blog' WHERE content_type = 'BLOG'")
    op.execute("UPDATE usage_logs SET content_type = 'notes' WHERE content_type = 'NOTES'")
    op.execute("UPDATE usage_logs SET content_type = 'article' WHERE content_type = 'ARTICLE'")
    op.execute("UPDATE usage_logs SET content_type = 'translation' WHERE content_type = 'TRANSLATION'")
    
    # Revert enum to lowercase values
    op.execute("ALTER TABLE contents MODIFY COLUMN content_type ENUM('blog', 'notes', 'article', 'translation') NOT NULL")
    op.execute("ALTER TABLE usage_logs MODIFY COLUMN content_type ENUM('blog', 'notes', 'article', 'translation')")
