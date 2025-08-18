import json
import asyncio
import os
from typing import List, Dict, Any, Optional, Union
from datetime import datetime, timedelta
from sqlalchemy.orm import Session
from sqlalchemy import and_, or_

# Firebase imports (will need to install firebase-admin)
try:
    import firebase_admin
    from firebase_admin import credentials, messaging
    FIREBASE_AVAILABLE = True
except ImportError:
    FIREBASE_AVAILABLE = False
    print("Warning: firebase-admin not installed. Push notifications will be disabled.")

from database.models import (
    PushSubscription, Notification, NotificationDelivery, 
    NotificationPreference, NotificationType, NotificationStatus, DeviceType
)
from api.utils.logger import logger
from core.config import config

class PushNotificationService:
    def __init__(self):
        self.firebase_app = None
        self.is_initialized = False
        self._initialize_firebase()
    
    def _initialize_firebase(self):
        """Initialize Firebase Admin SDK"""
        if not FIREBASE_AVAILABLE:
            logger.warning("Firebase Admin SDK not available. Push notifications disabled.")
            return
            
        try:
            # Initialize Firebase if not already done
            if not firebase_admin._apps:
                # Get Firebase configuration from environment variables
                firebase_credentials_path = os.getenv('FIREBASE_CREDENTIALS_PATH')
                firebase_project_id = os.getenv('FIREBASE_PROJECT_ID')
                firebase_storage_bucket = os.getenv('FIREBASE_STORAGE_BUCKET')
                
                if firebase_credentials_path and os.path.exists(firebase_credentials_path):
                    # Initialize with service account key file
                    cred = credentials.Certificate(firebase_credentials_path)
                    firebase_config = {}
                    if firebase_project_id:
                        firebase_config['projectId'] = firebase_project_id
                    if firebase_storage_bucket:
                        firebase_config['storageBucket'] = firebase_storage_bucket
                    
                    self.firebase_app = firebase_admin.initialize_app(cred, firebase_config)
                elif firebase_project_id:
                    # Initialize with default credentials (for production)
                    cred = credentials.ApplicationDefault()
                    self.firebase_app = firebase_admin.initialize_app(cred, {
                        'projectId': firebase_project_id
                    })
                else:
                    logger.warning("Firebase credentials not configured. Push notifications disabled.")
                    return
                    
                self.is_initialized = True
                logger.info("Firebase Admin SDK initialized successfully")
            else:
                self.firebase_app = firebase_admin.get_app()
                self.is_initialized = True
                
        except Exception as e:
            logger.error(f"Failed to initialize Firebase: {e}")
            self.is_initialized = False
    
    def register_device(self, db: Session, user_id: int, device_data: Dict[str, Any]) -> PushSubscription:
        """Register a device for push notifications"""
        try:
            # Check if device token already exists for this user
            existing_subscription = db.query(PushSubscription).filter(
                and_(
                    PushSubscription.user_id == user_id,
                    PushSubscription.device_token == device_data['device_token']
                )
            ).first()
            
            if existing_subscription:
                # Update existing subscription
                existing_subscription.device_type = DeviceType(device_data.get('device_type', 'WEB'))
                existing_subscription.device_name = device_data.get('device_name')
                existing_subscription.user_agent = device_data.get('user_agent')
                existing_subscription.endpoint = device_data.get('endpoint')
                existing_subscription.p256dh_key = device_data.get('p256dh_key')
                existing_subscription.auth_key = device_data.get('auth_key')
                existing_subscription.is_active = True
                existing_subscription.last_used = datetime.utcnow()
                
                db.commit()
                db.refresh(existing_subscription)
                return existing_subscription
            
            # Create new subscription
            subscription = PushSubscription(
                user_id=user_id,
                device_token=device_data['device_token'],
                device_type=DeviceType(device_data.get('device_type', 'WEB')),
                device_name=device_data.get('device_name'),
                user_agent=device_data.get('user_agent'),
                endpoint=device_data.get('endpoint'),
                p256dh_key=device_data.get('p256dh_key'),
                auth_key=device_data.get('auth_key'),
                last_used=datetime.utcnow()
            )
            
            db.add(subscription)
            db.commit()
            db.refresh(subscription)
            
            logger.info(f"Device registered for user {user_id}: {device_data.get('device_type', 'WEB')}")
            return subscription
            
        except Exception as e:
            db.rollback()
            logger.error(f"Failed to register device for user {user_id}: {e}")
            raise
    
    def unregister_device(self, db: Session, user_id: int, device_token: str) -> bool:
        """Unregister a device"""
        try:
            subscription = db.query(PushSubscription).filter(
                and_(
                    PushSubscription.user_id == user_id,
                    PushSubscription.device_token == device_token
                )
            ).first()
            
            if subscription:
                db.delete(subscription)
                db.commit()
                logger.info(f"Device unregistered for user {user_id}")
                return True
            
            return False
            
        except Exception as e:
            db.rollback()
            logger.error(f"Failed to unregister device for user {user_id}: {e}")
            raise
    
    def get_user_subscriptions(self, db: Session, user_id: int) -> List[PushSubscription]:
        """Get all active subscriptions for a user"""
        return db.query(PushSubscription).filter(
            and_(
                PushSubscription.user_id == user_id,
                PushSubscription.is_active == True
            )
        ).all()
    
    def create_notification(self, db: Session, notification_data: Dict[str, Any]) -> Notification:
        """Create a notification record"""
        try:
            notification = Notification(
                user_id=notification_data['user_id'],
                type=NotificationType(notification_data['type']),
                title=notification_data['title'],
                body=notification_data['body'],
                icon_url=notification_data.get('icon_url'),
                image_url=notification_data.get('image_url'),
                action_url=notification_data.get('action_url'),
                action_data=json.dumps(notification_data.get('action_data')) if notification_data.get('action_data') else None,
                content_id=notification_data.get('content_id'),
                folder_id=notification_data.get('folder_id'),
                share_link_id=notification_data.get('share_link_id'),
                scheduled_for=notification_data.get('scheduled_for'),
                expires_at=notification_data.get('expires_at')
            )
            
            db.add(notification)
            db.commit()
            db.refresh(notification)
            
            return notification
            
        except Exception as e:
            db.rollback()
            logger.error(f"Failed to create notification: {e}")
            raise
    
    def send_notification_to_user(self, db: Session, user_id: int, notification_data: Dict[str, Any]) -> Dict[str, Any]:
        """Send notification to a specific user"""
        try:
            print(f"🚀 [send_notification_to_user] Starting for user {user_id}, type: {notification_data.get('type')}")
            
            # Check user's notification preferences
            preferences = self._get_user_preferences(db, user_id)
            print(f"👤 [send_notification_to_user] User preferences: {preferences}")
            
            if not self._should_send_notification(preferences, notification_data['type']):
                print(f"🚫 [send_notification_to_user] Notification blocked by user preferences")
                return {"sent": False, "reason": "User preferences disabled this notification type"}
            
            # Check quiet hours
            if self._is_quiet_hours(preferences):
                print(f"🌙 [send_notification_to_user] Currently in quiet hours")
                # Schedule for later or skip based on notification type
                if notification_data['type'] in ['SYSTEM_ANNOUNCEMENT', 'REMINDER']:
                    notification_data['scheduled_for'] = self._get_next_active_time(preferences)
                else:
                    return {"sent": False, "reason": "Quiet hours active"}
            
            print(f"📝 [send_notification_to_user] Creating notification record...")
            # Create notification record
            notification = self.create_notification(db, notification_data)
            print(f"✅ [send_notification_to_user] Notification record created with ID: {notification.id}")
            
            # Get user's active subscriptions
            subscriptions = self.get_user_subscriptions(db, user_id)
            print(f"📱 [send_notification_to_user] Found {len(subscriptions)} active subscriptions for user {user_id}")
            
            if not subscriptions:
                print(f"❌ [send_notification_to_user] No active push subscriptions found for user {user_id}")
                return {"sent": False, "reason": "No active subscriptions found"}
            
            # Send to all user's devices
            results = []
            for subscription in subscriptions:
                result = self._send_to_device(db, notification, subscription)
                results.append(result)
            
            # Update notification status
            if any(r.get('success') for r in results):
                notification.status = NotificationStatus.SENT
                notification.sent_at = datetime.utcnow()
            else:
                notification.status = NotificationStatus.FAILED
                notification.error_message = "Failed to send to any device"
            
            db.commit()
            
            return {
                "sent": True,
                "notification_id": notification.id,
                "devices_sent": len([r for r in results if r.get('success')]),
                "total_devices": len(subscriptions),
                "results": results
            }
            
        except Exception as e:
            logger.error(f"Failed to send notification to user {user_id}: {e}")
            raise
    
    def send_bulk_notification(self, db: Session, user_ids: List[int], notification_data: Dict[str, Any]) -> Dict[str, Any]:
        """Send notification to multiple users"""
        results = {
            "total_users": len(user_ids),
            "successful_sends": 0,
            "failed_sends": 0,
            "notification_ids": [],
            "errors": []
        }
        
        for user_id in user_ids:
            try:
                user_notification_data = notification_data.copy()
                user_notification_data['user_id'] = user_id
                
                result = self.send_notification_to_user(db, user_id, user_notification_data)
                
                if result.get('sent'):
                    results["successful_sends"] += 1
                    results["notification_ids"].append(result.get('notification_id'))
                else:
                    results["failed_sends"] += 1
                    results["errors"].append(f"User {user_id}: {result.get('reason', 'Unknown error')}")
                    
            except Exception as e:
                results["failed_sends"] += 1
                results["errors"].append(f"User {user_id}: {str(e)}")
        
        return results
    
    def _send_to_device(self, db: Session, notification: Notification, subscription: PushSubscription) -> Dict[str, Any]:
        """Send notification to a specific device"""
        print(f"🚀 [_send_to_device] Starting notification send for subscription {subscription.id}")
        print(f"📱 [_send_to_device] Device type: {subscription.device_type}")
        print(f"🔑 [_send_to_device] Has endpoint: {bool(subscription.endpoint)}")
        print(f"🔑 [_send_to_device] Has p256dh_key: {bool(subscription.p256dh_key)}")
        print(f"🔑 [_send_to_device] Has auth_key: {bool(subscription.auth_key)}")
        print(f"🎫 [_send_to_device] Device token (first 20 chars): {subscription.device_token[:20]}...")
        
        # For Firebase, always use FCM for web subscriptions
        # The device_token contains the FCM registration token
        print(f"📲 [_send_to_device] Using Firebase FCM for subscription {subscription.id}")
        return self._send_fcm(db, notification, subscription)
    
    def _send_web_push(self, db: Session, notification: Notification, subscription: PushSubscription) -> Dict[str, Any]:
        """Send Web Push notification"""
        try:
            # Import pywebpush for Web Push
            try:
                from pywebpush import webpush, WebPushException
            except ImportError:
                return {"success": False, "error": "pywebpush not available"}
            
            print(f"🌐 [_send_web_push] Starting Web Push for subscription {subscription.id}")
            
            # Create delivery record
            delivery = NotificationDelivery(
                notification_id=notification.id,
                subscription_id=subscription.id
            )
            db.add(delivery)
            db.commit()
            db.refresh(delivery)
            
            # Prepare notification payload
            payload_data = {
                'title': notification.title,
                'body': notification.body,
                'icon': notification.icon_url or '/favicon.ico',
                'image': notification.image_url,
                'badge': '/badge.png',
                'tag': f"notification-{notification.id}",
                'data': {
                    'notification_id': str(notification.id),
                    'type': notification.type.value,
                    'action_url': notification.action_url or '',
                    'timestamp': datetime.utcnow().isoformat()
                }
            }
            
            # Add action data if available
            if notification.action_data:
                try:
                    action_data = json.loads(notification.action_data)
                    payload_data['data'].update(action_data)
                except:
                    pass
            
            print(f"📦 [_send_web_push] Payload prepared for: {payload_data['title']}")
            
            # Ensure we have the required subscription data
            if not subscription.endpoint or not subscription.p256dh_key or not subscription.auth_key:
                error_msg = "Missing Web Push subscription data (endpoint, p256dh_key, or auth_key)"
                print(f"❌ [_send_web_push] {error_msg}")
                delivery.status = NotificationStatus.FAILED
                delivery.error_message = error_msg
                db.commit()
                return {"success": False, "error": error_msg}
            
            # Prepare subscription info for Web Push
            subscription_data = {
                'endpoint': subscription.endpoint,
                'keys': {
                    'p256dh': subscription.p256dh_key,
                    'auth': subscription.auth_key
                }
            }
            
            print(f"🔗 [_send_web_push] Endpoint: {subscription.endpoint[:50]}...")
            print(f"🔐 [_send_web_push] p256dh key (first 20 chars): {subscription.p256dh_key[:20]}...")
            print(f"🔐 [_send_web_push] auth key (first 20 chars): {subscription.auth_key[:20]}...")
            
            # Get VAPID key from environment - use the same key as frontend
            vapid_public_key = os.getenv('FIREBASE_VAPID_KEY', 'BL9gvgBna0QfasehJJ9go2TeRD7CY3r9ob9rwN_Xy6HGU-6XHdYBhJhNRo4sofxXKFc9WcdX1JzEydOyaNoU0tI')
            vapid_private_key = os.getenv('FIREBASE_VAPID_PRIVATE_KEY')
            
            sender_email = os.getenv('SENDER_EMAIL', 'admin@yourdomain.com')
            vapid_claims = {
                "sub": f"mailto:{sender_email}"
            }
            
            print(f"📧 [_send_web_push] SENDER_EMAIL: {sender_email}")
            print(f"🔐 [_send_web_push] VAPID claims: {vapid_claims}")
            print(f"🔑 [_send_web_push] Has private key: {bool(vapid_private_key)}")
            
            # Send Web Push notification with VAPID
            try:
                if vapid_private_key:
                    response = webpush(
                        subscription_info=subscription_data,
                        data=json.dumps(payload_data),
                        vapid_private_key=vapid_private_key,
                        vapid_claims=vapid_claims
                    )
                else:
                    # Fallback: try without VAPID for testing
                    print(f"⚠️ [_send_web_push] No VAPID private key found, trying without VAPID")
                    response = webpush(
                        subscription_info=subscription_data,
                        data=json.dumps(payload_data)
                    )
                
                print(f"✅ [_send_web_push] Web Push sent successfully")
                
                # Update delivery record
                delivery.status = NotificationStatus.SENT
                delivery.sent_at = datetime.utcnow()
                delivery.fcm_message_id = "webpush_sent"
                delivery.fcm_response = json.dumps({"status": "sent", "method": "webpush"})
                
                # Update subscription last used
                subscription.last_used = datetime.utcnow()
                
                db.commit()
                
                logger.info(f"Web Push notification sent successfully to subscription {subscription.id}")
                return {"success": True, "message_id": "webpush_sent", "delivery_id": delivery.id}
                
            except WebPushException as wpe:
                error_msg = f"Web Push error: {wpe}"
                print(f"❌ [_send_web_push] WebPushException: {wpe}")
                
                # Check if subscription is invalid
                if wpe.response and wpe.response.status_code in [410, 404]:
                    subscription.is_active = False
                    error_msg = "Subscription expired or invalid"
                
                delivery.status = NotificationStatus.FAILED
                delivery.error_message = error_msg
                db.commit()
                
                logger.warning(f"Web Push failed for subscription {subscription.id}: {error_msg}")
                return {"success": False, "error": error_msg}
                
        except Exception as e:
            error_msg = str(e)
            print(f"💥 [_send_web_push] Exception: {e}")
            
            delivery.status = NotificationStatus.FAILED
            delivery.error_message = error_msg
            db.commit()
            
            logger.error(f"Failed to send Web Push notification to subscription {subscription.id}: {e}")
            return {"success": False, "error": error_msg}
    
    def _send_fcm(self, db: Session, notification: Notification, subscription: PushSubscription) -> Dict[str, Any]:
        """Send Firebase FCM notification"""
        if not self.is_initialized:
            return {"success": False, "error": "Firebase not initialized"}
        
        try:
            # Create delivery record
            delivery = NotificationDelivery(
                notification_id=notification.id,
                subscription_id=subscription.id
            )
            db.add(delivery)
            db.commit()
            db.refresh(delivery)
            
            # Extract FCM token from device_token
            # The device_token might be a base64-encoded Web Push subscription or a direct FCM token
            fcm_token = subscription.device_token
            
            # Try to extract FCM token from Web Push subscription if needed
            if subscription.device_token and subscription.device_token.startswith('eyJ'):
                try:
                    import base64
                    # Add padding if needed
                    token = subscription.device_token
                    missing_padding = len(token) % 4
                    if missing_padding:
                        token += '=' * (4 - missing_padding)
                    
                    decoded_data = base64.b64decode(token)
                    subscription_data = json.loads(decoded_data.decode('utf-8'))
                    
                    # Extract FCM token from endpoint
                    if 'endpoint' in subscription_data:
                        endpoint = subscription_data['endpoint']
                        if 'fcm.googleapis.com/fcm/send/' in endpoint:
                            fcm_token = endpoint.split('fcm.googleapis.com/fcm/send/')[-1]
                            print(f"📱 [_send_fcm] Extracted FCM token from endpoint: {fcm_token[:20]}...")
                except Exception as e:
                    print(f"⚠️ [_send_fcm] Failed to extract FCM token, using original device_token: {e}")
                    pass
            
            print(f"🎯 [_send_fcm] Using FCM token: {fcm_token[:20]}...")
            
            # Prepare FCM message
            message_data = {
                'notification_id': str(notification.id),
                'type': notification.type.value,
                'action_url': notification.action_url or '',
            }
            
            if notification.action_data:
                try:
                    action_data = json.loads(notification.action_data)
                    message_data.update(action_data)
                except:
                    pass
            
            # Create FCM message with conditional webpush config
            webpush_config = None
            if subscription.device_type == DeviceType.WEB:
                webpush_notification = messaging.WebpushNotification(
                    title=notification.title,
                    body=notification.body,
                    icon=notification.icon_url or '/favicon.ico',
                    image=notification.image_url,
                    badge='/badge.png',
                    tag=f"notification-{notification.id}",
                    renotify=True,
                    require_interaction=notification.type.value in ['SYSTEM_ANNOUNCEMENT', 'ACCOUNT_VERIFIED']
                )
                
                # Only add FCM options with link if it's a valid HTTPS URL
                fcm_options = None
                if notification.action_url and notification.action_url.startswith('https://'):
                    print(f"✅ [_send_fcm] Adding FCM link: {notification.action_url}")
                    fcm_options = messaging.WebpushFCMOptions(link=notification.action_url)
                else:
                    print(f"⚠️ [_send_fcm] Skipping FCM link (not HTTPS): {notification.action_url}")
                
                webpush_config = messaging.WebpushConfig(
                    notification=webpush_notification,
                    fcm_options=fcm_options
                )
            
            message = messaging.Message(
                notification=messaging.Notification(
                    title=notification.title,
                    body=notification.body,
                    image=notification.image_url
                ),
                data=message_data,
                token=fcm_token,
                webpush=webpush_config
            )
            
            # Send message
            response = messaging.send(message)
            
            # Update delivery record
            delivery.status = NotificationStatus.SENT
            delivery.sent_at = datetime.utcnow()
            delivery.fcm_message_id = response
            delivery.fcm_response = json.dumps({"message_id": response})
            
            # Update subscription last used
            subscription.last_used = datetime.utcnow()
            
            db.commit()
            
            logger.info(f"FCM notification sent successfully to device {subscription.device_token[:10]}...")
            return {"success": True, "message_id": response, "delivery_id": delivery.id}
            
        except messaging.UnregisteredError:
            # Device token is invalid, deactivate subscription
            subscription.is_active = False
            delivery.status = NotificationStatus.FAILED
            delivery.error_message = "Device token unregistered - please re-register for push notifications"
            db.commit()
            
            logger.warning(f"Device token unregistered: {subscription.device_token[:10]}... - User needs to re-register")
            return {"success": False, "error": "Device token unregistered - please re-register for push notifications in browser"}
            
        except Exception as e:
            delivery.status = NotificationStatus.FAILED
            delivery.error_message = str(e)
            db.commit()
            
            logger.error(f"Failed to send FCM notification to device {subscription.device_token[:10]}...: {e}")
            return {"success": False, "error": str(e)}
    
    def _get_user_preferences(self, db: Session, user_id: int) -> Optional[NotificationPreference]:
        """Get user's notification preferences"""
        return db.query(NotificationPreference).filter(
            NotificationPreference.user_id == user_id
        ).first()
    
    def _should_send_notification(self, preferences: Optional[NotificationPreference], notification_type: str) -> bool:
        """Check if notification should be sent based on user preferences"""
        if not preferences:
            return True  # Default to sending if no preferences set
        
        if not preferences.push_notifications:
            return False
        
        # Check specific notification type preferences
        type_mapping = {
            'CONTENT_GENERATED': preferences.content_generated,
            'CONTENT_FAILED': preferences.content_failed,
            'SUBSCRIPTION_UPDATED': preferences.subscription_updated,
            'ACCOUNT_VERIFIED': preferences.account_verified,
            'SHARE_LINK_ACCESSED': preferences.share_link_accessed,
            'SYSTEM_ANNOUNCEMENT': preferences.system_announcements,
            'REMINDER': preferences.reminders,
        }
        
        return type_mapping.get(notification_type, True)
    
    def _is_quiet_hours(self, preferences: Optional[NotificationPreference]) -> bool:
        """Check if current time is within user's quiet hours"""
        if not preferences or not preferences.quiet_hours_enabled:
            return False
        
        from datetime import time
        current_time = datetime.now().time()
        
        try:
            start_time = datetime.strptime(preferences.quiet_hours_start, "%H:%M").time()
            end_time = datetime.strptime(preferences.quiet_hours_end, "%H:%M").time()
            
            if start_time <= end_time:
                # Same day quiet hours (e.g., 14:00 to 18:00)
                return start_time <= current_time <= end_time
            else:
                # Overnight quiet hours (e.g., 22:00 to 08:00)
                return current_time >= start_time or current_time <= end_time
                
        except ValueError:
            return False
    
    def _get_next_active_time(self, preferences: NotificationPreference) -> datetime:
        """Get the next time outside quiet hours"""
        try:
            end_time = datetime.strptime(preferences.quiet_hours_end, "%H:%M").time()
            tomorrow = datetime.now().replace(hour=end_time.hour, minute=end_time.minute, second=0, microsecond=0)
            
            if tomorrow <= datetime.now():
                tomorrow += timedelta(days=1)
                
            return tomorrow
        except ValueError:
            return datetime.now() + timedelta(hours=1)
    
    def get_user_notifications(self, db: Session, user_id: int, skip: int = 0, limit: int = 20, unread_only: bool = False) -> List[Notification]:
        """Get user's notifications"""
        query = db.query(Notification).filter(Notification.user_id == user_id)
        
        if unread_only:
            query = query.filter(Notification.read_at.is_(None))
        
        return query.order_by(Notification.created_at.desc()).offset(skip).limit(limit).all()
    
    def mark_notification_as_read(self, db: Session, user_id: int, notification_id: int) -> bool:
        """Mark a notification as read"""
        try:
            notification = db.query(Notification).filter(
                and_(
                    Notification.id == notification_id,
                    Notification.user_id == user_id
                )
            ).first()
            
            if notification and not notification.read_at:
                notification.read_at = datetime.utcnow()
                db.commit()
                return True
            
            return False
            
        except Exception as e:
            db.rollback()
            logger.error(f"Failed to mark notification as read: {e}")
            raise
    
    def mark_all_notifications_as_read(self, db: Session, user_id: int) -> int:
        """Mark all user's notifications as read"""
        try:
            count = db.query(Notification).filter(
                and_(
                    Notification.user_id == user_id,
                    Notification.read_at.is_(None)
                )
            ).update({"read_at": datetime.utcnow()})
            
            db.commit()
            return count
            
        except Exception as e:
            db.rollback()
            logger.error(f"Failed to mark all notifications as read: {e}")
            raise
    
    def get_notification_stats(self, db: Session, user_id: int) -> Dict[str, Any]:
        """Get user's notification statistics"""
        total_count = db.query(Notification).filter(Notification.user_id == user_id).count()
        unread_count = db.query(Notification).filter(
            and_(
                Notification.user_id == user_id,
                Notification.read_at.is_(None)
            )
        ).count()
        
        # Get counts by type
        from sqlalchemy import func
        type_counts = db.query(
            Notification.type,
            func.count(Notification.id).label('count')
        ).filter(
            Notification.user_id == user_id
        ).group_by(Notification.type).all()
        
        type_stats = {str(type_enum): count for type_enum, count in type_counts}
        
        # Get recent notifications
        recent_notifications = self.get_user_notifications(db, user_id, limit=5)
        
        return {
            "total_notifications": total_count,
            "unread_count": unread_count,
            "notifications_by_type": type_stats,
            "recent_notifications": recent_notifications
        }

# Create singleton instance
push_notification_service = PushNotificationService()