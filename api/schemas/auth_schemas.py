from pydantic import BaseModel, EmailStr, Field, validator
from typing import Optional
from datetime import datetime
from database.models import UserRole, SubscriptionTier, ContentType, ContentStatus

# User Authentication Schemas
class UserBase(BaseModel):
    email: EmailStr
    username: str = Field(..., min_length=3, max_length=50)
    full_name: Optional[str] = Field(None, max_length=255)
    bio: Optional[str] = Field(None, max_length=1000)

class UserCreate(UserBase):
    password: str = Field(..., min_length=8, max_length=100)
    
    @validator('password')
    def validate_password(cls, v):
        if len(v) < 8:
            raise ValueError('Password must be at least 8 characters long')
        if not any(c.isupper() for c in v):
            raise ValueError('Password must contain at least one uppercase letter')
        if not any(c.islower() for c in v):
            raise ValueError('Password must contain at least one lowercase letter')
        if not any(c.isdigit() for c in v):
            raise ValueError('Password must contain at least one digit')
        return v

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserUpdate(BaseModel):
    full_name: Optional[str] = Field(None, max_length=255)
    bio: Optional[str] = Field(None, max_length=1000)
    avatar_url: Optional[str] = Field(None, max_length=500)

class UserResponse(UserBase):
    id: int
    is_active: bool
    is_verified: bool
    role: UserRole
    subscription_tier: SubscriptionTier
    created_at: datetime
    last_login: Optional[datetime]
    avatar_url: Optional[str]
    
    class Config:
        from_attributes = True

class UserProfile(UserResponse):
    contents_count: Optional[int] = 0
    
# Token Schemas
class Token(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    expires_in: int
    user: UserResponse

class TokenRefresh(BaseModel):
    refresh_token: str

class PasswordReset(BaseModel):
    email: EmailStr

class PasswordResetConfirm(BaseModel):
    token: str
    new_password: str = Field(..., min_length=8, max_length=100)
    
    @validator('new_password')
    def validate_password(cls, v):
        if len(v) < 8:
            raise ValueError('Password must be at least 8 characters long')
        if not any(c.isupper() for c in v):
            raise ValueError('Password must contain at least one uppercase letter')
        if not any(c.islower() for c in v):
            raise ValueError('Password must contain at least one lowercase letter')
        if not any(c.isdigit() for c in v):
            raise ValueError('Password must contain at least one digit')
        return v

class EmailVerification(BaseModel):
    token: str

class PasswordChange(BaseModel):
    current_password: str
    new_password: str = Field(..., min_length=8, max_length=100)
    
    @validator('new_password')
    def validate_password(cls, v):
        if len(v) < 8:
            raise ValueError('Password must be at least 8 characters long')
        if not any(c.isupper() for c in v):
            raise ValueError('Password must contain at least one uppercase letter')
        if not any(c.islower() for c in v):
            raise ValueError('Password must contain at least one lowercase letter')
        if not any(c.isdigit() for c in v):
            raise ValueError('Password must contain at least one digit')
        return v

# Content Schemas
class ContentBase(BaseModel):
    title: str = Field(..., max_length=500)
    youtube_url: str = Field(..., max_length=1000)
    content_type: ContentType
    is_public: bool = False

class ContentCreate(ContentBase):
    pass

class ContentUpdate(BaseModel):
    title: Optional[str] = Field(None, max_length=500)
    is_public: Optional[bool] = None
    generated_content: Optional[str] = None

class ContentResponse(ContentBase):
    id: int
    user_id: int
    status: ContentStatus
    transcript: Optional[str]
    generated_content: Optional[str]
    processing_time: Optional[float]
    word_count: Optional[int]
    share_token: Optional[str]
    created_at: datetime
    updated_at: Optional[datetime]
    
    class Config:
        from_attributes = True

class ContentListResponse(BaseModel):
    id: int
    title: str
    content_type: ContentType
    status: ContentStatus
    is_public: bool
    word_count: Optional[int]
    created_at: datetime
    
    class Config:
        from_attributes = True

# Subscription Schemas
class SubscriptionResponse(BaseModel):
    id: int
    tier: SubscriptionTier
    is_active: bool
    starts_at: datetime
    ends_at: Optional[datetime]
    created_at: datetime
    
    class Config:
        from_attributes = True

# Usage Log Schemas
class UsageLogResponse(BaseModel):
    id: int
    action: str
    content_type: Optional[ContentType]
    processing_time: Optional[float]
    cost: Optional[float]
    created_at: datetime
    
    class Config:
        from_attributes = True
