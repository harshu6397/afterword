"""
Temporary script to manually create a test subscription
Run this after fixing the database column issue
"""

# Example of how to manually create a subscription for testing
# You can add this as a temporary endpoint to your API

from datetime import datetime, timedelta
from database.models import User, UserSubscription, SubscriptionTier

def create_test_subscription(db, user_email: str, tier: str = "ESSENTIAL"):
    """Create a test subscription for a user"""
    
    # Find the user
    user = db.query(User).filter(User.email == user_email).first()
    if not user:
        print(f"User {user_email} not found")
        return
    
    # Create subscription
    tier_enum = SubscriptionTier(tier.upper())
    
    subscription = UserSubscription(
        user_id=user.id,
        tier=tier_enum,
        stripe_subscription_id=f"sub_test_{datetime.now().timestamp()}",
        stripe_customer_id=f"cus_test_{datetime.now().timestamp()}",
        is_active=True,
        starts_at=datetime.utcnow(),
        ends_at=datetime.utcnow() + timedelta(days=30)
    )
    
    db.add(subscription)
    
    # Update user tier
    user.subscription_tier = tier_enum
    
    # Set stripe customer ID if column exists
    if hasattr(user, 'stripe_customer_id'):
        user.stripe_customer_id = subscription.stripe_customer_id
    
    db.commit()
    
    print(f"Created test subscription for {user_email}")
    print(f"Tier: {tier}")
    print(f"User subscription_tier updated to: {user.subscription_tier}")
    return subscription

# You can add this as a temporary API endpoint:
"""
@router.post("/test-subscription")
def create_test_subscription_endpoint(
    user_email: str,
    tier: str = "ESSENTIAL",
    current_user = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Only allow admin users to run this
    if current_user.role.value != "ADMIN":
        raise HTTPException(status_code=403, detail="Admin access required")
    
    subscription = create_test_subscription(db, user_email, tier)
    return {"message": "Test subscription created", "subscription_id": subscription.id}
"""