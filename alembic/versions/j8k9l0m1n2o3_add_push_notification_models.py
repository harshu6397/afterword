"""add push notification models

Revision ID: j8k9l0m1n2o3
Revises: i7j8k9l0m1n2
Create Date: 2024-08-01 12:00:00.000000

"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import mysql

# revision identifiers, used by Alembic.
revision = 'j8k9l0m1n2o3'
down_revision = 'i7j8k9l0m1n2'
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Create push_subscriptions table
    op.create_table('push_subscriptions',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('device_token', sa.String(2000), nullable=False),
        sa.Column('device_type', sa.Enum('WEB', 'MOBILE', 'DESKTOP', name='devicetype'), server_default='WEB'),
        sa.Column('device_name', sa.String(100), nullable=True),
        sa.Column('user_agent', sa.Text(), nullable=True),
        sa.Column('endpoint', sa.String(1000), nullable=True),
        sa.Column('p256dh_key', sa.String(500), nullable=True),
        sa.Column('auth_key', sa.String(500), nullable=True),
        sa.Column('is_active', sa.Boolean(), server_default='1'),
        sa.Column('last_used', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()')),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_push_subscriptions_id'), 'push_subscriptions', ['id'], unique=False)
    # Create prefixed unique constraint and index for device_token to handle MySQL key length limits
    op.execute('ALTER TABLE push_subscriptions ADD CONSTRAINT uq_device_token_prefix UNIQUE (device_token(768))')
    op.execute('CREATE INDEX ix_push_subscriptions_device_token ON push_subscriptions (device_token(768))')

    # Create notification_preferences table
    op.create_table('notification_preferences',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('content_generated', sa.Boolean(), server_default='1'),
        sa.Column('content_failed', sa.Boolean(), server_default='1'),
        sa.Column('subscription_updated', sa.Boolean(), server_default='1'),
        sa.Column('account_verified', sa.Boolean(), server_default='1'),
        sa.Column('share_link_accessed', sa.Boolean(), server_default='0'),
        sa.Column('system_announcements', sa.Boolean(), server_default='1'),
        sa.Column('reminders', sa.Boolean(), server_default='1'),
        sa.Column('push_notifications', sa.Boolean(), server_default='1'),
        sa.Column('email_notifications', sa.Boolean(), server_default='1'),
        sa.Column('quiet_hours_start', sa.String(5), server_default='22:00'),
        sa.Column('quiet_hours_end', sa.String(5), server_default='08:00'),
        sa.Column('quiet_hours_enabled', sa.Boolean(), server_default='0'),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()')),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('user_id')
    )
    op.create_index(op.f('ix_notification_preferences_id'), 'notification_preferences', ['id'], unique=False)

    # Create notifications table
    op.create_table('notifications',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('type', sa.Enum('CONTENT_GENERATED', 'CONTENT_FAILED', 'SUBSCRIPTION_UPDATED', 'ACCOUNT_VERIFIED', 'SHARE_LINK_ACCESSED', 'SYSTEM_ANNOUNCEMENT', 'REMINDER', name='notificationtype'), nullable=False),
        sa.Column('title', sa.String(255), nullable=False),
        sa.Column('body', sa.Text(), nullable=False),
        sa.Column('icon_url', sa.String(500), nullable=True),
        sa.Column('image_url', sa.String(500), nullable=True),
        sa.Column('action_url', sa.String(500), nullable=True),
        sa.Column('action_data', sa.Text(), nullable=True),
        sa.Column('content_id', sa.Integer(), nullable=True),
        sa.Column('folder_id', sa.Integer(), nullable=True),
        sa.Column('share_link_id', sa.Integer(), nullable=True),
        sa.Column('status', sa.Enum('PENDING', 'SENT', 'DELIVERED', 'FAILED', 'CANCELLED', name='notificationstatus'), server_default='PENDING'),
        sa.Column('sent_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('delivered_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('read_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('error_message', sa.Text(), nullable=True),
        sa.Column('scheduled_for', sa.DateTime(timezone=True), nullable=True),
        sa.Column('expires_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()')),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['content_id'], ['contents.id'], ),
        sa.ForeignKeyConstraint(['folder_id'], ['content_folders.id'], ),
        sa.ForeignKeyConstraint(['share_link_id'], ['share_links.id'], ),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_notifications_id'), 'notifications', ['id'], unique=False)

    # Create notification_deliveries table
    op.create_table('notification_deliveries',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('notification_id', sa.Integer(), nullable=False),
        sa.Column('subscription_id', sa.Integer(), nullable=False),
        sa.Column('status', sa.Enum('PENDING', 'SENT', 'DELIVERED', 'FAILED', 'CANCELLED', name='notificationstatus'), server_default='PENDING'),
        sa.Column('sent_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('delivered_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('error_message', sa.Text(), nullable=True),
        sa.Column('fcm_message_id', sa.String(255), nullable=True),
        sa.Column('fcm_response', sa.Text(), nullable=True),
        sa.Column('retry_count', sa.Integer(), server_default='0'),
        sa.Column('max_retries', sa.Integer(), server_default='3'),
        sa.Column('next_retry_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()')),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['notification_id'], ['notifications.id'], ),
        sa.ForeignKeyConstraint(['subscription_id'], ['push_subscriptions.id'], ),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_notification_deliveries_id'), 'notification_deliveries', ['id'], unique=False)


def downgrade() -> None:
    # Drop tables in reverse order
    op.drop_index(op.f('ix_notification_deliveries_id'), table_name='notification_deliveries')
    op.drop_table('notification_deliveries')
    
    op.drop_index(op.f('ix_notifications_id'), table_name='notifications')
    op.drop_table('notifications')
    
    op.drop_index(op.f('ix_notification_preferences_id'), table_name='notification_preferences')
    op.drop_table('notification_preferences')
    
    # Drop the prefixed constraints before dropping the table
    try:
        op.execute('ALTER TABLE push_subscriptions DROP CONSTRAINT uq_device_token_prefix')
    except:
        pass
    try:
        op.execute('DROP INDEX ix_push_subscriptions_device_token ON push_subscriptions')
    except:
        pass
    
    op.drop_index(op.f('ix_push_subscriptions_id'), table_name='push_subscriptions')
    op.drop_table('push_subscriptions')
    
    # Drop enums
    op.execute('DROP TYPE devicetype')
    op.execute('DROP TYPE notificationtype')
    op.execute('DROP TYPE notificationstatus')