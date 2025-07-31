from pydantic import BaseModel, Field, HttpUrl
from typing import Optional, List
from datetime import datetime
from database.models import SubscriptionTier

class SubscriptionPlanBase(BaseModel):
    name: str
    tier: SubscriptionTier
    price_monthly: float
    price_yearly: Optional[float] = None
    features: List[str]
    limits: dict  # JSON object with limits like max_content_per_month
    is_popular: bool = False

class SubscriptionPlan(SubscriptionPlanBase):
    id: str
    display_name: str
    description: str
    
    class Config:
        from_attributes = True

class SubscriptionStatus(BaseModel):
    current_tier: SubscriptionTier
    is_active: bool
    starts_at: Optional[datetime] = None
    ends_at: Optional[datetime] = None
    auto_renew: bool = False
    payment_method: Optional[str] = None
    next_billing_date: Optional[datetime] = None
    
class UsageLimits(BaseModel):
    content_generation_limit: int
    content_generation_used: int
    folder_limit: int
    folder_used: int
    share_links_limit: int
    share_links_used: int
    export_limit: int
    export_used: int

class SubscriptionCheckout(BaseModel):
    plan_id: str
    billing_cycle: str = Field(..., pattern="^(monthly|yearly)$")
    success_url: Optional[str] = None
    cancel_url: Optional[str] = None

class SubscriptionManagement(BaseModel):
    action: str = Field(..., pattern="^(cancel|reactivate|change_plan)$")
    new_plan_id: Optional[str] = None
    immediate: bool = False

class BillingHistory(BaseModel):
    id: str
    amount: float
    status: str
    invoice_url: Optional[str] = None
    billing_period_start: datetime
    billing_period_end: datetime
    created_at: datetime

# Stripe-specific schemas
class CheckoutSessionRequest(BaseModel):
    subscription_tier: str
    success_url: HttpUrl
    cancel_url: HttpUrl

class CheckoutSessionResponse(BaseModel):
    checkout_url: str
    session_id: str

class BillingPortalRequest(BaseModel):
    return_url: HttpUrl

class BillingPortalResponse(BaseModel):
    portal_url: str

class PaymentMethodResponse(BaseModel):
    id: str
    card: dict
    created: int

class InvoiceResponse(BaseModel):
    id: str
    number: Optional[str]
    amount_paid: int
    currency: str
    status: str
    created: int
    invoice_pdf: Optional[str]
    hosted_invoice_url: Optional[str]

class StripeSubscriptionStatus(BaseModel):
    has_subscription: bool
    tier: str
    subscriptions: List[dict]