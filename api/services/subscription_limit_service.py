from sqlalchemy.orm import Session
from sqlalchemy import func
from database.models import User, Content, ContentFolder, ShareLink, SubscriptionTier
from datetime import datetime, timedelta
from typing import Dict, Tuple, Optional
from fastapi import HTTPException, status

class SubscriptionLimitService:
    """Service for checking subscription-based usage limits"""
    
    def __init__(self):
        pass
    
    def _get_subscription_limits(self, user: User) -> Dict:
        """Get limits based on user's subscription tier"""
        # Define limits per subscription tier
        SUBSCRIPTION_LIMITS = {
            SubscriptionTier.FREE: {
                "content_generation_limit": 5,
                "folder_limit": 3,
                "share_links_limit": 2,
                "export_limit": 3
            },
            SubscriptionTier.ESSENTIAL: {
                "content_generation_limit": 50,
                "folder_limit": 10,
                "share_links_limit": 10,
                "export_limit": 25
            },
            SubscriptionTier.ADVANCED: {
                "content_generation_limit": 200,
                "folder_limit": 25,
                "share_links_limit": 50,
                "export_limit": 100
            },
            SubscriptionTier.PREMIUM: {
                "content_generation_limit": -1,  # Unlimited
                "folder_limit": -1,  # Unlimited
                "share_links_limit": -1,  # Unlimited
                "export_limit": -1  # Unlimited
            }
        }
        
        return SUBSCRIPTION_LIMITS.get(user.subscription_tier, SUBSCRIPTION_LIMITS[SubscriptionTier.FREE])
    
    def _get_current_usage(self, db: Session, user_id: int) -> Dict:
        """Get current usage for the user this month"""
        # Calculate current month usage
        start_of_month = datetime.now().replace(day=1, hour=0, minute=0, second=0, microsecond=0)
        
        # Count current usage
        content_used = db.query(func.count(Content.id)).filter(
            Content.user_id == user_id,
            Content.is_deleted == False,
            Content.created_at >= start_of_month
        ).scalar() or 0
        
        folders_used = db.query(func.count(ContentFolder.id)).filter(
            ContentFolder.user_id == user_id,
            ContentFolder.is_deleted == False
        ).scalar() or 0
        
        share_links_used = db.query(func.count(ShareLink.id)).filter(
            ShareLink.user_id == user_id,
            ShareLink.is_deleted == False,
            ShareLink.created_at >= start_of_month
        ).scalar() or 0
        
        # Count export usage from logs
        from database.models import UsageLog
        export_used = db.query(func.count(UsageLog.id)).filter(
            UsageLog.user_id == user_id,
            UsageLog.action.in_(['export_pdf', 'export_docx', 'export_content']),
            UsageLog.created_at >= start_of_month
        ).scalar() or 0
        
        return {
            "content_generation_used": content_used,
            "folder_used": folders_used,
            "share_links_used": share_links_used,
            "export_used": export_used
        }
    
    def check_usage_limit(self, db: Session, user: User, action: str) -> Tuple[bool, str, Dict]:
        """
        Check if user can perform action based on subscription limits
        
        Returns:
            Tuple[bool, str, Dict]: (can_perform, message, usage_info)
        """
        limits = self._get_subscription_limits(user)
        usage = self._get_current_usage(db, user.id)
        
        action_mapping = {
            "generate_content": ("content_generation_limit", "content_generation_used"),
            "create_folder": ("folder_limit", "folder_used"),
            "create_share_link": ("share_links_limit", "share_links_used"),
            "export_content": ("export_limit", "export_used")
        }
        
        if action not in action_mapping:
            return True, "Action allowed", {}
        
        limit_key, used_key = action_mapping[action]
        limit = limits[limit_key]
        used = usage[used_key]
        
        # -1 means unlimited
        if limit == -1:
            return True, "Unlimited usage", {
                "limit": "unlimited",
                "used": used,
                "remaining": "unlimited"
            }
        
        if used >= limit:
            return False, f"Usage limit reached ({used}/{limit}). Please upgrade your plan to increase your limits.", {
                "limit": limit,
                "used": used,
                "remaining": 0
            }
        
        return True, f"Usage within limits ({used}/{limit})", {
            "limit": limit,
            "used": used,
            "remaining": limit - used
        }
    
    def enforce_usage_limit(self, db: Session, user: User, action: str) -> Dict:
        """
        Enforce usage limit and raise HTTPException if exceeded
        
        Returns:
            Dict: Usage information if allowed
        """
        can_perform, message, usage_info = self.check_usage_limit(db, user, action)
        
        if not can_perform:
            raise HTTPException(
                status_code=status.HTTP_402_PAYMENT_REQUIRED,
                detail=message
            )
        
        return usage_info
    
    def get_all_usage_limits(self, db: Session, user: User) -> Dict:
        """Get all usage limits and current usage for the user"""
        limits = self._get_subscription_limits(user)
        usage = self._get_current_usage(db, user.id)
        
        result = {}
        
        for action, (limit_key, used_key) in {
            "generate_content": ("content_generation_limit", "content_generation_used"),
            "create_folder": ("folder_limit", "folder_used"), 
            "create_share_link": ("share_links_limit", "share_links_used"),
            "export_content": ("export_limit", "export_used")
        }.items():
            limit = limits[limit_key]
            used = usage[used_key]
            
            result[action] = {
                "limit": "unlimited" if limit == -1 else limit,
                "used": used,
                "remaining": "unlimited" if limit == -1 else max(0, limit - used),
                "percentage_used": 0 if limit == -1 else (used / limit) * 100
            }
        
        return {
            "subscription_tier": user.subscription_tier.value,
            "limits": result,
            "reset_date": (datetime.now().replace(day=1, hour=0, minute=0, second=0, microsecond=0) + timedelta(days=32)).replace(day=1)
        }

# Global service instance
subscription_limit_service = SubscriptionLimitService()