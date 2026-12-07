from fastapi import Request, HTTPException, status
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded
from database.models import User, SubscriptionTier
from typing import Dict, Optional
import redis
from core.config import get_env_variable

# Redis connection for rate limiting
REDIS_HOST = get_env_variable("REDIS_HOST", "localhost")
REDIS_PORT = int(get_env_variable("REDIS_PORT", "6379"))
REDIS_DB = int(get_env_variable("REDIS_DB", "0"))
try:
    redis_client = redis.Redis(host=REDIS_HOST, port=REDIS_PORT, db=REDIS_DB, decode_responses=True)
    redis_client.ping()  # Test connection
except Exception as e:
    print(f"Redis connection failed: {e}. Using in-memory rate limiting.")
    redis_client = None

# Rate limit configurations per subscription tier
RATE_LIMITS = {
    SubscriptionTier.FREE: {
        "content_generation": "5/hour",
        "content_editing": "10/hour",
        "export": "3/hour",
        "api_calls": "100/hour"
    },
    SubscriptionTier.ESSENTIAL: {
        "content_generation": "20/hour",
        "content_editing": "50/hour",
        "export": "15/hour",
        "api_calls": "500/hour"
    },
    SubscriptionTier.ADVANCED: {
        "content_generation": "50/hour",
        "content_editing": "100/hour",
        "export": "50/hour",
        "api_calls": "1000/hour"
    },
    SubscriptionTier.PREMIUM: {
        "content_generation": "unlimited",
        "content_editing": "unlimited",
        "export": "unlimited",
        "api_calls": "5000/hour"
    }
}

def get_user_identifier(request: Request) -> str:
    """Get unique identifier for rate limiting"""
    # Try to get user ID from request if authenticated
    if hasattr(request.state, 'user') and request.state.user:
        return f"user:{request.state.user.id}"
    
    # Fall back to IP address
    return f"ip:{get_remote_address(request)}"

def get_user_rate_limit(user: Optional[User], action: str) -> str:
    """Get rate limit for specific user and action"""
    if not user:
        # Non-authenticated users get free tier limits
        return RATE_LIMITS[SubscriptionTier.FREE].get(action, "10/hour")
    
    user_limits = RATE_LIMITS.get(user.subscription_tier, RATE_LIMITS[SubscriptionTier.FREE])
    return user_limits.get(action, "10/hour")

class CustomLimiter(Limiter):
    """Custom limiter that handles user-specific rate limits"""
    
    def __init__(self):
        super().__init__(
            key_func=get_user_identifier,
            storage_uri=f"redis://{REDIS_HOST}:{REDIS_PORT}/{REDIS_DB}" if redis_client else "memory://",
            default_limits=["1000/hour"]  # Fallback limit
        )
    
    def get_user_limit(self, user: Optional[User], action: str) -> str:
        """Get rate limit for user and action"""
        return get_user_rate_limit(user, action)

# Global limiter instance
limiter = CustomLimiter()

def rate_limit_by_tier(action: str):
    """Decorator factory for tier-based rate limiting"""
    def decorator(func):
        def wrapper(*args, **kwargs):
            # Get request from function arguments
            request = None
            user = None
            
            for arg in args:
                if isinstance(arg, Request):
                    request = arg
                    break
            
            # Try to get user from kwargs
            if 'current_user' in kwargs:
                user = kwargs['current_user']
            
            if request and user:
                # Check rate limit
                if not rate_limit_service.check_rate_limit(user, action, request):
                    from fastapi import HTTPException, status
                    user_limits = rate_limit_service.get_user_tier_limits(user)
                    raise HTTPException(
                        status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                        detail=f"Rate limit exceeded for {action}. Your plan allows {user_limits.get(action, 'unknown')} per hour. Please upgrade for higher limits."
                    )
                
                # Increment usage counter
                rate_limit_service.increment_usage(user, action, request)
            
            return func(*args, **kwargs)
        return wrapper
    return decorator

class RateLimitService:
    """Service for managing rate limits and usage tracking"""
    
    def __init__(self):
        self.redis_client = redis_client
        self.limiter = limiter
    
    def check_rate_limit(self, user: Optional[User], action: str, request: Request) -> bool:
        """Check if user has exceeded rate limit for action"""
        limit = get_user_rate_limit(user, action)
        
        if limit == "unlimited":
            return True
        
        # Parse limit (e.g., "10/hour" -> 10, 3600)
        try:
            count, period = limit.split('/')
            count = int(count)
            
            period_seconds = {
                'second': 1,
                'minute': 60,
                'hour': 3600,
                'day': 86400
            }.get(period, 3600)
            
            key = f"{get_user_identifier(request)}:{action}"
            
            if self.redis_client:
                current = self.redis_client.get(key) or 0
                current = int(current)
                
                return current < count
            else:
                # Fallback: no rate limiting if Redis is unavailable
                return True
                
        except Exception as e:
            print(f"Error checking rate limit: {e}")
            return True  # Allow request if rate limit check fails
    
    def get_remaining_requests(self, user: Optional[User], action: str, request: Request) -> Dict:
        """Get remaining requests for user action"""
        limit = get_user_rate_limit(user, action)
        
        if limit == "unlimited":
            return {
                "limit": "unlimited",
                "remaining": "unlimited",
                "reset_time": None
            }
        
        # Parse limit (e.g., "10/hour" -> 10, 3600)
        count, period = limit.split('/')
        count = int(count)
        
        period_seconds = {
            'second': 1,
            'minute': 60,
            'hour': 3600,
            'day': 86400
        }.get(period, 3600)
        
        key = f"{get_user_identifier(request)}:{action}"
        
        try:
            if self.redis_client:
                current = self.redis_client.get(key) or 0
                current = int(current)
                remaining = max(0, count - current)
                ttl = self.redis_client.ttl(key)
                
                return {
                    "limit": count,
                    "remaining": remaining,
                    "reset_time": ttl if ttl > 0 else period_seconds
                }
        except Exception as e:
            print(f"Error getting rate limit info: {e}")
        
        return {
            "limit": count,
            "remaining": count,  # Assume full limit available on error
            "reset_time": period_seconds
        }
    
    def increment_usage(self, user: Optional[User], action: str, request: Request):
        """Increment usage counter for user action"""
        limit = get_user_rate_limit(user, action)
        
        if limit == "unlimited":
            return
        
        key = f"{get_user_identifier(request)}:{action}"
        
        try:
            if self.redis_client:
                # Parse period
                _, period = limit.split('/')
                period_seconds = {
                    'second': 1,
                    'minute': 60,
                    'hour': 3600,
                    'day': 86400
                }.get(period, 3600)
                
                # Increment counter
                pipe = self.redis_client.pipeline()
                pipe.incr(key)
                pipe.expire(key, period_seconds)
                pipe.execute()
        except Exception as e:
            print(f"Error incrementing usage: {e}")
    
    def get_user_tier_limits(self, user: Optional[User]) -> Dict:
        """Get all rate limits for user's subscription tier"""
        if not user:
            return RATE_LIMITS[SubscriptionTier.FREE]
        
        return RATE_LIMITS.get(user.subscription_tier, RATE_LIMITS[SubscriptionTier.FREE])

# Global service instance
rate_limit_service = RateLimitService()