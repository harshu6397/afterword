import stripe
import os
from typing import Dict, Optional, List
from datetime import datetime
from sqlalchemy.orm import Session
from database.models import User, UserSubscription, SubscriptionPlan

# Initialize Stripe
stripe.api_key = os.getenv("STRIPE_SECRET_KEY")

class StripeService:
    """Service class for handling Stripe payment operations"""
    
    def __init__(self):
        self.webhook_secret = os.getenv("STRIPE_WEBHOOK_SECRET")
        
    def create_customer(self, user: User) -> str:
        """Create a Stripe customer for a user"""
        try:
            customer = stripe.Customer.create(
                email=user.email,
                name=user.full_name or user.username,
                metadata={
                    'user_id': str(user.id),
                    'username': user.username
                }
            )
            return customer.id
        except stripe.error.StripeError as e:
            raise Exception(f"Failed to create Stripe customer: {str(e)}")
    
    def create_checkout_session(
        self, 
        customer_id: str, 
        price_id: str, 
        success_url: str, 
        cancel_url: str,
        user_id: int,
        subscription_tier: str
    ) -> Dict:
        """Create a Stripe checkout session for subscription"""
        try:
            session = stripe.checkout.Session.create(
                customer=customer_id,
                payment_method_types=['card'],
                line_items=[{
                    'price': price_id,
                    'quantity': 1,
                }],
                mode='subscription',
                success_url=success_url,
                cancel_url=cancel_url,
                metadata={
                    'user_id': str(user_id),
                    'subscription_tier': subscription_tier
                },
                subscription_data={
                    'metadata': {
                        'user_id': str(user_id),
                        'subscription_tier': subscription_tier
                    }
                },
                allow_promotion_codes=True,
                billing_address_collection='required',
                customer_update={
                    'address': 'auto',
                    'name': 'auto'
                }
            )
            return {
                'checkout_url': session.url,
                'session_id': session.id
            }
        except stripe.error.StripeError as e:
            raise Exception(f"Failed to create checkout session: {str(e)}")
    
    def create_billing_portal_session(self, customer_id: str, return_url: str) -> str:
        """Create a Stripe billing portal session for customer management"""
        try:
            session = stripe.billing_portal.Session.create(
                customer=customer_id,
                return_url=return_url,
            )
            return session.url
        except stripe.error.InvalidRequestError as e:
            if "No configuration provided" in str(e):
                raise Exception(
                    "Stripe Customer Portal is not configured. Please set up the portal configuration in your Stripe dashboard at: "
                    "https://dashboard.stripe.com/test/settings/billing/portal"
                )
            raise Exception(f"Failed to create billing portal session: {str(e)}")
        except stripe.error.StripeError as e:
            raise Exception(f"Failed to create billing portal session: {str(e)}")
    
    def get_customer_subscriptions(self, customer_id: str) -> List[Dict]:
        """Get all active subscriptions for a customer"""
        try:
            subscriptions = stripe.Subscription.list(
                customer=customer_id,
                status='active'
            )
            return subscriptions.data
        except stripe.error.StripeError as e:
            raise Exception(f"Failed to retrieve subscriptions: {str(e)}")
    
    def cancel_subscription(self, subscription_id: str, at_period_end: bool = True) -> Dict:
        """Cancel a Stripe subscription"""
        try:
            if at_period_end:
                # Cancel at the end of the current billing period
                subscription = stripe.Subscription.modify(
                    subscription_id,
                    cancel_at_period_end=True
                )
            else:
                # Cancel immediately
                subscription = stripe.Subscription.delete(subscription_id)
            
            return {
                'id': subscription.id,
                'status': subscription.status,
                'cancel_at_period_end': subscription.cancel_at_period_end,
                'current_period_end': subscription.current_period_end
            }
        except stripe.error.StripeError as e:
            raise Exception(f"Failed to cancel subscription: {str(e)}")
    
    def get_subscription(self, subscription_id: str) -> Dict:
        """Get subscription details from Stripe"""
        try:
            subscription = stripe.Subscription.retrieve(subscription_id)
            return {
                'id': subscription.id,
                'status': subscription.status,
                'customer': subscription.customer,
                'current_period_start': subscription.current_period_start,
                'current_period_end': subscription.current_period_end,
                'cancel_at_period_end': subscription.cancel_at_period_end,
                'items': subscription['items']['data']
            }
        except stripe.error.StripeError as e:
            raise Exception(f"Failed to retrieve subscription: {str(e)}")
    
    def construct_webhook_event(self, payload: bytes, signature: str):
        """Construct and verify webhook event from Stripe"""
        try:
            event = stripe.Webhook.construct_event(
                payload, signature, self.webhook_secret
            )
            return event
        except ValueError:
            raise Exception("Invalid payload")
        except stripe.error.SignatureVerificationError:
            raise Exception("Invalid signature")
    
    def get_customer_payment_methods(self, customer_id: str) -> List[Dict]:
        """Get all payment methods for a customer"""
        try:
            payment_methods = stripe.PaymentMethod.list(
                customer=customer_id,
                type='card'
            )
            return [
                {
                    'id': pm.id,
                    'card': {
                        'brand': pm.card.brand,
                        'last4': pm.card.last4,
                        'exp_month': pm.card.exp_month,
                        'exp_year': pm.card.exp_year
                    },
                    'created': pm.created
                }
                for pm in payment_methods.data
            ]
        except stripe.error.StripeError as e:
            raise Exception(f"Failed to retrieve payment methods: {str(e)}")
    
    def get_customer_invoices(self, customer_id: str, limit: int = 10) -> List[Dict]:
        """Get recent invoices for a customer"""
        try:
            invoices = stripe.Invoice.list(
                customer=customer_id,
                limit=limit
            )
            return [
                {
                    'id': invoice.id,
                    'number': invoice.number,
                    'amount_paid': invoice.amount_paid,
                    'currency': invoice.currency,
                    'status': invoice.status,
                    'created': invoice.created,
                    'invoice_pdf': invoice.invoice_pdf,
                    'hosted_invoice_url': invoice.hosted_invoice_url
                }
                for invoice in invoices.data
            ]
        except stripe.error.StripeError as e:
            raise Exception(f"Failed to retrieve invoices: {str(e)}")

# Create a global instance
stripe_service = StripeService()