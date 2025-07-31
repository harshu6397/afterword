from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session
from database.connection import get_db
from api.controllers.subscription_controller import subscription_controller
from api.schemas.subscription_schemas import SubscriptionCheckout, SubscriptionManagement
from core.dependencies import get_current_user, get_current_verified_user
from api.handlers.response_handler import success
from api.services.subscription_limit_service import subscription_limit_service

router = APIRouter(prefix="/subscription", tags=["Subscription"])

@router.get("/plans",
            summary="Get subscription plans")
def get_subscription_plans(db: Session = Depends(get_db)):
    """Get all available subscription plans with features and pricing"""
    plans = subscription_controller.get_subscription_plans(db)
    return success(
        message="Subscription plans retrieved successfully",
        data=plans,
        status_code=status.HTTP_200_OK
    )

@router.get("/status",
            summary="Get user subscription status")
def get_subscription_status(
    current_user = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get current user's subscription status and details"""
    subscription_status = subscription_controller.get_user_subscription(db, current_user.id)
    return success(
        message="Subscription status retrieved successfully",
        data=subscription_status,
        status_code=status.HTTP_200_OK
    )

@router.get("/usage",
            summary="Get user usage limits")
def get_usage_limits(
    current_user = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get user's usage limits and current usage for the current billing period"""
    # Use the new subscription limit service for comprehensive usage info
    usage_info = subscription_limit_service.get_all_usage_limits(db, current_user)
    return success(
        message="Usage information retrieved successfully",
        data=usage_info,
        status_code=status.HTTP_200_OK
    )

@router.get("/usage/check/{action}",
            summary="Check usage limit for action")
def check_usage_limit(
    action: str,
    current_user = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Check if user can perform a specific action based on their subscription limits
    
    Available actions:
    - generate_content
    - create_folder
    - create_share_link
    - export_content
    """
    result = subscription_controller.check_usage_limit(db, current_user.id, action)
    return success(
        message="Usage limit checked successfully",
        data=result,
        status_code=status.HTTP_200_OK
    )

@router.post("/checkout",
             summary="Create checkout session")
def create_checkout_session(
    checkout_data: SubscriptionCheckout,
    current_user = Depends(get_current_verified_user),
    db: Session = Depends(get_db)
):
    """
    Create a checkout session for subscription upgrade
    
    - **plan_id**: The subscription plan ID (essential, advanced, premium)
    - **billing_cycle**: monthly or yearly
    - **success_url**: URL to redirect after successful payment (optional)
    - **cancel_url**: URL to redirect after cancelled payment (optional)
    """
    checkout_session = subscription_controller.create_checkout_session(
        db, current_user.id, checkout_data.plan_id, checkout_data.billing_cycle
    )
    return success(
        message="Checkout session created successfully",
        data=checkout_session,
        status_code=status.HTTP_201_CREATED
    )

@router.post("/upgrade/{plan_id}",
             summary="Handle successful payment")
def handle_successful_payment(
    plan_id: str,
    current_user = Depends(get_current_verified_user),
    db: Session = Depends(get_db)
):
    """
    Handle successful payment and upgrade user's subscription
    
    This endpoint would typically be called by payment webhook or after payment confirmation
    """
    result = subscription_controller.handle_successful_payment(db, current_user.id, plan_id)
    return success(
        message="Subscription upgraded successfully",
        data=result,
        status_code=status.HTTP_200_OK
    )

@router.post("/manage",
             summary="Manage subscription")
def manage_subscription(
    management_data: SubscriptionManagement,
    current_user = Depends(get_current_verified_user),
    db: Session = Depends(get_db)
):
    """
    Manage user's subscription
    
    - **action**: cancel, reactivate, or change_plan
    - **new_plan_id**: Required for change_plan action
    - **immediate**: Whether to apply changes immediately or at end of billing period
    """
    if management_data.action == "cancel":
        result = subscription_controller.cancel_subscription(db, current_user.id)
    else:
        # TODO: Implement reactivate and change_plan actions
        result = {"message": f"Action '{management_data.action}' not yet implemented"}
    
    return success(
        message="Subscription managed successfully",
        data=result,
        status_code=status.HTTP_200_OK
    )

@router.get("/billing/history",
            summary="Get billing history")
def get_billing_history(
    current_user = Depends(get_current_verified_user),
    db: Session = Depends(get_db)
):
    """Get user's billing and payment history"""
    billing_history = subscription_controller.get_billing_history(db, current_user.id)
    return success(
        message="Billing history retrieved successfully",
        data=billing_history,
        status_code=status.HTTP_200_OK
    )