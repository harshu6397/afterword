from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session
from typing import Optional
from database.connection import get_db
from database.models import User, SubscriptionTier
from core.security import verify_token
from api.utils.logger import logger

# HTTP Bearer for token authentication
security = HTTPBearer()

def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Session = Depends(get_db)
) -> User:
    """
    Get current authenticated user from JWT token
    """
    try:
        # Verify the token
        payload = verify_token(credentials.credentials, "access")
        user_id = payload.get("sub")
        
        if not user_id:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid token payload"
            )
        
        # Get user from database (exclude soft-deleted users)
        user = db.query(User).filter(
            User.id == int(user_id),
            User.is_deleted == False
        ).first()
        if not user:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="User not found"
            )
        
        if not user.is_active:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="User account is disabled"
            )
        
        return user
    
    except Exception as e:
        logger.error(f"Authentication error: {e}")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Could not validate credentials",
            headers={"WWW-Authenticate": "Bearer"},
        )

def get_current_verified_user(
    current_user: User = Depends(get_current_user)
) -> User:
    """
    Get current user but ensure they are verified
    """
    if not current_user.is_verified:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Email not verified"
        )
    return current_user

def get_current_admin_user(
    current_user: User = Depends(get_current_verified_user)
) -> User:
    """
    Get current user but ensure they are admin
    """
    if current_user.role.value != "ADMIN":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not enough permissions"
        )
    return current_user

def get_optional_current_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(security),
    db: Session = Depends(get_db)
) -> Optional[User]:
    """
    Get current user if token is provided, otherwise return None
    """
    if not credentials:
        return None
    
    try:
        return get_current_user(credentials, db)
    except HTTPException:
        return None

# Subscription tier checks
def require_subscription_tier(required_tier: SubscriptionTier):
    """
    Factory function to create dependency that checks subscription tier
    """
    def check_tier(current_user: User = Depends(get_current_verified_user)) -> User:
        user_tier = current_user.subscription_tier
        
        # Define tier hierarchy
        tier_hierarchy = {
            SubscriptionTier.FREE: 0,
            SubscriptionTier.ESSENTIAL: 1,
            SubscriptionTier.ADVANCED: 2,
            SubscriptionTier.PREMIUM: 3
        }
        
        if tier_hierarchy[user_tier] < tier_hierarchy[required_tier]:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"This feature requires {required_tier.value} subscription or higher"
            )
        
        return current_user
    
    return check_tier

# Pre-defined tier dependencies
require_essential = require_subscription_tier(SubscriptionTier.ESSENTIAL)
require_advanced = require_subscription_tier(SubscriptionTier.ADVANCED)
require_premium = require_subscription_tier(SubscriptionTier.PREMIUM)
