from fastapi import APIRouter, Depends, HTTPException, Request, Header, status
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session
from typing import Optional, Dict, Any
import logging

from core.dependencies import get_db, get_current_user
from database.models import User
from api.services.stripe_service import stripe_service
from api.controllers.stripe_webhook_controller import stripe_webhook_controller
from api.schemas.subscription_schemas import CheckoutSessionRequest, BillingPortalRequest
from api.handlers.response_handler import success

logger = logging.getLogger(__name__)

router = APIRouter()

# Subscription tier to Stripe price ID mapping from environment variables
import os
STRIPE_PRICE_IDS = {
    'essential': os.getenv('STRIPE_ESSENTIAL_PRICE_ID', 'price_essential_monthly'),
    'advanced': os.getenv('STRIPE_ADVANCED_PRICE_ID', 'price_advanced_monthly'),
    'premium': os.getenv('STRIPE_PREMIUM_PRICE_ID', 'price_premium_monthly')
}

@router.post("/create-checkout-session")
async def create_checkout_session(
    request: CheckoutSessionRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Create a Stripe checkout session for subscription"""
    try:
        # Validate subscription tier
        if request.subscription_tier not in STRIPE_PRICE_IDS:
            raise HTTPException(
                status_code=400, 
                detail=f"Invalid subscription tier: {request.subscription_tier}"
            )
        
        # Get or create Stripe customer
        stripe_customer_id = getattr(current_user, 'stripe_customer_id', None)
        if not stripe_customer_id:
            stripe_customer_id = stripe_service.create_customer(current_user)
            # Update user with Stripe customer ID
            current_user.stripe_customer_id = stripe_customer_id
            db.commit()
        
        # Get the price ID for the subscription tier
        price_id = STRIPE_PRICE_IDS[request.subscription_tier]
        
        # Create checkout session
        session_data = stripe_service.create_checkout_session(
            customer_id=stripe_customer_id,
            price_id=price_id,
            success_url=request.success_url,
            cancel_url=request.cancel_url,
            user_id=current_user.id,
            subscription_tier=request.subscription_tier
        )
        
        logger.info(f"Created checkout session for user {current_user.id}, tier: {request.subscription_tier}")
        
        return success(
            message="Checkout session created successfully",
            data=session_data,
            status_code=status.HTTP_201_CREATED
        )
        
    except Exception as e:
        logger.error(f"Failed to create checkout session: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/create-billing-portal-session")
async def create_billing_portal_session(
    request: BillingPortalRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Create a Stripe billing portal session for subscription management"""
    try:
        # Check if user has a Stripe customer ID
        stripe_customer_id = getattr(current_user, 'stripe_customer_id', None)
        if not stripe_customer_id:
            raise HTTPException(
                status_code=400, 
                detail="No subscription found. Please subscribe first."
            )
        
        # Create billing portal session
        portal_url = stripe_service.create_billing_portal_session(
            customer_id=stripe_customer_id,
            return_url=request.return_url
        )
        
        logger.info(f"Created billing portal session for user {current_user.id}")
        
        return success(
            message="Billing portal session created successfully",
            data={"portal_url": portal_url},
            status_code=status.HTTP_200_OK
        )
        
    except Exception as e:
        logger.error(f"Failed to create billing portal session: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/subscription-status")
async def get_subscription_status(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get current user's subscription status from Stripe"""
    try:
        stripe_customer_id = getattr(current_user, 'stripe_customer_id', None)
        if not stripe_customer_id:
            return success(
                message="No subscription found",
                data={
                    "has_subscription": False,
                    "tier": "free",
                    "subscriptions": []
                },
                status_code=status.HTTP_200_OK
            )
        
        # Get active subscriptions from Stripe
        subscriptions = stripe_service.get_customer_subscriptions(stripe_customer_id)
        
        return success(
            message="Subscription status retrieved successfully",
            data={
                "has_subscription": len(subscriptions) > 0,
                "tier": current_user.subscription_tier,
                "subscriptions": subscriptions
            },
            status_code=status.HTTP_200_OK
        )
        
    except Exception as e:
        logger.error(f"Failed to get subscription status: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/payment-methods")
async def get_payment_methods(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get user's saved payment methods"""
    try:
        stripe_customer_id = getattr(current_user, 'stripe_customer_id', None)
        if not stripe_customer_id:
            return success(
                message="No payment methods found",
                data={"payment_methods": []},
                status_code=status.HTTP_200_OK
            )
        
        # Get payment methods from Stripe
        payment_methods = stripe_service.get_customer_payment_methods(stripe_customer_id)
        
        return success(
            message="Payment methods retrieved successfully",
            data={"payment_methods": payment_methods},
            status_code=status.HTTP_200_OK
        )
        
    except Exception as e:
        logger.error(f"Failed to get payment methods: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/invoices")
async def get_invoices(
    limit: int = 10,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get user's billing history/invoices"""
    try:
        stripe_customer_id = getattr(current_user, 'stripe_customer_id', None)
        if not stripe_customer_id:
            return success(
                message="No invoices found",
                data={"invoices": []},
                status_code=status.HTTP_200_OK
            )
        
        # Get invoices from Stripe
        invoices = stripe_service.get_customer_invoices(stripe_customer_id, limit)
        
        return success(
            message="Invoices retrieved successfully",
            data={"invoices": invoices},
            status_code=status.HTTP_200_OK
        )
        
    except Exception as e:
        logger.error(f"Failed to get invoices: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/cancel-subscription")
async def cancel_subscription(
    subscription_id: str,
    at_period_end: bool = True,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Cancel a user's subscription"""
    try:
        # Verify the subscription belongs to the user
        stripe_customer_id = getattr(current_user, 'stripe_customer_id', None)
        if not stripe_customer_id:
            raise HTTPException(status_code=400, detail="No subscription found")
        
        # Get subscription details to verify ownership
        subscription_details = stripe_service.get_subscription(subscription_id)
        if subscription_details['customer'] != stripe_customer_id:
            raise HTTPException(status_code=403, detail="Subscription does not belong to user")
        
        # Cancel the subscription
        result = stripe_service.cancel_subscription(subscription_id, at_period_end)
        
        logger.info(f"Subscription {subscription_id} cancelled for user {current_user.id}")
        
        return success(
            message="Subscription cancelled successfully",
            data=result,
            status_code=status.HTTP_200_OK
        )
        
    except Exception as e:
        logger.error(f"Failed to cancel subscription: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/webhook")
async def stripe_webhook(
    request: Request,
    stripe_signature: str = Header(None, alias="stripe-signature"),
    db: Session = Depends(get_db)
):
    """Handle Stripe webhook events"""
    try:
        # Get the raw payload
        payload = await request.body()
        
        if not stripe_signature:
            raise HTTPException(status_code=400, detail="Missing Stripe signature")
        
        # Process the webhook
        result = stripe_webhook_controller.handle_webhook(
            request=request,
            payload=payload,
            signature=stripe_signature,
            db=db
        )
        
        return JSONResponse(content=result, status_code=200)
        
    except Exception as e:
        logger.error(f"Webhook processing failed: {str(e)}")
        raise HTTPException(status_code=400, detail=str(e))