from sqlalchemy.orm import Session
from fastapi import HTTPException, status
from api.services.user_service import user_service
from api.services.email_service import email_service
from api.schemas.auth_schemas import UserCreate, UserLogin, UserUpdate, PasswordReset, PasswordResetConfirm
from core.security import create_access_token, create_refresh_token, verify_token
from datetime import timedelta
from core.config import config
from api.utils.logger import logger
import asyncio

class AuthController:
    
    def _serialize_user(self, user, db: Session = None):
        """Helper method to serialize user data consistently"""
        user_data = {
            "id": user.id,
            "email": user.email,
            "username": user.username,
            "full_name": user.full_name,
            "is_active": user.is_active,
            "is_verified": user.is_verified,
            "role": user.role.value,
            "subscription_tier": user.subscription_tier.value,
            "created_at": user.created_at,
            "updated_at": user.updated_at,
            "last_login": user.last_login,
            "avatar_url": user.avatar_url,
            "bio": user.bio
        }
        
        # Add stats if db session is provided
        if db:
            stats = user_service.get_user_stats(db, user.id)
            user_data["contents_count"] = stats.get("contents_count", 0)
        
        return user_data
    
    def register(self, db: Session, user_data: UserCreate):
        """Register a new user"""
        try:
            user = user_service.create_user(db, user_data)
            
            # Send verification email (fire and forget)
            verification_token = user_service.get_verification_token_for_user(db, user.id)
            if verification_token:
                try:
                    loop = asyncio.get_event_loop()
                    loop.create_task(
                        email_service.send_verification_email(
                            user.email, 
                            user.full_name or user.username, 
                            verification_token
                        )
                    )
                except RuntimeError:
                    # No event loop running, skip email sending
                    logger.warning("No event loop available for sending verification email")
            
            # Create tokens
            access_token = create_access_token(
                data={"sub": str(user.id), "email": user.email}
            )
            refresh_token = create_refresh_token(
                data={"sub": str(user.id), "email": user.email}
            )
            
            return {
                "access_token": access_token,
                "refresh_token": refresh_token,
                "token_type": "bearer",
                "expires_in": config.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
                "user": self._serialize_user(user, db)
            }
            
        except ValueError as e:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=str(e)
            )
        except Exception as e:
            logger.error(f"Registration error: {e}")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Registration failed"
            )
    
    def login(self, db: Session, login_data: UserLogin):
        """Login user"""
        user = user_service.authenticate_user(
            db, login_data.email, login_data.password
        )
        
        if not user:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Incorrect email or password"
            )
        
        # Create tokens
        access_token = create_access_token(
            data={"sub": str(user.id), "email": user.email}
        )
        refresh_token = create_refresh_token(
            data={"sub": str(user.id), "email": user.email}
        )
        
        return {
            "access_token": access_token,
            "refresh_token": refresh_token,
            "token_type": "bearer",
            "expires_in": config.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
            "user": self._serialize_user(user, db)
        }
    
    def refresh_token(self, db: Session, refresh_token: str):
        """Refresh access token"""
        try:
            payload = verify_token(refresh_token, "refresh")
            user_id = payload.get("sub")
            email = payload.get("email")
            
            if not user_id:
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="Invalid refresh token"
                )
            
            # Verify user still exists and is active
            user = user_service.get_user_by_id(db, int(user_id))
            if not user or not user.is_active:
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="User not found or inactive"
                )
            
            # Create new access token
            access_token = create_access_token(
                data={"sub": user_id, "email": email}
            )
            
            return {
                "access_token": access_token,
                "token_type": "bearer",
                "expires_in": config.ACCESS_TOKEN_EXPIRE_MINUTES * 60
            }
            
        except Exception as e:
            logger.error(f"Token refresh error: {e}")
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid refresh token"
            )
    
    def verify_email(self, db: Session, token: str):
        """Verify user email"""
        user = user_service.verify_email(db, token)
        
        if not user:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid or expired verification token"
            )
        
        # Send welcome email (async - don't wait for it)
        asyncio.create_task(
            email_service.send_welcome_email(
                user.email,
                user.full_name or user.username,
                user.subscription_tier.value
            )
        )
        
        return {"message": "Email verified successfully"}
    
    def request_password_reset(self, db: Session, reset_data: PasswordReset):
        """Request password reset"""
        result = user_service.create_password_reset(db, reset_data.email)
        
        if not result:
            # Don't reveal whether email exists or not
            return {"message": "If the email exists, a reset link has been sent"}
        
        token, user = result
        
        # Send password reset email (async - don't wait for it)
        asyncio.create_task(
            email_service.send_password_reset_email(
                user.email,
                user.full_name or user.username,
                token
            )
        )
        
        return {"message": "Password reset link has been sent to your email"}
    
    def reset_password(self, db: Session, reset_data: PasswordResetConfirm):
        """Reset password with token"""
        success = user_service.reset_password(
            db, reset_data.token, reset_data.new_password
        )
        
        if not success:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid or expired reset token"
            )
        
        return {"message": "Password has been reset successfully"}
    
    def update_profile(self, db: Session, user_id: int, update_data: UserUpdate):
        """Update user profile"""
        try:
            user = user_service.update_user(db, user_id, update_data)
            
            # Get user stats for consistency with get_profile
            stats = user_service.get_user_stats(db, user_id)
            
            # Return serialized user data
            return self._serialize_user(user, db)
        except ValueError as e:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=str(e)
            )
        except Exception as e:
            logger.error(f"Profile update error: {e}")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Profile update failed"
            )
    
    def get_profile(self, db: Session, user_id: int):
        """Get user profile with stats"""
        user = user_service.get_user_by_id(db, user_id)
        if not user:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="User not found"
            )
        
        stats = user_service.get_user_stats(db, user_id)
        
        # Return serialized user data with stats
        return self._serialize_user(user, db)
    
    def delete_account(self, db: Session, user_id: int):
        """Delete user account (soft delete)"""
        try:
            success = user_service.delete_user(db, user_id)
            if not success:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="User not found"
                )
            return {"message": "Account deleted successfully"}
        except Exception as e:
            logger.error(f"Account deletion error: {e}")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Account deletion failed"
            )
    
    def change_password(self, db: Session, user_id: int, current_password: str, new_password: str):
        """Change user password"""
        try:
            success = user_service.change_password(db, user_id, current_password, new_password)
            if not success:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="User not found"
                )
            return {"message": "Password changed successfully"}
        except ValueError as e:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=str(e)
            )
        except Exception as e:
            logger.error(f"Password change error: {e}")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Password change failed"
            )

auth_controller = AuthController()
