"""update_userrole_enum_to_uppercase

Revision ID: a5d3aee7aa14
Revises: 1e012127915a
Create Date: 2025-07-29 23:08:08.383808

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'a5d3aee7aa14'
down_revision: Union[str, None] = '1e012127915a'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Fix UserRole enum values to uppercase for MySQL
    # First update existing data to uppercase
    op.execute("UPDATE users SET role = 'USER' WHERE role = 'user'")
    op.execute("UPDATE users SET role = 'ADMIN' WHERE role = 'admin'") 
    op.execute("UPDATE users SET role = 'PREMIUM' WHERE role = 'premium'")
    
    # Then modify the column to have the new enum values
    op.execute("ALTER TABLE users MODIFY COLUMN role ENUM('ADMIN', 'USER', 'PREMIUM') DEFAULT 'USER'")


def downgrade() -> None:
    # Revert UserRole enum values to lowercase for MySQL
    # First update existing data to lowercase
    op.execute("UPDATE users SET role = 'user' WHERE role = 'USER'")
    op.execute("UPDATE users SET role = 'admin' WHERE role = 'ADMIN'")
    op.execute("UPDATE users SET role = 'premium' WHERE role = 'PREMIUM'")
    
    # Then modify the column to have the old enum values
    op.execute("ALTER TABLE users MODIFY COLUMN role ENUM('admin', 'user', 'premium') DEFAULT 'user'")
