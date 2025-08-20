from sqlalchemy import Column, Integer, String, Text, DateTime, Boolean, Enum, ForeignKey, Float, JSON
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from database.connection import Base
import enum
from datetime import datetime

class UserRole(enum.Enum):
    ADMIN = "ADMIN"
    USER = "USER"
    PREMIUM = "PREMIUM"

class SubscriptionTier(enum.Enum):
    FREE = "FREE"
    ESSENTIAL = "ESSENTIAL"
    ADVANCED = "ADVANCED"
    PREMIUM = "PREMIUM"

class ContentType(enum.Enum):
    BLOG = "BLOG"
    NOTES = "NOTES"
    ARTICLE = "ARTICLE"
    TRANSLATION = "TRANSLATION"

class ContentStatus(enum.Enum):
    PROCESSING = "PROCESSING"
    COMPLETED = "COMPLETED"
    FAILED = "FAILED"
    DRAFT = "DRAFT"

class NotificationType(enum.Enum):
    CONTENT_GENERATED = "CONTENT_GENERATED"
    CONTENT_FAILED = "CONTENT_FAILED"
    SUBSCRIPTION_UPDATED = "SUBSCRIPTION_UPDATED"
    ACCOUNT_VERIFIED = "ACCOUNT_VERIFIED"
    SHARE_LINK_ACCESSED = "SHARE_LINK_ACCESSED"
    SYSTEM_ANNOUNCEMENT = "SYSTEM_ANNOUNCEMENT"
    REMINDER = "REMINDER"

class NotificationStatus(enum.Enum):
    PENDING = "PENDING"
    SENT = "SENT"
    DELIVERED = "DELIVERED"
    FAILED = "FAILED"
    CANCELLED = "CANCELLED"

