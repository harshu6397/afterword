from pydantic import BaseModel, Field
from typing import Optional, Dict, Any, List
from datetime import datetime
from enum import Enum

# Enums
class NotificationTypeEnum(str, Enum):
    CONTENT_GENERATED = "CONTENT_GENERATED"
    CONTENT_FAILED = "CONTENT_FAILED"
    SUBSCRIPTION_UPDATED = "SUBSCRIPTION_UPDATED"
    ACCOUNT_VERIFIED = "ACCOUNT_VERIFIED"
    SHARE_LINK_ACCESSED = "SHARE_LINK_ACCESSED"
    SYSTEM_ANNOUNCEMENT = "SYSTEM_ANNOUNCEMENT"
    REMINDER = "REMINDER"

class NotificationStatusEnum(str, Enum):
    PENDING = "PENDING"
    SENT = "SENT"
    DELIVERED = "DELIVERED"
    FAILED = "FAILED"
    CANCELLED = "CANCELLED"

class DeviceTypeEnum(str, Enum):
    WEB = "WEB"
    MOBILE = "MOBILE"
    DESKTOP = "DESKTOP"

# Push Subscription Schemas
class PushSubscriptionCreate(BaseModel):
    device_token: str = Field(..., min_length=1, max_length=700)
    device_type: DeviceTypeEnum = DeviceTypeEnum.WEB
    device_name: Optional[str] = Field(None, max_length=100)
    user_agent: Optional[str] = None
    endpoint: Optional[str] = Field(None, max_length=1000)
    p256dh_key: Optional[str] = Field(None, max_length=500)
    auth_key: Optional[str] = Field(None, max_length=500)

class PushSubscriptionUpdate(BaseModel):
    device_name: Optional[str] = Field(None, max_length=100)
    is_active: Optional[bool] = None

class PushSubscriptionResponse(BaseModel):
    id: int
    user_id: int
    device_token: str
    device_type: DeviceTypeEnum
    device_name: Optional[str]
    is_active: bool
    last_used: Optional[datetime]
    created_at: datetime
    updated_at: Optional[datetime]
    
    class Config:
        from_attributes = True

# Notification Preference Schemas
class NotificationPreferenceUpdate(BaseModel):
    content_generated: Optional[bool] = None
    content_failed: Optional[bool] = None
    subscription_updated: Optional[bool] = None
    account_verified: Optional[bool] = None
    share_link_accessed: Optional[bool] = None
    system_announcements: Optional[bool] = None
    reminders: Optional[bool] = None
    push_notifications: Optional[bool] = None
    email_notifications: Optional[bool] = None
    quiet_hours_start: Optional[str] = Field(None, pattern=r"^([01]?[0-9]|2[0-3]):[0-5][0-9]$")
    quiet_hours_end: Optional[str] = Field(None, pattern=r"^([01]?[0-9]|2[0-3]):[0-5][0-9]$")
    quiet_hours_enabled: Optional[bool] = None

class NotificationPreferenceResponse(BaseModel):
    id: int
    user_id: int
    content_generated: bool
    content_failed: bool
    subscription_updated: bool
    account_verified: bool
    share_link_accessed: bool
    system_announcements: bool
    reminders: bool
    push_notifications: bool
    email_notifications: bool
    quiet_hours_start: str
    quiet_hours_end: str
    quiet_hours_enabled: bool
    created_at: datetime
    updated_at: Optional[datetime]
    
    class Config:
        from_attributes = True

# Notification Schemas
class NotificationCreate(BaseModel):
    user_id: int
    type: NotificationTypeEnum
    title: str = Field(..., min_length=1, max_length=255)
    body: str = Field(..., min_length=1)
    icon_url: Optional[str] = Field(None, max_length=500)
    image_url: Optional[str] = Field(None, max_length=500)
    action_url: Optional[str] = Field(None, max_length=500)
    action_data: Optional[Dict[str, Any]] = None
    content_id: Optional[int] = None
    folder_id: Optional[int] = None
    share_link_id: Optional[int] = None
    scheduled_for: Optional[datetime] = None
    expires_at: Optional[datetime] = None

class NotificationUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=1, max_length=255)
    body: Optional[str] = Field(None, min_length=1)
    icon_url: Optional[str] = Field(None, max_length=500)
    image_url: Optional[str] = Field(None, max_length=500)
    action_url: Optional[str] = Field(None, max_length=500)
    action_data: Optional[Dict[str, Any]] = None
    scheduled_for: Optional[datetime] = None
    expires_at: Optional[datetime] = None
    status: Optional[NotificationStatusEnum] = None

class NotificationResponse(BaseModel):
    id: int
    user_id: int
    type: NotificationTypeEnum
    title: str
    body: str
    icon_url: Optional[str]
    image_url: Optional[str]
    action_url: Optional[str]
    action_data: Optional[Dict[str, Any]]
    content_id: Optional[int]
    folder_id: Optional[int]
    share_link_id: Optional[int]
    status: NotificationStatusEnum
    sent_at: Optional[datetime]
    delivered_at: Optional[datetime]
    read_at: Optional[datetime]
    error_message: Optional[str]
    scheduled_for: Optional[datetime]
    expires_at: Optional[datetime]
    created_at: datetime
    updated_at: Optional[datetime]
    
    class Config:
        from_attributes = True

class NotificationListItem(BaseModel):
    id: int
    type: NotificationTypeEnum
    title: str
    body: str
    icon_url: Optional[str]
    action_url: Optional[str]
    status: NotificationStatusEnum
    read_at: Optional[datetime]
    created_at: datetime
    
    class Config:
        from_attributes = True

# Send Notification Schemas
class SendNotificationRequest(BaseModel):
    user_ids: Optional[List[int]] = None  # If None, send to all users
    type: NotificationTypeEnum
    title: str = Field(..., min_length=1, max_length=255)
    body: str = Field(..., min_length=1)
    icon_url: Optional[str] = Field(None, max_length=500)
    image_url: Optional[str] = Field(None, max_length=500)
    action_url: Optional[str] = Field(None, max_length=500)
    action_data: Optional[Dict[str, Any]] = None
    scheduled_for: Optional[datetime] = None
    expires_at: Optional[datetime] = None

class BulkNotificationResponse(BaseModel):
    total_sent: int
    successful_deliveries: int
    failed_deliveries: int
    notification_ids: List[int]
    errors: List[str] = []

# Firebase Token Registration
class FCMTokenRequest(BaseModel):
    token: str = Field(..., min_length=1)
    device_type: DeviceTypeEnum = DeviceTypeEnum.WEB
    device_name: Optional[str] = None

# Notification Statistics
class NotificationStats(BaseModel):
    total_notifications: int
    unread_count: int
    notifications_by_type: Dict[str, int]
    recent_notifications: List[NotificationListItem]

# Test Notification
class TestNotificationRequest(BaseModel):
    title: str = Field(default="Test Notification", max_length=255)
    body: str = Field(default="This is a test notification", min_length=1)
    icon_url: Optional[str] = None
    action_url: Optional[str] = None