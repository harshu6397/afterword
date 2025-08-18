from fastapi import APIRouter, Depends, status, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional

from database.connection import get_db
from core.dependencies import get_current_verified_user, get_current_admin_user
from database.models import User
from api.controllers.notification_controller import notification_controller
from api.schemas.notification_schemas import (
    PushSubscriptionCreate, PushSubscriptionUpdate, PushSubscriptionResponse,
    NotificationPreferenceUpdate, NotificationPreferenceResponse,
    NotificationResponse, NotificationListItem, NotificationStats,
    SendNotificationRequest, BulkNotificationResponse,
    TestNotificationRequest, FCMTokenRequest
)
from api.handlers.response_handler import success
from constants import app_constants

router = APIRouter()

# Push Subscription Management
@router.post("/push/subscribe",
            tags=[app_constants.TAGS.get("notifications", "Notifications")],
            summary="Register push notification subscription")
def register_push_subscription(
    subscription_data: PushSubscriptionCreate,
    current_user: User = Depends(get_current_verified_user),
    db: Session = Depends(get_db)
):
    """
    Register a device for push notifications
    
    - **device_token**: FCM registration token or web push endpoint
    - **device_type**: Type of device (WEB, MOBILE, DESKTOP)
    - **device_name**: User-friendly device name
    - **endpoint**: Web push endpoint (for web notifications)
    - **p256dh_key**: Web push encryption key
    - **auth_key**: Web push authentication key
    
    Requires authentication and email verification
    """
    result = notification_controller.register_push_subscription(
        db, current_user.id, subscription_data
    )
    return success(
        message="Push subscription registered successfully",
        data=result,
        status_code=status.HTTP_201_CREATED
    )

@router.delete("/push/unsubscribe/{device_token}",
              tags=[app_constants.TAGS.get("notifications", "Notifications")],
              summary="Unregister push notification subscription")
def unregister_push_subscription(
    device_token: str,
    current_user: User = Depends(get_current_verified_user),
    db: Session = Depends(get_db)
):
    """
    Unregister a device from push notifications
    
    - **device_token**: FCM registration token to unregister
    
    Requires authentication and email verification
    """
    result = notification_controller.unregister_push_subscription(
        db, current_user.id, device_token
    )
    return success(
        message="Push subscription unregistered successfully",
        data=result,
        status_code=status.HTTP_200_OK
    )

@router.get("/push/subscriptions",
           tags=[app_constants.TAGS.get("notifications", "Notifications")],
           summary="Get user's push subscriptions")
def get_push_subscriptions(
    current_user: User = Depends(get_current_verified_user),
    db: Session = Depends(get_db)
):
    """
    Get all push notification subscriptions for the current user
    
    Requires authentication and email verification
    """
    subscriptions = notification_controller.get_user_subscriptions(db, current_user.id)
    return success(
        message="Push subscriptions retrieved successfully",
        data=subscriptions,
        status_code=status.HTTP_200_OK
    )

@router.put("/push/subscriptions/{subscription_id}",
           tags=[app_constants.TAGS.get("notifications", "Notifications")],
           summary="Update push subscription")
def update_push_subscription(
    subscription_id: int,
    update_data: PushSubscriptionUpdate,
    current_user: User = Depends(get_current_verified_user),
    db: Session = Depends(get_db)
):
    """
    Update a push notification subscription
    
    - **subscription_id**: ID of the subscription to update
    - **device_name**: New device name
    - **is_active**: Enable/disable subscription
    
    Requires authentication and email verification
    """
    result = notification_controller.update_push_subscription(
        db, current_user.id, subscription_id, update_data
    )
    return success(
        message="Push subscription updated successfully",
        data=result,
        status_code=status.HTTP_200_OK
    )

# FCM Token Registration (simplified endpoint)
@router.post("/fcm/register",
            tags=[app_constants.TAGS.get("notifications", "Notifications")],
            summary="Register FCM token")
def register_fcm_token(
    token_data: FCMTokenRequest,
    current_user: User = Depends(get_current_verified_user),
    db: Session = Depends(get_db)
):
    """
    Simplified endpoint to register FCM token
    
    - **token**: FCM registration token
    - **device_type**: Type of device
    - **device_name**: Optional device name
    
    Requires authentication and email verification
    """
    subscription_data = PushSubscriptionCreate(
        device_token=token_data.token,
        device_type=token_data.device_type,
        device_name=token_data.device_name
    )
    
    result = notification_controller.register_push_subscription(
        db, current_user.id, subscription_data
    )
    return success(
        message="FCM token registered successfully",
        data=result,
        status_code=status.HTTP_201_CREATED
    )

