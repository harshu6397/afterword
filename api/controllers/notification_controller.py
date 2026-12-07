from sqlalchemy.orm import Session
from fastapi import HTTPException, status
from typing import List, Dict, Any, Optional
from datetime import datetime

from database.models import (
    PushSubscription, Notification, NotificationPreference, 
    NotificationType, NotificationStatus, DeviceType
)
from api.services.push_notification_service import push_notification_service
from api.schemas.notification_schemas import (
    PushSubscriptionCreate, PushSubscriptionUpdate, NotificationCreate,
    NotificationPreferenceUpdate, SendNotificationRequest, TestNotificationRequest
)
from api.utils.logger import logger

class NotificationController:
    
    def register_push_subscription(self, db: Session, user_id: int, subscription_data: PushSubscriptionCreate) -> Dict[str, Any]:
        """Register a push notification subscription for a user"""
        try:
            device_data = {
                'device_token': subscription_data.device_token,
                'device_type': subscription_data.device_type.value,
                'device_name': subscription_data.device_name,
                'user_agent': subscription_data.user_agent,
                'endpoint': subscription_data.endpoint,
                'p256dh_key': subscription_data.p256dh_key,
                'auth_key': subscription_data.auth_key
            }
            
            subscription = push_notification_service.register_device(db, user_id, device_data)
            
            return {
                "id": subscription.id,
                "device_token": subscription.device_token,
                "device_type": subscription.device_type.value,
                "device_name": subscription.device_name,
                "is_active": subscription.is_active,
                "created_at": subscription.created_at
            }
            
        except Exception as e:
            logger.error(f"Failed to register push subscription for user {user_id}: {e}")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to register push subscription"
            )
    
    def unregister_push_subscription(self, db: Session, user_id: int, device_token: str) -> Dict[str, Any]:
        """Unregister a push notification subscription"""
        try:
            success = push_notification_service.unregister_device(db, user_id, device_token)
            
            if not success:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="Push subscription not found"
                )
            
            return {"message": "Push subscription unregistered successfully"}
            
        except HTTPException:
            raise
        except Exception as e:
            logger.error(f"Failed to unregister push subscription for user {user_id}: {e}")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to unregister push subscription"
            )
    
    def get_user_subscriptions(self, db: Session, user_id: int) -> List[Dict[str, Any]]:
        """Get all push subscriptions for a user"""
        try:
            subscriptions = push_notification_service.get_user_subscriptions(db, user_id)
            
            return [
                {
                    "id": sub.id,
                    "device_token": sub.device_token[:20] + "..." if len(sub.device_token) > 20 else sub.device_token,
                    "device_type": sub.device_type.value,
                    "device_name": sub.device_name,
                    "is_active": sub.is_active,
                    "last_used": sub.last_used,
                    "created_at": sub.created_at
                }
                for sub in subscriptions
            ]
            
        except Exception as e:
            logger.error(f"Failed to get push subscriptions for user {user_id}: {e}")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to retrieve push subscriptions"
            )
    
    def update_push_subscription(self, db: Session, user_id: int, subscription_id: int, update_data: PushSubscriptionUpdate) -> Dict[str, Any]:
        """Update a push subscription"""
        try:
            subscription = db.query(PushSubscription).filter(
                PushSubscription.id == subscription_id,
                PushSubscription.user_id == user_id
            ).first()
            
            if not subscription:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="Push subscription not found"
                )
            
            # Update fields
            if update_data.device_name is not None:
                subscription.device_name = update_data.device_name
            if update_data.is_active is not None:
                subscription.is_active = update_data.is_active
            
            db.commit()
            db.refresh(subscription)
            
            return {
                "id": subscription.id,
                "device_name": subscription.device_name,
                "is_active": subscription.is_active,
                "updated_at": subscription.updated_at
            }
            
        except HTTPException:
            raise
        except Exception as e:
            logger.error(f"Failed to update push subscription {subscription_id}: {e}")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to update push subscription"
            )
    
    def get_user_notifications(self, db: Session, user_id: int, skip: int = 0, limit: int = 20, unread_only: bool = False) -> List[Dict[str, Any]]:
        """Get user's notifications"""
        try:
            notifications = push_notification_service.get_user_notifications(
                db, user_id, skip, limit, unread_only
            )
            
            return [
                {
                    "id": notif.id,
                    "type": notif.type.value,
                    "title": notif.title,
                    "body": notif.body,
                    "icon_url": notif.icon_url,
                    "image_url": notif.image_url,
                    "action_url": notif.action_url,
                    "status": notif.status.value,
                    "read_at": notif.read_at,
                    "created_at": notif.created_at,
                    "content_id": notif.content_id,
                    "folder_id": notif.folder_id,
                    "share_link_id": notif.share_link_id
                }
                for notif in notifications
            ]
            
        except Exception as e:
            logger.error(f"Failed to get notifications for user {user_id}: {e}")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to retrieve notifications"
            )
    
    def mark_notification_as_read(self, db: Session, user_id: int, notification_id: int) -> Dict[str, Any]:
        """Mark a notification as read"""
        try:
            success = push_notification_service.mark_notification_as_read(db, user_id, notification_id)
            
            if not success:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="Notification not found or already read"
                )
            
            return {"message": "Notification marked as read"}
            
        except HTTPException:
            raise
        except Exception as e:
            logger.error(f"Failed to mark notification {notification_id} as read: {e}")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to mark notification as read"
            )
    
    def mark_all_notifications_as_read(self, db: Session, user_id: int) -> Dict[str, Any]:
        """Mark all user's notifications as read"""
        try:
            count = push_notification_service.mark_all_notifications_as_read(db, user_id)
            
            return {
                "message": f"Marked {count} notifications as read",
                "count": count
            }
            
        except Exception as e:
            logger.error(f"Failed to mark all notifications as read for user {user_id}: {e}")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to mark notifications as read"
            )
    
    def get_notification_stats(self, db: Session, user_id: int) -> Dict[str, Any]:
        """Get user's notification statistics"""
        try:
            stats = push_notification_service.get_notification_stats(db, user_id)
            
            # Format recent notifications
            recent_notifications = [
                {
                    "id": notif.id,
                    "type": notif.type.value,
                    "title": notif.title,
                    "body": notif.body,
                    "icon_url": notif.icon_url,
                    "action_url": notif.action_url,
                    "status": notif.status.value,
                    "read_at": notif.read_at,
                    "created_at": notif.created_at
                }
                for notif in stats["recent_notifications"]
            ]
            
            return {
                "total_notifications": stats["total_notifications"],
                "unread_count": stats["unread_count"],
                "notifications_by_type": stats["notifications_by_type"],
                "recent_notifications": recent_notifications
            }
            
        except Exception as e:
            logger.error(f"Failed to get notification stats for user {user_id}: {e}")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to retrieve notification statistics"
            )
    
    def get_notification_preferences(self, db: Session, user_id: int) -> Dict[str, Any]:
        """Get user's notification preferences"""
        try:
            preferences = db.query(NotificationPreference).filter(
                NotificationPreference.user_id == user_id
            ).first()
            
            if not preferences:
                # Create default preferences
                preferences = NotificationPreference(user_id=user_id)
                db.add(preferences)
                db.commit()
                db.refresh(preferences)
            
            return {
                "id": preferences.id,
                "user_id": preferences.user_id,
                "content_generated": preferences.content_generated,
                "content_failed": preferences.content_failed,
                "subscription_updated": preferences.subscription_updated,
                "account_verified": preferences.account_verified,
                "share_link_accessed": preferences.share_link_accessed,
                "system_announcements": preferences.system_announcements,
                "reminders": preferences.reminders,
                "push_notifications": preferences.push_notifications,
                "email_notifications": preferences.email_notifications,
                "quiet_hours_start": preferences.quiet_hours_start,
                "quiet_hours_end": preferences.quiet_hours_end,
                "quiet_hours_enabled": preferences.quiet_hours_enabled,
                "created_at": preferences.created_at,
                "updated_at": preferences.updated_at
            }
            
        except Exception as e:
            logger.error(f"Failed to get notification preferences for user {user_id}: {e}")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to retrieve notification preferences"
            )
    
    def update_notification_preferences(self, db: Session, user_id: int, update_data: NotificationPreferenceUpdate) -> Dict[str, Any]:
        """Update user's notification preferences"""
        try:
            preferences = db.query(NotificationPreference).filter(
                NotificationPreference.user_id == user_id
            ).first()
            
            if not preferences:
                preferences = NotificationPreference(user_id=user_id)
                db.add(preferences)
            
            # Update fields
            update_dict = update_data.dict(exclude_unset=True)
            for field, value in update_dict.items():
                setattr(preferences, field, value)
            
            db.commit()
            db.refresh(preferences)
            
            return self.get_notification_preferences(db, user_id)
            
        except Exception as e:
            logger.error(f"Failed to update notification preferences for user {user_id}: {e}")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to update notification preferences"
            )
    
    def send_test_notification(self, db: Session, user_id: int, test_data: TestNotificationRequest) -> Dict[str, Any]:
        """Send a test notification to user"""
        try:
            notification_data = {
                'user_id': user_id,
                'type': 'SYSTEM_ANNOUNCEMENT',
                'title': test_data.title,
                'body': test_data.body,
                'icon_url': test_data.icon_url,
                'action_url': test_data.action_url
            }
            
            result = push_notification_service.send_notification_to_user(db, user_id, notification_data)
            
            return {
                "message": "Test notification sent successfully" if result.get('sent') else "Failed to send test notification",
                "sent": result.get('sent', False),
                "reason": result.get('reason'),
                "notification_id": result.get('notification_id'),
                "devices_sent": result.get('devices_sent', 0),
                "total_devices": result.get('total_devices', 0)
            }
            
        except Exception as e:
            logger.error(f"Failed to send test notification to user {user_id}: {e}")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to send test notification"
            )
    
    def send_bulk_notification(self, db: Session, request_data: SendNotificationRequest) -> Dict[str, Any]:
        """Send notification to multiple users (admin only)"""
        try:
            notification_data = {
                'type': request_data.type.value,
                'title': request_data.title,
                'body': request_data.body,
                'icon_url': request_data.icon_url,
                'image_url': request_data.image_url,
                'action_url': request_data.action_url,
                'action_data': request_data.action_data,
                'scheduled_for': request_data.scheduled_for,
                'expires_at': request_data.expires_at
            }
            
            # If no user_ids specified, send to all users with push subscriptions
            user_ids = request_data.user_ids
            if not user_ids:
                from database.models import User
                users_with_subscriptions = db.query(User.id).join(PushSubscription).filter(
                    PushSubscription.is_active == True
                ).distinct().all()
                user_ids = [user.id for user in users_with_subscriptions]
            
            if not user_ids:
                return {
                    "message": "No users found with active push subscriptions",
                    "total_users": 0,
                    "successful_sends": 0,
                    "failed_sends": 0
                }
            
            result = push_notification_service.send_bulk_notification(db, user_ids, notification_data)
            
            return {
                "message": f"Bulk notification sent to {result['successful_sends']}/{result['total_users']} users",
                "total_users": result["total_users"],
                "successful_sends": result["successful_sends"],
                "failed_sends": result["failed_sends"],
                "notification_ids": result["notification_ids"],
                "errors": result["errors"][:10]  # Limit error messages to prevent large responses
            }
            
        except Exception as e:
            logger.error(f"Failed to send bulk notification: {e}")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to send bulk notification"
            )
    
    # Helper methods for automatic notifications
    def notify_content_generated(self, db: Session, user_id: int, content_id: int, content_title: str) -> None:
        """Send notification when content is generated"""
        try:
            print(f"🔔 [notify_content_generated] Starting notification for user {user_id}, content {content_id}")
            
            notification_data = {
                'user_id': user_id,
                'type': 'CONTENT_GENERATED',
                'title': 'Content Generated Successfully! 🎉',
                'body': f'Your content "{content_title[:50]}..." is ready to view.',
                'icon_url': '/icons/content-ready.png',
                'action_url': f'/content/{content_id}',
                'content_id': content_id
            }
            
            print(f"📧 [notify_content_generated] Notification data: {notification_data}")
            
            result = push_notification_service.send_notification_to_user(db, user_id, notification_data)
            print(f"📤 [notify_content_generated] Push notification service result: {result}")
            
        except Exception as e:
            print(f"❌ [notify_content_generated] Failed to send content generated notification: {e}")
            import traceback
            traceback.print_exc()
            logger.error(f"Failed to send content generated notification: {e}")
    
    def notify_content_failed(self, db: Session, user_id: int, content_title: str, error_message: str) -> None:
        """Send notification when content generation fails"""
        try:
            notification_data = {
                'user_id': user_id,
                'type': 'CONTENT_FAILED',
                'title': 'Content Generation Failed ❌',
                'body': f'Failed to generate "{content_title[:50]}...". Please try again.',
                'icon_url': '/icons/content-error.png',
                'action_url': '/generate'
            }
            
            push_notification_service.send_notification_to_user(db, user_id, notification_data)
            
        except Exception as e:
            logger.error(f"Failed to send content failed notification: {e}")
    
    def notify_subscription_updated(self, db: Session, user_id: int, new_tier: str) -> None:
        """Send notification when subscription is updated"""
        try:
            notification_data = {
                'user_id': user_id,
                'type': 'SUBSCRIPTION_UPDATED',
                'title': 'Subscription Updated! 🚀',
                'body': f'Your subscription has been upgraded to {new_tier}. Enjoy your new features!',
                'icon_url': '/icons/subscription.png',
                'action_url': '/settings?tab=billing'
            }
            
            push_notification_service.send_notification_to_user(db, user_id, notification_data)
            
        except Exception as e:
            logger.error(f"Failed to send subscription updated notification: {e}")
    
    def notify_account_verified(self, db: Session, user_id: int) -> None:
        """Send notification when account is verified"""
        try:
            notification_data = {
                'user_id': user_id,
                'type': 'ACCOUNT_VERIFIED',
                'title': 'Account Verified! ✅',
                'body': 'Your email has been verified successfully. Welcome to Afterword!',
                'icon_url': '/icons/verified.png',
                'action_url': '/dashboard'
            }
            
            push_notification_service.send_notification_to_user(db, user_id, notification_data)
            
        except Exception as e:
            logger.error(f"Failed to send account verified notification: {e}")

# Create singleton instance
notification_controller = NotificationController()