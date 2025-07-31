from fastapi import Request, HTTPException
from sqlalchemy.orm import Session
from datetime import datetime
from typing import Dict, Any
import logging

from api.services.stripe_service import stripe_service
from database.models import User, UserSubscription, SubscriptionTier

logger = logging.getLogger(__name__)

class StripeWebhookController:
    """Controller for handling Stripe webhook events"""
    
    def handle_webhook(self, request: Request, payload: bytes, signature: str, db: Session) -> Dict[str, Any]:
        """Main webhook handler that routes events to appropriate handlers"""
        try:
            # Construct the event from the webhook payload
            event = stripe_service.construct_webhook_event(payload, signature)
            
            logger.info(f"Received Stripe webhook event: {event['type']}")
            
            # Route event to appropriate handler
            if event['type'] == 'checkout.session.completed':
                return self._handle_checkout_completed(event, db)
            elif event['type'] == 'customer.subscription.created':
                return self._handle_subscription_created(event, db)
            elif event['type'] == 'customer.subscription.updated':
                return self._handle_subscription_updated(event, db)
            elif event['type'] == 'customer.subscription.deleted':
                return self._handle_subscription_deleted(event, db)
            elif event['type'] == 'invoice.payment_succeeded':
                return self._handle_payment_succeeded(event, db)
            elif event['type'] == 'invoice.payment_failed':
                return self._handle_payment_failed(event, db)
            else:
                logger.info(f"Unhandled webhook event type: {event['type']}")
                return {'status': 'unhandled', 'event_type': event['type']}
                
        except Exception as e:
            logger.error(f"Webhook handling error: {str(e)}")
            raise HTTPException(status_code=400, detail=f"Webhook error: {str(e)}")
    
    def _handle_checkout_completed(self, event: Dict, db: Session) -> Dict[str, Any]:
        """Handle successful checkout completion"""
        session = event['data']['object']
        user_id = int(session['metadata']['user_id'])
        subscription_tier = session['metadata']['subscription_tier']
        
        logger.info(f"Processing completed checkout for user {user_id}, tier: {subscription_tier}")
        
        # Get the user
        user = db.query(User).filter(User.id == user_id).first()
        if not user:
            raise Exception(f"User {user_id} not found")
        
        # Store Stripe customer ID if not already stored
        if not hasattr(user, 'stripe_customer_id') or not user.stripe_customer_id:
            user.stripe_customer_id = session['customer']
            db.commit()
        
        return {'status': 'processed', 'user_id': user_id, 'tier': subscription_tier}
    
    def _handle_subscription_created(self, event: Dict, db: Session) -> Dict[str, Any]:
        """Handle new subscription creation"""
        subscription_data = event['data']['object']
        user_id = int(subscription_data['metadata']['user_id'])
        subscription_tier = subscription_data['metadata']['subscription_tier']
        
        logger.info(f"Creating subscription for user {user_id}, tier: {subscription_tier}")
        
        # Get the user
        user = db.query(User).filter(User.id == user_id).first()
        if not user:
            raise Exception(f"User {user_id} not found")
        
        # Convert tier string to enum
        tier_enum = SubscriptionTier(subscription_tier.upper())
        
        # Create subscription record
        subscription = UserSubscription(
            user_id=user_id,
            tier=tier_enum,
            stripe_subscription_id=subscription_data['id'],
            stripe_customer_id=subscription_data['customer'],
            is_active=True,
            starts_at=datetime.fromtimestamp(subscription_data['current_period_start']),
            ends_at=datetime.fromtimestamp(subscription_data['current_period_end'])
        )
        
        db.add(subscription)
        
        # Update user subscription tier
        user.subscription_tier = tier_enum
        
        db.commit()
        
        logger.info(f"Subscription created successfully for user {user_id}")
        return {'status': 'created', 'user_id': user_id, 'subscription_id': subscription_data['id']}
    
    def _handle_subscription_updated(self, event: Dict, db: Session) -> Dict[str, Any]:
        """Handle subscription updates (renewals, plan changes, etc.)"""
        subscription_data = event['data']['object']
        stripe_subscription_id = subscription_data['id']
        
        logger.info(f"Updating subscription {stripe_subscription_id}")
        
        # Find the subscription in our database
        subscription = db.query(UserSubscription).filter(
            UserSubscription.stripe_subscription_id == stripe_subscription_id
        ).first()
        
        if not subscription:
            logger.warning(f"Subscription {stripe_subscription_id} not found in database")
            return {'status': 'not_found', 'subscription_id': stripe_subscription_id}
        
        # Update subscription details
        subscription.is_active = subscription_data['status'] == 'active'
        subscription.ends_at = datetime.fromtimestamp(subscription_data['current_period_end'])
        
        # Update user if subscription is still active
        if subscription_data['status'] == 'active':
            user = db.query(User).filter(User.id == subscription.user_id).first()
            if user:
                # Determine tier from subscription items
                if subscription_data.get('items') and subscription_data['items'].get('data'):
                    # You might need to map price IDs to subscription tiers here
                    # For now, keep the existing tier
                    pass
        
        db.commit()
        
        logger.info(f"Subscription {stripe_subscription_id} updated successfully")
        return {'status': 'updated', 'subscription_id': stripe_subscription_id}
    
    def _handle_subscription_deleted(self, event: Dict, db: Session) -> Dict[str, Any]:
        """Handle subscription cancellation/deletion"""
        subscription_data = event['data']['object']
        stripe_subscription_id = subscription_data['id']
        
        logger.info(f"Processing subscription deletion: {stripe_subscription_id}")
        
        # Find the subscription in our database
        subscription = db.query(UserSubscription).filter(
            UserSubscription.stripe_subscription_id == stripe_subscription_id
        ).first()
        
        if not subscription:
            logger.warning(f"Subscription {stripe_subscription_id} not found in database")
            return {'status': 'not_found', 'subscription_id': stripe_subscription_id}
        
        # Update subscription status
        subscription.is_active = False
        
        # Downgrade user to free tier
        user = db.query(User).filter(User.id == subscription.user_id).first()
        if user:
            user.subscription_tier = 'free'
        
        db.commit()
        
        logger.info(f"Subscription {stripe_subscription_id} cancelled, user downgraded to free")
        return {'status': 'cancelled', 'user_id': subscription.user_id}
    
    def _handle_payment_succeeded(self, event: Dict, db: Session) -> Dict[str, Any]:
        """Handle successful payment"""
        invoice = event['data']['object']
        customer_id = invoice['customer']
        
        logger.info(f"Payment succeeded for customer {customer_id}")
        
        # Find user by Stripe customer ID
        user = db.query(User).filter(User.stripe_customer_id == customer_id).first()
        if not user:
            logger.warning(f"User with Stripe customer ID {customer_id} not found")
            return {'status': 'user_not_found', 'customer_id': customer_id}
        
        # Update subscription if this is a subscription invoice
        if invoice.get('subscription'):
            subscription = db.query(UserSubscription).filter(
                UserSubscription.stripe_subscription_id == invoice['subscription']
            ).first()
            
            if subscription:
                subscription.is_active = True
                db.commit()
                logger.info(f"Subscription {invoice['subscription']} marked as active after payment")
        
        return {'status': 'processed', 'user_id': user.id, 'amount': invoice['amount_paid']}
    
    def _handle_payment_failed(self, event: Dict, db: Session) -> Dict[str, Any]:
        """Handle failed payment"""
        invoice = event['data']['object']
        customer_id = invoice['customer']
        
        logger.warning(f"Payment failed for customer {customer_id}")
        
        # Find user by Stripe customer ID
        user = db.query(User).filter(User.stripe_customer_id == customer_id).first()
        if not user:
            logger.warning(f"User with Stripe customer ID {customer_id} not found")
            return {'status': 'user_not_found', 'customer_id': customer_id}
        
        # Handle subscription payment failure
        if invoice.get('subscription'):
            subscription = db.query(UserSubscription).filter(
                UserSubscription.stripe_subscription_id == invoice['subscription']
            ).first()
            
            if subscription:
                # Mark subscription as inactive due to payment failure
                subscription.is_active = False
                db.commit()
                logger.info(f"Subscription {invoice['subscription']} marked as past_due after payment failure")
        
        # You might want to send notification emails here
        
        return {'status': 'processed', 'user_id': user.id, 'failed_amount': invoice['amount_due']}

# Create a global instance
stripe_webhook_controller = StripeWebhookController()