class DeviceType(enum.Enum):
    WEB = "WEB"
    MOBILE = "MOBILE"
    DESKTOP = "DESKTOP"

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    username = Column(String(100), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    full_name = Column(String(255), nullable=True)
    is_active = Column(Boolean, default=True)
    is_verified = Column(Boolean, default=False)
    role = Column(Enum(UserRole), default=UserRole.USER)
    subscription_tier = Column(Enum(SubscriptionTier), default=SubscriptionTier.FREE)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    last_login = Column(DateTime(timezone=True), nullable=True)
    
    # Profile information
    avatar_url = Column(String(500), nullable=True)
    bio = Column(Text, nullable=True)
    
    # Stripe integration
    stripe_customer_id = Column(String(255), nullable=True, unique=True, index=True)
    
    # Soft delete
    is_deleted = Column(Boolean, default=False, nullable=False)
    deleted_at = Column(DateTime(timezone=True), nullable=True)
    deleted_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    
    # Relationships
    contents = relationship("Content", back_populates="user", cascade="all, delete-orphan", foreign_keys="Content.user_id")
    content_folders = relationship("ContentFolder", back_populates="user", cascade="all, delete-orphan", foreign_keys="ContentFolder.user_id")
    subscriptions = relationship("UserSubscription", back_populates="user", cascade="all, delete-orphan")
    usage_logs = relationship("UsageLog", back_populates="user", cascade="all, delete-orphan")
    
    # AI feature relationships
    ai_chat_sessions = relationship("AIChatSession", back_populates="user", cascade="all, delete-orphan")
    
    # File upload relationships
    file_uploads = relationship("FileUpload", back_populates="user", cascade="all, delete-orphan", foreign_keys="FileUpload.user_id")

class UserSubscription(Base):
    __tablename__ = "user_subscriptions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    tier = Column(Enum(SubscriptionTier), nullable=False)
    stripe_customer_id = Column(String(255), nullable=True)
    stripe_subscription_id = Column(String(255), nullable=True)
    is_active = Column(Boolean, default=True)
    starts_at = Column(DateTime(timezone=True), nullable=False)
    ends_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    # Relationships
    user = relationship("User", back_populates="subscriptions")

class Content(Base):
    __tablename__ = "contents"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    folder_id = Column(Integer, ForeignKey("content_folders.id"), nullable=True)  # Link to folder
    title = Column(String(500), nullable=False)
    youtube_url = Column(String(1000), nullable=False)
    content_type = Column(Enum(ContentType), nullable=False)
    status = Column(Enum(ContentStatus), default=ContentStatus.PROCESSING)
    version_number = Column(Integer, default=1)  # Version within the folder
    
    # Content data
    transcript = Column(Text, nullable=True)
    generated_content = Column(Text, nullable=True)
    content_metadata = Column(Text, nullable=True)  # JSON string for additional metadata
    
    # Visibility and sharing
    is_public = Column(Boolean, default=False)
    share_token = Column(String(100), unique=True, nullable=True)
    
    # Processing information
    processing_time = Column(Float, nullable=True)  # Time in seconds
    word_count = Column(Integer, nullable=True)
    current_version = Column(Integer, default=1)  # Track current version number
    
    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    # Soft delete
    is_deleted = Column(Boolean, default=False, nullable=False)
    deleted_at = Column(DateTime(timezone=True), nullable=True)
    deleted_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    
    # Relationships
    user = relationship("User", back_populates="contents", foreign_keys=[user_id])
    folder = relationship("ContentFolder", back_populates="contents")
    versions = relationship("ContentVersion", back_populates="content", cascade="all, delete-orphan", order_by="ContentVersion.version_number")
    
    # AI feature relationships
    ai_chat_sessions = relationship("AIChatSession", back_populates="content", cascade="all, delete-orphan")

class UsageLog(Base):
    __tablename__ = "usage_logs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    action = Column(String(100), nullable=False)  # generate_content, edit_content, etc.
    content_type = Column(Enum(ContentType), nullable=True)
    processing_time = Column(Float, nullable=True)
    cost = Column(Float, nullable=True)  # API cost in USD
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    # Additional metadata
    log_metadata = Column(Text, nullable=True)  # JSON string for additional data
    
    # Relationships
    user = relationship("User", back_populates="usage_logs")

class EmailVerification(Base):
    __tablename__ = "email_verifications"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    verification_token = Column(String(255), unique=True, nullable=False)
    is_used = Column(Boolean, default=False)
    expires_at = Column(DateTime(timezone=True), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class PasswordReset(Base):
    __tablename__ = "password_resets"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    reset_token = Column(String(255), unique=True, nullable=False)
    is_used = Column(Boolean, default=False)
    expires_at = Column(DateTime(timezone=True), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class ContentVersion(Base):
    __tablename__ = "content_versions"

    id = Column(Integer, primary_key=True, index=True)
    content_id = Column(Integer, ForeignKey("contents.id"), nullable=False)
    version_number = Column(Integer, nullable=False)
    title = Column(String(500), nullable=False)
    generated_content = Column(Text, nullable=True)
    content_metadata = Column(Text, nullable=True)
    word_count = Column(Integer, nullable=True)
    change_description = Column(String(1000), nullable=True)  # What changed in this version
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    # Relationships
    content = relationship("Content", back_populates="versions")

class ContentFolder(Base):
    __tablename__ = "content_folders"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    folder_name = Column(String(500), nullable=False)  # Auto-generated from video title + content type
    youtube_url = Column(String(1000), nullable=False)  # Source YouTube URL
    content_type = Column(Enum(ContentType), nullable=False)  # Blog, Notes, etc.
    video_title = Column(String(500), nullable=True)  # Original YouTube video title
    
    # Folder metadata
    total_versions = Column(Integer, default=0)  # Count of versions in this folder
    last_generated_at = Column(DateTime(timezone=True), nullable=True)  # When last version was created
    
    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    # Soft delete
    is_deleted = Column(Boolean, default=False, nullable=False)
    deleted_at = Column(DateTime(timezone=True), nullable=True)
    deleted_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    
    # Relationships
    user = relationship("User", back_populates="content_folders", foreign_keys=[user_id])
    contents = relationship("Content", back_populates="folder")

class ShareLinkType(enum.Enum):
    TEMPORARY = "TEMPORARY"  # Expires after specified time
    PERMANENT = "PERMANENT"  # Never expires
    PASSWORD_PROTECTED = "PASSWORD_PROTECTED"  # Requires password

class ShareLink(Base):
    __tablename__ = "share_links"

    id = Column(Integer, primary_key=True, index=True)
    content_id = Column(Integer, ForeignKey("contents.id"), nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    
    # Share link details
    share_token = Column(String(100), unique=True, nullable=False, index=True)
    link_type = Column(Enum(ShareLinkType), default=ShareLinkType.TEMPORARY)
    password_hash = Column(String(255), nullable=True)  # For password protected links
    
    # Expiration settings
    expires_at = Column(DateTime(timezone=True), nullable=True)
    max_views = Column(Integer, nullable=True)  # Optional view limit
    current_views = Column(Integer, default=0)
    
    # Settings
    is_active = Column(Boolean, default=True)
    allow_download = Column(Boolean, default=False)
    
    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    last_accessed_at = Column(DateTime(timezone=True), nullable=True)
    
    # Soft delete
    is_deleted = Column(Boolean, default=False, nullable=False)
    deleted_at = Column(DateTime(timezone=True), nullable=True)
    deleted_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    
    # Relationships
    content = relationship("Content")
    user = relationship("User", foreign_keys=[user_id])

class SubscriptionPlan(Base):
    __tablename__ = "subscription_plans"

    id = Column(String(50), primary_key=True, index=True)  # e.g., "free", "essential"
    name = Column(String(100), nullable=False)  # e.g., "Free"
    display_name = Column(String(100), nullable=False)  # e.g., "Free Plan"
    tier = Column(Enum(SubscriptionTier), nullable=False)
    price_monthly = Column(Float, default=0)
    price_yearly = Column(Float, nullable=True)
    description = Column(Text, nullable=True)
    
    # Plan configuration
    is_active = Column(Boolean, default=True)
    is_popular = Column(Boolean, default=False)
    sort_order = Column(Integer, default=0)
    
    # Limits (stored as individual columns for easier querying)
    content_generation_limit = Column(Integer, default=5)  # -1 for unlimited
    folder_limit = Column(Integer, default=3)
    share_links_limit = Column(Integer, default=5)
    export_limit = Column(Integer, default=10)
    
    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
class SubscriptionPlanFeature(Base):
    __tablename__ = "subscription_plan_features"
    
    id = Column(Integer, primary_key=True, index=True)
    plan_id = Column(String(50), ForeignKey("subscription_plans.id"), nullable=False)
    feature_text = Column(String(255), nullable=False)
    sort_order = Column(Integer, default=0)
    is_highlight = Column(Boolean, default=False)
    
    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    # Relationships
    plan = relationship("SubscriptionPlan")

# Push Notification Models

class PushSubscription(Base):
    """Store user's push notification subscriptions and device tokens"""
    __tablename__ = "push_subscriptions"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    
    # FCM/Push notification details
    device_token = Column(String(2000), nullable=False, unique=True, index=True)
    device_type = Column(Enum(DeviceType), default=DeviceType.WEB)
    device_name = Column(String(100), nullable=True)  # User-friendly device name
    user_agent = Column(Text, nullable=True)  # Browser/device info
    
    # Subscription details for web push
    endpoint = Column(String(1000), nullable=True)  # For web push
    p256dh_key = Column(String(500), nullable=True)  # For web push encryption
    auth_key = Column(String(500), nullable=True)  # For web push authentication
    
    # Settings
    is_active = Column(Boolean, default=True)
    last_used = Column(DateTime(timezone=True), nullable=True)
    
    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    # Relationships
    user = relationship("User")

class NotificationPreference(Base):
    """Store user's notification preferences"""
    __tablename__ = "notification_preferences"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, unique=True)
    
    # Notification type preferences
    content_generated = Column(Boolean, default=True)
    content_failed = Column(Boolean, default=True)
    subscription_updated = Column(Boolean, default=True)
    account_verified = Column(Boolean, default=True)
    share_link_accessed = Column(Boolean, default=False)
    system_announcements = Column(Boolean, default=True)
    reminders = Column(Boolean, default=True)
    
    # Delivery preferences
    push_notifications = Column(Boolean, default=True)
    email_notifications = Column(Boolean, default=True)
    
    # Quiet hours (24-hour format)
    quiet_hours_start = Column(String(5), default="22:00")  # 10 PM
    quiet_hours_end = Column(String(5), default="08:00")    # 8 AM
    quiet_hours_enabled = Column(Boolean, default=False)
    
    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    # Relationships
    user = relationship("User")

class Notification(Base):
    """Store notification records"""
    __tablename__ = "notifications"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    
    # Notification content
    type = Column(Enum(NotificationType), nullable=False)
    title = Column(String(255), nullable=False)
    body = Column(Text, nullable=False)
    icon_url = Column(String(500), nullable=True)
    image_url = Column(String(500), nullable=True)
    
    # Action data (JSON string for click actions)
    action_url = Column(String(500), nullable=True)  # URL to navigate to
    action_data = Column(Text, nullable=True)  # JSON data for custom actions
    
    # Related entities
    content_id = Column(Integer, ForeignKey("contents.id"), nullable=True)
    folder_id = Column(Integer, ForeignKey("content_folders.id"), nullable=True)
    share_link_id = Column(Integer, ForeignKey("share_links.id"), nullable=True)
    
    # Delivery tracking
    status = Column(Enum(NotificationStatus), default=NotificationStatus.PENDING)
    sent_at = Column(DateTime(timezone=True), nullable=True)
    delivered_at = Column(DateTime(timezone=True), nullable=True)
    read_at = Column(DateTime(timezone=True), nullable=True)
    error_message = Column(Text, nullable=True)
    
    # Scheduling
    scheduled_for = Column(DateTime(timezone=True), nullable=True)  # For delayed notifications
    expires_at = Column(DateTime(timezone=True), nullable=True)  # Auto-delete after
    
    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    # Relationships
    user = relationship("User")
    content = relationship("Content", foreign_keys=[content_id])
    folder = relationship("ContentFolder", foreign_keys=[folder_id])
    share_link = relationship("ShareLink", foreign_keys=[share_link_id])

class NotificationDelivery(Base):
    """Track notification delivery to specific devices"""
    __tablename__ = "notification_deliveries"
    
    id = Column(Integer, primary_key=True, index=True)
    notification_id = Column(Integer, ForeignKey("notifications.id"), nullable=False)
    subscription_id = Column(Integer, ForeignKey("push_subscriptions.id"), nullable=False)
    
    # Delivery tracking
    status = Column(Enum(NotificationStatus), default=NotificationStatus.PENDING)
    sent_at = Column(DateTime(timezone=True), nullable=True)
    delivered_at = Column(DateTime(timezone=True), nullable=True)
    error_message = Column(Text, nullable=True)
    
    # FCM response data
    fcm_message_id = Column(String(255), nullable=True)
    fcm_response = Column(Text, nullable=True)  # JSON response from FCM
    
    # Retry tracking
    retry_count = Column(Integer, default=0)
    max_retries = Column(Integer, default=3)
    next_retry_at = Column(DateTime(timezone=True), nullable=True)
    
    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    # Relationships
    notification = relationship("Notification")
    subscription = relationship("PushSubscription")


class FileUpload(Base):
    __tablename__ = "file_uploads"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    
    # File information
    original_filename = Column(String(500), nullable=False)
    file_key = Column(String(1000), nullable=False)  # S3 key
    file_size = Column(Integer, nullable=False)  # Size in bytes
    file_type = Column(String(100), nullable=False)  # MIME type
    file_extension = Column(String(20), nullable=True)
    
    # S3 details
    bucket_name = Column(String(255), nullable=False)
    folder_path = Column(String(500), nullable=True)
    s3_url = Column(String(2000), nullable=False)
    public_url = Column(String(2000), nullable=True)
    
    # Metadata
    description = Column(Text, nullable=True)
    category = Column(String(100), nullable=True)
    tags = Column(JSON, nullable=True)  # Array of tags
    is_public = Column(Boolean, default=False, nullable=False)
    
    # Upload tracking
    upload_status = Column(String(50), default="completed", nullable=False)  # uploading, completed, failed
    upload_duration = Column(Float, nullable=True)  # Upload time in seconds
    checksum = Column(String(100), nullable=True)  # File hash for integrity
    
    # Timestamps
    created_at = Column(DateTime(timezone=True), default=func.now())
    updated_at = Column(DateTime(timezone=True), default=func.now(), onupdate=func.now())
    
    # Soft delete
    is_deleted = Column(Boolean, default=False, nullable=False)
    deleted_at = Column(DateTime(timezone=True), nullable=True)
    deleted_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    
    # Relationships
    user = relationship("User", foreign_keys=[user_id], back_populates="file_uploads")
    deleted_by_user = relationship("User", foreign_keys=[deleted_by])


class FileAccessLog(Base):
    __tablename__ = "file_access_logs"

    id = Column(Integer, primary_key=True, index=True)
    file_upload_id = Column(Integer, ForeignKey("file_uploads.id", ondelete="CASCADE"), nullable=False)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=True)
    
    # Access details
    access_type = Column(String(50), nullable=False)  # download, view, presigned_url
    ip_address = Column(String(45), nullable=True)  # IPv4 or IPv6
    user_agent = Column(Text, nullable=True)
    referer = Column(String(1000), nullable=True)
    
    # Response details
    status_code = Column(Integer, nullable=True)
    bytes_transferred = Column(Integer, nullable=True)
    response_time = Column(Float, nullable=True)  # Response time in seconds
    
    # Timestamps
    accessed_at = Column(DateTime(timezone=True), default=func.now())
    
    # Relationships
    file_upload = relationship("FileUpload")
    user = relationship("User")