# Notification Management
@router.get("/notifications",
           tags=[app_constants.TAGS.get("notifications", "Notifications")],
           summary="Get user's notifications")
def get_notifications(
    skip: int = Query(0, ge=0, description="Number of notifications to skip"),
    limit: int = Query(20, ge=1, le=100, description="Maximum number of notifications to return"),
    unread_only: bool = Query(False, description="Return only unread notifications"),
    current_user: User = Depends(get_current_verified_user),
    db: Session = Depends(get_db)
):
    """
    Get user's notifications with pagination
    
    - **skip**: Number of notifications to skip (for pagination)
    - **limit**: Maximum number of notifications to return (max 100)
    - **unread_only**: Return only unread notifications
    
    Requires authentication and email verification
    """
    notifications = notification_controller.get_user_notifications(
        db, current_user.id, skip, limit, unread_only
    )
    return success(
        message="Notifications retrieved successfully",
        data=notifications,
        status_code=status.HTTP_200_OK
    )

@router.put("/notifications/{notification_id}/read",
           tags=[app_constants.TAGS.get("notifications", "Notifications")],
           summary="Mark notification as read")
def mark_notification_as_read(
    notification_id: int,
    current_user: User = Depends(get_current_verified_user),
    db: Session = Depends(get_db)
):
    """
    Mark a specific notification as read
    
    - **notification_id**: ID of the notification to mark as read
    
    Requires authentication and email verification
    """
    result = notification_controller.mark_notification_as_read(
        db, current_user.id, notification_id
    )
    return success(
        message="Notification marked as read",
        data=result,
        status_code=status.HTTP_200_OK
    )

@router.put("/notifications/read-all",
           tags=[app_constants.TAGS.get("notifications", "Notifications")],
           summary="Mark all notifications as read")
def mark_all_notifications_as_read(
    current_user: User = Depends(get_current_verified_user),
    db: Session = Depends(get_db)
):
    """
    Mark all user's notifications as read
    
    Requires authentication and email verification
    """
    result = notification_controller.mark_all_notifications_as_read(db, current_user.id)
    return success(
        message="All notifications marked as read",
        data=result,
        status_code=status.HTTP_200_OK
    )

@router.get("/notifications/stats",
           tags=[app_constants.TAGS.get("notifications", "Notifications")],
           summary="Get notification statistics")
def get_notification_stats(
    current_user: User = Depends(get_current_verified_user),
    db: Session = Depends(get_db)
):
    """
    Get user's notification statistics
    
    Returns total count, unread count, counts by type, and recent notifications
    
    Requires authentication and email verification
    """
    stats = notification_controller.get_notification_stats(db, current_user.id)
    return success(
        message="Notification statistics retrieved successfully",
        data=stats,
        status_code=status.HTTP_200_OK
    )

# Notification Preferences
@router.get("/preferences",
           tags=[app_constants.TAGS.get("notifications", "Notifications")],
           summary="Get notification preferences")
def get_notification_preferences(
    current_user: User = Depends(get_current_verified_user),
    db: Session = Depends(get_db)
):
    """
    Get user's notification preferences
    
    Requires authentication and email verification
    """
    preferences = notification_controller.get_notification_preferences(db, current_user.id)
    return success(
        message="Notification preferences retrieved successfully",
        data=preferences,
        status_code=status.HTTP_200_OK
    )

@router.put("/preferences",
           tags=[app_constants.TAGS.get("notifications", "Notifications")],
           summary="Update notification preferences")
def update_notification_preferences(
    update_data: NotificationPreferenceUpdate,
    current_user: User = Depends(get_current_verified_user),
    db: Session = Depends(get_db)
):
    """
    Update user's notification preferences
    
    - **content_generated**: Enable/disable content generation notifications
    - **content_failed**: Enable/disable content failure notifications
    - **subscription_updated**: Enable/disable subscription update notifications
    - **account_verified**: Enable/disable account verification notifications
    - **share_link_accessed**: Enable/disable share link access notifications
    - **system_announcements**: Enable/disable system announcements
    - **reminders**: Enable/disable reminder notifications
    - **push_notifications**: Enable/disable all push notifications
    - **email_notifications**: Enable/disable all email notifications
    - **quiet_hours_start**: Start time for quiet hours (HH:MM format)
    - **quiet_hours_end**: End time for quiet hours (HH:MM format)
    - **quiet_hours_enabled**: Enable/disable quiet hours
    
    Requires authentication and email verification
    """
    preferences = notification_controller.update_notification_preferences(
        db, current_user.id, update_data
    )
    return success(
        message="Notification preferences updated successfully",
        data=preferences,
        status_code=status.HTTP_200_OK
    )

