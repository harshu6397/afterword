from sqlalchemy import Column, Integer, String, Text, DateTime, Boolean, Enum, ForeignKey, Float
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
