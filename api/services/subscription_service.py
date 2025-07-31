from sqlalchemy.orm import Session
from sqlalchemy import func
from database.models import (
    User, UserSubscription, SubscriptionTier, Content, ContentFolder, ShareLink,
    SubscriptionPlan, SubscriptionPlanFeature
)
from datetime import datetime, timedelta
from typing import List, Dict, Optional
import uuid

class SubscriptionService:
    def __init__(self):
        pass
    
    def get_subscription_plans(self, db: Session) -> List[Dict]:
        """Get all available subscription plans"""
        plans = db.query(SubscriptionPlan).filter(
            SubscriptionPlan.is_active == True
        ).order_by(SubscriptionPlan.sort_order).all()
        
        result = []
        for plan in plans:
            # Get features for this plan
            features_query = db.query(SubscriptionPlanFeature).filter(
                SubscriptionPlanFeature.plan_id == plan.id
            ).order_by(SubscriptionPlanFeature.sort_order).all()
            
            features = [f.feature_text for f in features_query]
            
            # Build plan dict
            plan_dict = {
                "id": plan.id,
                "name": plan.name,
                "display_name": plan.display_name,
                "tier": plan.tier,
                "price_monthly": plan.price_monthly,
                "price_yearly": plan.price_yearly,
                "description": plan.description,
                "features": features,
                "limits": {
                    "content_generation_limit": plan.content_generation_limit,
                    "folder_limit": plan.folder_limit,
                    "share_links_limit": plan.share_links_limit,
                    "export_limit": plan.export_limit,
                    "content_types": ["BLOG", "NOTES", "ARTICLE", "TRANSLATION"] if plan.tier != SubscriptionTier.FREE else ["BLOG", "NOTES"]
                },
                "is_popular": plan.is_popular
            }
            result.append(plan_dict)
        
        return result
    
    def get_plan_by_id(self, db: Session, plan_id: str) -> Optional[Dict]:
        """Get a specific plan by ID"""
        plan = db.query(SubscriptionPlan).filter(
            SubscriptionPlan.id == plan_id,
            SubscriptionPlan.is_active == True
        ).first()
        
        if not plan:
            return None
        
        # Get features for this plan
        features_query = db.query(SubscriptionPlanFeature).filter(
            SubscriptionPlanFeature.plan_id == plan.id
        ).order_by(SubscriptionPlanFeature.sort_order).all()
        
        features = [f.feature_text for f in features_query]
        
        return {
            "id": plan.id,
            "name": plan.name,
            "display_name": plan.display_name,
            "tier": plan.tier,
            "price_monthly": plan.price_monthly,
            "price_yearly": plan.price_yearly,
            "description": plan.description,
            "features": features,
            "limits": {
                "content_generation_limit": plan.content_generation_limit,
                "folder_limit": plan.folder_limit,
                "share_links_limit": plan.share_links_limit,
                "export_limit": plan.export_limit,
                "content_types": ["BLOG", "NOTES", "ARTICLE", "TRANSLATION"] if plan.tier != SubscriptionTier.FREE else ["BLOG", "NOTES"]
            },
            "is_popular": plan.is_popular
        }
    
    def get_user_subscription_status(self, db: Session, user_id: int) -> Dict:
        """Get user's current subscription status"""
        user = db.query(User).filter(User.id == user_id, User.is_deleted == False).first()
        if not user:
            raise ValueError("User not found")
        
        # Get active subscription
        subscription = db.query(UserSubscription).filter(
            UserSubscription.user_id == user_id,
            UserSubscription.is_active == True
        ).first()
        
        current_plan = self.get_plan_by_id(db, user.subscription_tier.value.lower()) or self.get_plan_by_id(db, "free")
        
        status = {
            "current_tier": user.subscription_tier.value,
            "current_plan": current_plan,
            "is_active": subscription.is_active if subscription else True,  # Free is always active
            "starts_at": subscription.starts_at if subscription else user.created_at,
            "ends_at": subscription.ends_at if subscription else None,
            "auto_renew": True if subscription else False,
            "payment_method": None,  # TODO: Integrate with payment provider
            "next_billing_date": subscription.ends_at if subscription else None
        }
        
        return status
    
    def get_user_usage_limits(self, db: Session, user_id: int) -> Dict:
        """Get user's usage limits and current usage"""
        user = db.query(User).filter(User.id == user_id, User.is_deleted == False).first()
        if not user:
            raise ValueError("User not found")
        
        current_plan = self.get_plan_by_id(db, user.subscription_tier.value.lower()) or self.get_plan_by_id(db, "free")
        limits = current_plan["limits"]
        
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
            ShareLink.is_deleted == False
        ).scalar() or 0
        
        # TODO: Track export usage
        export_used = 0
        
        return {
            "content_generation_limit": limits["content_generation_limit"],
            "content_generation_used": content_used,
            "folder_limit": limits["folder_limit"],
            "folder_used": folders_used,
            "share_links_limit": limits["share_links_limit"],
            "share_links_used": share_links_used,
            "export_limit": limits["export_limit"],
            "export_used": export_used,
            "reset_date": (start_of_month + timedelta(days=32)).replace(day=1)  # Next month
        }
    
    def can_perform_action(self, db: Session, user_id: int, action: str) -> tuple[bool, str]:
        """Check if user can perform a specific action based on their plan limits"""
        limits = self.get_user_usage_limits(db, user_id)
        
        action_limits = {
            "generate_content": ("content_generation_limit", "content_generation_used"),
            "create_folder": ("folder_limit", "folder_used"),
            "create_share_link": ("share_links_limit", "share_links_used"),
            "export_content": ("export_limit", "export_used")
        }
        
        if action not in action_limits:
            return True, "Action allowed"
        
        limit_key, used_key = action_limits[action]
        limit = limits[limit_key]
        used = limits[used_key]
        
        # -1 means unlimited
        if limit == -1:
            return True, "Unlimited usage"
        
        if used >= limit:
            return False, f"Usage limit reached ({used}/{limit}). Please upgrade your plan."
        
        return True, f"Usage within limits ({used}/{limit})"
    
    def create_checkout_session(self, db: Session, user_id: int, plan_id: str, billing_cycle: str) -> Dict:
        """Create a checkout session for subscription upgrade"""
        user = db.query(User).filter(User.id == user_id, User.is_deleted == False).first()
        if not user:
            raise ValueError("User not found")
        
        plan = self.get_plan_by_id(db, plan_id)
        if not plan:
            raise ValueError("Plan not found")
        
        if plan_id == "free":
            raise ValueError("Cannot create checkout session for free plan")
        
        # Calculate price based on billing cycle
        price = plan["price_yearly"] if billing_cycle == "yearly" else plan["price_monthly"]
        
        # TODO: Integrate with Stripe or other payment provider
        # For now, return a mock checkout session
        session_id = str(uuid.uuid4())
        
        return {
            "checkout_session_id": session_id,
            "checkout_url": f"/checkout/{session_id}",  # Mock URL
            "plan": plan,
            "billing_cycle": billing_cycle,
            "amount": price,
            "currency": "USD"
        }
    
    def upgrade_user_subscription(self, db: Session, user_id: int, new_tier: SubscriptionTier) -> bool:
        """Upgrade user's subscription (called after successful payment)"""
        user = db.query(User).filter(User.id == user_id, User.is_deleted == False).first()
        if not user:
            return False
        
        # Update user tier
        user.subscription_tier = new_tier
        
        # Deactivate old subscription
        old_subscription = db.query(UserSubscription).filter(
            UserSubscription.user_id == user_id,
            UserSubscription.is_active == True
        ).first()
        
        if old_subscription:
            old_subscription.is_active = False
        
        # Create new subscription record
        new_subscription = UserSubscription(
            user_id=user_id,
            tier=new_tier,
            is_active=True,
            starts_at=datetime.utcnow(),
            ends_at=datetime.utcnow() + timedelta(days=30)  # Default to monthly
        )
        
        db.add(new_subscription)
        db.commit()
        
        return True
    
    def cancel_subscription(self, db: Session, user_id: int) -> bool:
        """Cancel user's subscription (downgrade to free at end of billing period)"""
        subscription = db.query(UserSubscription).filter(
            UserSubscription.user_id == user_id,
            UserSubscription.is_active == True
        ).first()
        
        if not subscription:
            return False
        
        # Mark for cancellation at end of billing period
        # TODO: Integrate with payment provider to cancel recurring billing
        
        # For now, just deactivate immediately and downgrade to free
        subscription.is_active = False
        
        user = db.query(User).filter(User.id == user_id).first()
        if user:
            user.subscription_tier = SubscriptionTier.FREE
        
        db.commit()
        return True

subscription_service = SubscriptionService()