# Test Notifications
@router.post("/notifications/test",
            tags=[app_constants.TAGS.get("notifications", "Notifications")],
            summary="Send test notification")
def send_test_notification(
    test_data: TestNotificationRequest,
    current_user: User = Depends(get_current_verified_user),
    db: Session = Depends(get_db)
):
    """
    Send a test notification to the current user
    
    - **title**: Notification title
    - **body**: Notification body
    - **icon_url**: Optional icon URL
    - **action_url**: Optional action URL
    
    Requires authentication and email verification
    """
    result = notification_controller.send_test_notification(db, current_user.id, test_data)
    return success(
        message="Test notification processed",
        data=result,
        status_code=status.HTTP_200_OK
    )

@router.post("/notifications/test/simple",
            tags=[app_constants.TAGS.get("notifications", "Notifications")],
            summary="Send simple test notification")
def send_simple_test_notification(
    current_user: User = Depends(get_current_verified_user),
    db: Session = Depends(get_db)
):
    """
    Send a simple test notification with predefined content for quick testing
    
    This endpoint is specifically for debugging and testing the notification system.
    It sends a notification with fixed content to verify the entire flow.
    
    Requires authentication and email verification
    """
    # Simple test notification data
    test_data = TestNotificationRequest(
        title="🔔 Test Notification",
        body="This is a test notification to verify push notifications are working correctly!",
        icon_url="/icon-192x192.svg",
        action_url="/"
    )
    
    result = notification_controller.send_test_notification(db, current_user.id, test_data)
    return success(
        message="Simple test notification processed",
        data=result,
        status_code=status.HTTP_200_OK
    )

# Admin Endpoints
@router.post("/admin/send",
            tags=[app_constants.TAGS.get("admin", "Admin")],
            summary="Send bulk notification (Admin only)")
def send_bulk_notification(
    request_data: SendNotificationRequest,
    current_user: User = Depends(get_current_admin_user),
    db: Session = Depends(get_db)
):
    """
    Send notification to multiple users (Admin only)
    
    - **user_ids**: List of user IDs to send to (if empty, sends to all users)
    - **type**: Type of notification
    - **title**: Notification title
    - **body**: Notification body
    - **icon_url**: Optional icon URL
    - **image_url**: Optional image URL
    - **action_url**: Optional action URL
    - **action_data**: Optional action data
    - **scheduled_for**: Optional scheduled delivery time
    - **expires_at**: Optional expiration time
    
    Requires admin privileges
    """
    result = notification_controller.send_bulk_notification(db, request_data)
    return success(
        message="Bulk notification sent",
        data=result,
        status_code=status.HTTP_200_OK
    )

@router.get("/admin/stats",
           tags=[app_constants.TAGS.get("admin", "Admin")],
           summary="Get system notification statistics (Admin only)")
def get_system_notification_stats(
    current_user: User = Depends(get_current_admin_user),
    db: Session = Depends(get_db)
):
    """
    Get system-wide notification statistics (Admin only)
    
    Requires admin privileges
    """
    from database.models import Notification, PushSubscription
    from sqlalchemy import func
    
    try:
        # Get basic stats
        total_notifications = db.query(func.count(Notification.id)).scalar()
        total_subscriptions = db.query(func.count(PushSubscription.id)).scalar()
        active_subscriptions = db.query(func.count(PushSubscription.id)).filter(
            PushSubscription.is_active == True
        ).scalar()
        
        # Get notifications by status
        status_stats = db.query(
            Notification.status,
            func.count(Notification.id).label('count')
        ).group_by(Notification.status).all()
        
        # Get notifications by type
        type_stats = db.query(
            Notification.type,
            func.count(Notification.id).label('count')
        ).group_by(Notification.type).all()
        
        stats = {
            "total_notifications": total_notifications,
            "total_subscriptions": total_subscriptions,
            "active_subscriptions": active_subscriptions,
            "notifications_by_status": {str(status): count for status, count in status_stats},
            "notifications_by_type": {str(type_): count for type_, count in type_stats}
        }
        
        return success(
            message="System notification statistics retrieved successfully",
            data=stats,
            status_code=status.HTTP_200_OK
        )
        
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to retrieve system statistics"
        )