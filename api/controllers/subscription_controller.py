from sqlalchemy.orm import Session
from fastapi import HTTPException, status
from api.services.subscription_service import subscription_service
from api.utils.logger import logger
from typing import Dict, List

class SubscriptionController:
    
    def get_subscription_plans(self, db: Session) -> List[Dict]:
        """Get all available subscription plans"""
        try:
            return subscription_service.get_subscription_plans(db)
        except Exception as e:
            logger.error(f"Error getting subscription plans: {e}")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to retrieve subscription plans"
            )
    
    def get_user_subscription(self, db: Session, user_id: int) -> Dict:
        """Get user's current subscription status"""
        try:
            return subscription_service.get_user_subscription_status(db, user_id)
        except ValueError as e:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=str(e)
            )
        except Exception as e:
            logger.error(f"Error getting user subscription: {e}")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to retrieve subscription status"
            )
    
    def get_user_usage(self, db: Session, user_id: int) -> Dict:
        """Get user's usage limits and current usage"""
        try:
            return subscription_service.get_user_usage_limits(db, user_id)
        except ValueError as e:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=str(e)
            )
        except Exception as e:
            logger.error(f"Error getting user usage: {e}")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to retrieve usage information"
            )
    
    def check_usage_limit(self, db: Session, user_id: int, action: str) -> Dict:
        """Check if user can perform a specific action"""
        try:
            can_perform, message = subscription_service.can_perform_action(db, user_id, action)
            return {
                "can_perform": can_perform,
                "message": message,
                "action": action
            }
        except Exception as e:
            logger.error(f"Error checking usage limit: {e}")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to check usage limits"
            )
    
    def create_checkout_session(self, db: Session, user_id: int, plan_id: str, billing_cycle: str) -> Dict:
        """Create a checkout session for subscription upgrade"""
        try:
            return subscription_service.create_checkout_session(db, user_id, plan_id, billing_cycle)
        except ValueError as e:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=str(e)
            )
        except Exception as e:
            logger.error(f"Error creating checkout session: {e}")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to create checkout session"
            )
    
    def handle_successful_payment(self, db: Session, user_id: int, plan_id: str) -> Dict:
        """Handle successful payment and upgrade subscription"""
        try:
            plan = subscription_service.get_plan_by_id(db, plan_id)
            if not plan:
                raise ValueError("Invalid plan")
            
            success = subscription_service.upgrade_user_subscription(db, user_id, plan["tier"])
            if not success:
                raise Exception("Failed to upgrade subscription")
            
            return {
                "message": "Subscription upgraded successfully",
                "new_tier": plan["tier"].value,
                "plan": plan
            }
        except ValueError as e:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=str(e)
            )
        except Exception as e:
            logger.error(f"Error handling successful payment: {e}")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to process subscription upgrade"
            )
    
    def cancel_subscription(self, db: Session, user_id: int) -> Dict:
        """Cancel user's subscription"""
        try:
            success = subscription_service.cancel_subscription(db, user_id)
            if not success:
                raise ValueError("No active subscription found")
            
            return {"message": "Subscription cancelled successfully"}
        except ValueError as e:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=str(e)
            )
        except Exception as e:
            logger.error(f"Error cancelling subscription: {e}")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to cancel subscription"
            )
    
    def get_billing_history(self, db: Session, user_id: int) -> List[Dict]:
        """Get user's billing history"""
        try:
            # TODO: Implement billing history retrieval
            # This would typically fetch from payment provider (Stripe, etc.)
            return [
                {
                    "id": "inv_mock_001",
                    "amount": 9.99,
                    "status": "paid",
                    "invoice_url": None,
                    "billing_period_start": "2024-01-01T00:00:00Z",
                    "billing_period_end": "2024-02-01T00:00:00Z",
                    "created_at": "2024-01-01T00:00:00Z"
                }
            ]
        except Exception as e:
            logger.error(f"Error getting billing history: {e}")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to retrieve billing history"
            )

subscription_controller = SubscriptionController()