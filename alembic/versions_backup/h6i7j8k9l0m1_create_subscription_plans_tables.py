"""Create subscription plans tables

Revision ID: h6i7j8k9l0m1
Revises: g5h6i7j8k9l0
Create Date: 2025-07-31 02:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'h6i7j8k9l0m1'
down_revision: Union[str, None] = 'g5h6i7j8k9l0'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create subscription_plans table
    op.create_table('subscription_plans',
        sa.Column('id', sa.String(50), nullable=False),
        sa.Column('name', sa.String(100), nullable=False),
        sa.Column('display_name', sa.String(100), nullable=False),
        sa.Column('tier', sa.Enum('FREE', 'ESSENTIAL', 'ADVANCED', 'PREMIUM', name='subscriptiontier'), nullable=False),
        sa.Column('price_monthly', sa.Float(), nullable=True),
        sa.Column('price_yearly', sa.Float(), nullable=True),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('is_active', sa.Boolean(), nullable=True),
        sa.Column('is_popular', sa.Boolean(), nullable=True),
        sa.Column('sort_order', sa.Integer(), nullable=True),
        sa.Column('content_generation_limit', sa.Integer(), nullable=True),
        sa.Column('folder_limit', sa.Integer(), nullable=True),
        sa.Column('share_links_limit', sa.Integer(), nullable=True),
        sa.Column('export_limit', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_subscription_plans_id'), 'subscription_plans', ['id'], unique=False)

    # Create subscription_plan_features table
    op.create_table('subscription_plan_features',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('plan_id', sa.String(50), nullable=False),
        sa.Column('feature_text', sa.String(255), nullable=False),
        sa.Column('sort_order', sa.Integer(), nullable=True),
        sa.Column('is_highlight', sa.Boolean(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.ForeignKeyConstraint(['plan_id'], ['subscription_plans.id'], ),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_subscription_plan_features_id'), 'subscription_plan_features', ['id'], unique=False)
    
    # Insert default subscription plans
    op.execute("""
        INSERT INTO subscription_plans (id, name, display_name, tier, price_monthly, price_yearly, description, is_active, is_popular, sort_order, content_generation_limit, folder_limit, share_links_limit, export_limit)
        VALUES 
        ('free', 'Free', 'Free Plan', 'FREE', 0, 0, 'Perfect for getting started', true, false, 1, 5, 3, 5, 10),
        ('essential', 'Essential', 'Essential Plan', 'ESSENTIAL', 9.99, 99.99, 'Great for regular content creators', true, true, 2, 50, 20, 50, 100),
        ('advanced', 'Advanced', 'Advanced Plan', 'ADVANCED', 19.99, 199.99, 'Perfect for professional content creators', true, false, 3, 200, -1, -1, -1),
        ('premium', 'Premium', 'Premium Plan', 'PREMIUM', 39.99, 399.99, 'Ultimate plan for teams and agencies', true, false, 4, -1, -1, -1, -1)
    """)
    
    # Insert features for Free plan
    op.execute("""
        INSERT INTO subscription_plan_features (plan_id, feature_text, sort_order, is_highlight)
        VALUES 
        ('free', '5 content generations per month', 1, false),
        ('free', 'Basic content types (Blog, Notes)', 2, false),
        ('free', '3 folders maximum', 3, false),
        ('free', '5 share links', 4, false),
        ('free', 'Basic export (TXT)', 5, false)
    """)
    
    # Insert features for Essential plan
    op.execute("""
        INSERT INTO subscription_plan_features (plan_id, feature_text, sort_order, is_highlight)
        VALUES 
        ('essential', '50 content generations per month', 1, true),
        ('essential', 'All content types available', 2, false),
        ('essential', '20 folders maximum', 3, false),
        ('essential', '50 share links', 4, false),
        ('essential', 'All export formats (PDF, DOCX, TXT)', 5, false),
        ('essential', 'Email support', 6, false)
    """)
    
    # Insert features for Advanced plan
    op.execute("""
        INSERT INTO subscription_plan_features (plan_id, feature_text, sort_order, is_highlight)
        VALUES 
        ('advanced', '200 content generations per month', 1, true),
        ('advanced', 'All content types + Custom prompts', 2, true),
        ('advanced', 'Unlimited folders', 3, false),
        ('advanced', 'Unlimited share links', 4, false),
        ('advanced', 'All export formats', 5, false),
        ('advanced', 'Priority support', 6, false),
        ('advanced', 'Custom AI prompts', 7, false),
        ('advanced', 'Bulk operations', 8, false)
    """)
    
    # Insert features for Premium plan
    op.execute("""
        INSERT INTO subscription_plan_features (plan_id, feature_text, sort_order, is_highlight)
        VALUES 
        ('premium', 'Unlimited content generations', 1, true),
        ('premium', 'All features included', 2, true),
        ('premium', 'Unlimited everything', 3, false),
        ('premium', '24/7 priority support', 4, false),
        ('premium', 'API access', 5, false),
        ('premium', 'White-label options', 6, false),
        ('premium', 'Team collaboration', 7, false),
        ('premium', 'Advanced analytics', 8, false)
    """)


def upgrade_with_data() -> None:
    """Upgrade with initial data insertion"""
    upgrade()
    
    # Insert default subscription plans
    op.execute("""
        INSERT INTO subscription_plans (id, name, display_name, tier, price_monthly, price_yearly, description, is_active, is_popular, sort_order, content_generation_limit, folder_limit, share_links_limit, export_limit)
        VALUES 
        ('free', 'Free', 'Free Plan', 'FREE', 0, 0, 'Perfect for getting started', true, false, 1, 5, 3, 5, 10),
        ('essential', 'Essential', 'Essential Plan', 'ESSENTIAL', 9.99, 99.99, 'Great for regular content creators', true, true, 2, 50, 20, 50, 100),
        ('advanced', 'Advanced', 'Advanced Plan', 'ADVANCED', 19.99, 199.99, 'Perfect for professional content creators', true, false, 3, 200, -1, -1, -1),
        ('premium', 'Premium', 'Premium Plan', 'PREMIUM', 39.99, 399.99, 'Ultimate plan for teams and agencies', true, false, 4, -1, -1, -1, -1)
    """)
    
    # Insert features for Free plan
    op.execute("""
        INSERT INTO subscription_plan_features (plan_id, feature_text, sort_order, is_highlight)
        VALUES 
        ('free', '5 content generations per month', 1, false),
        ('free', 'Basic content types (Blog, Notes)', 2, false),
        ('free', '3 folders maximum', 3, false),
        ('free', '5 share links', 4, false),
        ('free', 'Basic export (TXT)', 5, false)
    """)
    
    # Insert features for Essential plan
    op.execute("""
        INSERT INTO subscription_plan_features (plan_id, feature_text, sort_order, is_highlight)
        VALUES 
        ('essential', '50 content generations per month', 1, true),
        ('essential', 'All content types available', 2, false),
        ('essential', '20 folders maximum', 3, false),
        ('essential', '50 share links', 4, false),
        ('essential', 'All export formats (PDF, DOCX, TXT)', 5, false),
        ('essential', 'Email support', 6, false)
    """)
    
    # Insert features for Advanced plan
    op.execute("""
        INSERT INTO subscription_plan_features (plan_id, feature_text, sort_order, is_highlight)
        VALUES 
        ('advanced', '200 content generations per month', 1, true),
        ('advanced', 'All content types + Custom prompts', 2, true),
        ('advanced', 'Unlimited folders', 3, false),
        ('advanced', 'Unlimited share links', 4, false),
        ('advanced', 'All export formats', 5, false),
        ('advanced', 'Priority support', 6, false),
        ('advanced', 'Custom AI prompts', 7, false),
        ('advanced', 'Bulk operations', 8, false)
    """)
    
    # Insert features for Premium plan
    op.execute("""
        INSERT INTO subscription_plan_features (plan_id, feature_text, sort_order, is_highlight)
        VALUES 
        ('premium', 'Unlimited content generations', 1, true),
        ('premium', 'All features included', 2, true),
        ('premium', 'Unlimited everything', 3, false),
        ('premium', '24/7 priority support', 4, false),
        ('premium', 'API access', 5, false),
        ('premium', 'White-label options', 6, false),
        ('premium', 'Team collaboration', 7, false),
        ('premium', 'Advanced analytics', 8, false)
    """)


def downgrade() -> None:
    op.drop_index(op.f('ix_subscription_plan_features_id'), table_name='subscription_plan_features')
    op.drop_table('subscription_plan_features')
    op.drop_index(op.f('ix_subscription_plans_id'), table_name='subscription_plans')
    op.drop_table('subscription_plans')