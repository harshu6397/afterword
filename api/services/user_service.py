from sqlalchemy.orm import Session
from sqlalchemy import func
from database.models import User, UserSubscription, EmailVerification, PasswordReset
from database.models import SubscriptionTier, UserRole
from api.schemas.auth_schemas import UserCreate, UserUpdate
from core.security import get_password_hash, verify_password, create_verification_token, create_password_reset_token
from datetime import datetime, timedelta
from typing import Optional, List
import secrets

class UserService:
    
    def create_user(self, db: Session, user_data: UserCreate) -> User:
        """Create a new user"""
        # Check if user already exists
        existing_user = db.query(User).filter(
            (User.email == user_data.email) | (User.username == user_data.username)
        ).first()
        
        if existing_user:
            if existing_user.email == user_data.email:
                raise ValueError("Email already registered")
            else:
                raise ValueError("Username already taken")
        
        # Hash password
        hashed_password = get_password_hash(user_data.password)
        
        # Create user
        db_user = User(
            email=user_data.email,
            username=user_data.username,
            full_name=user_data.full_name,
            bio=user_data.bio,
            hashed_password=hashed_password,
            role=UserRole.USER,
            subscription_tier=SubscriptionTier.FREE
        )
        
        db.add(db_user)
        db.commit()
        db.refresh(db_user)
        
        # Create email verification token
        self.create_email_verification(db, db_user.id)
        
        return db_user
    
    def authenticate_user(self, db: Session, email: str, password: str) -> Optional[User]:
        """Authenticate user with email and password"""
        user = db.query(User).filter(User.email == email).first()
        
        if not user or not verify_password(password, user.hashed_password):
            return None
        
        if not user.is_active:
            return None
        
        # Update last login
        user.last_login = datetime.utcnow()
        db.commit()
        
        return user
    
    def get_user_by_id(self, db: Session, user_id: int) -> Optional[User]:
        """Get user by ID"""
        return db.query(User).filter(User.id == user_id).first()
    
    def get_user_by_email(self, db: Session, email: str) -> Optional[User]:
        """Get user by email"""
        return db.query(User).filter(User.email == email).first()
    
    def get_user_by_username(self, db: Session, username: str) -> Optional[User]:
        """Get user by username"""
        return db.query(User).filter(User.username == username).first()
    
    def update_user(self, db: Session, user_id: int, user_data: UserUpdate) -> User:
        """Update user information"""
        user = self.get_user_by_id(db, user_id)
        if not user:
            raise ValueError("User not found")
        
        update_data = user_data.dict(exclude_unset=True)
        for field, value in update_data.items():
            setattr(user, field, value)
        
        db.commit()
        db.refresh(user)
        return user
    
    def delete_user(self, db: Session, user_id: int) -> bool:
        """Delete user"""
        user = self.get_user_by_id(db, user_id)
        if not user:
            return False
        
        db.delete(user)
        db.commit()
        return True
    
    def create_email_verification(self, db: Session, user_id: int) -> str:
        """Create email verification token"""
        token = create_verification_token(user_id)
        
        verification = EmailVerification(
            user_id=user_id,
            verification_token=token,
            expires_at=datetime.utcnow() + timedelta(hours=24)
        )
        
        db.add(verification)
        db.commit()
        
        return token
    
    def get_verification_token_for_user(self, db: Session, user_id: int) -> Optional[str]:
        """Get the latest unused verification token for a user"""
        verification = db.query(EmailVerification).filter(
            EmailVerification.user_id == user_id,
            EmailVerification.is_used == False,
            EmailVerification.expires_at > datetime.utcnow()
        ).order_by(EmailVerification.created_at.desc()).first()
        
        if verification:
            return verification.verification_token
        return None
    
    def verify_email(self, db: Session, token: str) -> Optional[User]:
        """Verify email with token"""
        verification = db.query(EmailVerification).filter(
            EmailVerification.verification_token == token,
            EmailVerification.is_used == False,
            EmailVerification.expires_at > datetime.utcnow()
        ).first()
        
        if not verification:
            return None
        
        # Mark token as used
        verification.is_used = True
        
        # Update user verification status
        user = self.get_user_by_id(db, verification.user_id)
        if user:
            user.is_verified = True
        
        db.commit()
        return user
    
    def create_password_reset(self, db: Session, email: str) -> Optional[tuple]:
        """Create password reset token"""
        user = self.get_user_by_email(db, email)
        if not user:
            return None
        
        token = create_password_reset_token(user.id)
        
        reset = PasswordReset(
            user_id=user.id,
            reset_token=token,
            expires_at=datetime.utcnow() + timedelta(hours=1)
        )
        
        db.add(reset)
        db.commit()
        
        return (token, user)
    
    def reset_password(self, db: Session, token: str, new_password: str) -> bool:
        """Reset password with token"""
        reset = db.query(PasswordReset).filter(
            PasswordReset.reset_token == token,
            PasswordReset.is_used == False,
            PasswordReset.expires_at > datetime.utcnow()
        ).first()
        
        if not reset:
            return False
        
        # Mark token as used
        reset.is_used = True
        
        # Update user password
        user = self.get_user_by_id(db, reset.user_id)
        if user:
            user.hashed_password = get_password_hash(new_password)
        
        db.commit()
        return True
    
    def get_users_list(self, db: Session, skip: int = 0, limit: int = 100) -> List[User]:
        """Get list of users with pagination"""
        return db.query(User).offset(skip).limit(limit).all()
    
    def get_user_stats(self, db: Session, user_id: int) -> dict:
        """Get user statistics"""
        user = self.get_user_by_id(db, user_id)
        if not user:
            return {}
        
        # Count contents
        from database.models import Content
        contents_count = db.query(func.count(Content.id)).filter(Content.user_id == user_id).scalar()
        
        # Get usage logs count
        from database.models import UsageLog
        usage_count = db.query(func.count(UsageLog.id)).filter(UsageLog.user_id == user_id).scalar()
        
        return {
            "contents_count": contents_count,
            "usage_count": usage_count,
            "subscription_tier": user.subscription_tier.value,
            "is_verified": user.is_verified,
            "member_since": user.created_at
        }

user_service = UserService()
