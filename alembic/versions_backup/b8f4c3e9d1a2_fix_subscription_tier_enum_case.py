"""fix_subscription_tier_enum_case

Revision ID: b8f4c3e9d1a2
Revises: a5d3aee7aa14
Create Date: 2025-07-29 23:15:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'b8f4c3e9d1a2'
down_revision: Union[str, None] = 'a5d3aee7aa14'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Fix SubscriptionTier enum values to uppercase for MySQL
    # First update existing data to uppercase
    op.execute("UPDATE users SET subscription_tier = 'FREE' WHERE subscription_tier = 'free'")
    op.execute("UPDATE users SET subscription_tier = 'ESSENTIAL' WHERE subscription_tier = 'essential'")
    op.execute("UPDATE users SET subscription_tier = 'ADVANCED' WHERE subscription_tier = 'advanced'")
    op.execute("UPDATE users SET subscription_tier = 'PREMIUM' WHERE subscription_tier = 'premium'")
    
    # Update user_subscriptions table if it exists
    op.execute("UPDATE user_subscriptions SET tier = 'FREE' WHERE tier = 'free'")
    op.execute("UPDATE user_subscriptions SET tier = 'ESSENTIAL' WHERE tier = 'essential'")
    op.execute("UPDATE user_subscriptions SET tier = 'ADVANCED' WHERE tier = 'advanced'")
    op.execute("UPDATE user_subscriptions SET tier = 'PREMIUM' WHERE tier = 'premium'")
    
    # Then modify the columns to have the new enum values
    op.execute("ALTER TABLE users MODIFY COLUMN subscription_tier ENUM('FREE', 'ESSENTIAL', 'ADVANCED', 'PREMIUM') DEFAULT 'FREE'")
    op.execute("ALTER TABLE user_subscriptions MODIFY COLUMN tier ENUM('FREE', 'ESSENTIAL', 'ADVANCED', 'PREMIUM')")


def downgrade() -> None:
    # Revert SubscriptionTier enum values to lowercase for MySQL
    # First update existing data to lowercase
    op.execute("UPDATE users SET subscription_tier = 'free' WHERE subscription_tier = 'FREE'")
    op.execute("UPDATE users SET subscription_tier = 'essential' WHERE subscription_tier = 'ESSENTIAL'")
    op.execute("UPDATE users SET subscription_tier = 'advanced' WHERE subscription_tier = 'ADVANCED'")
    op.execute("UPDATE users SET subscription_tier = 'premium' WHERE subscription_tier = 'PREMIUM'")
    
    # Update user_subscriptions table if it exists
    op.execute("UPDATE user_subscriptions SET tier = 'free' WHERE tier = 'FREE'")
    op.execute("UPDATE user_subscriptions SET tier = 'essential' WHERE tier = 'ESSENTIAL'")
    op.execute("UPDATE user_subscriptions SET tier = 'advanced' WHERE tier = 'ADVANCED'")
    op.execute("UPDATE user_subscriptions SET tier = 'premium' WHERE tier = 'PREMIUM'")
    
    # Then modify the columns to have the old enum values
    op.execute("ALTER TABLE users MODIFY COLUMN subscription_tier ENUM('free', 'essential', 'advanced', 'premium') DEFAULT 'free'")
    op.execute("ALTER TABLE user_subscriptions MODIFY COLUMN tier ENUM('free', 'essential', 'advanced', 'premium')")