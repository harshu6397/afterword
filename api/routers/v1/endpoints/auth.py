from fastapi import APIRouter, Depends, status, HTTPException
from sqlalchemy.orm import Session
from database.connection import get_db
from api.controllers.auth_controller import auth_controller
from api.schemas.auth_schemas import (
    UserCreate, UserLogin, UserUpdate, UserResponse, Token, 
    PasswordReset, PasswordResetConfirm, EmailVerification, 
    TokenRefresh, UserProfile, PasswordChange
)
from core.dependencies import get_current_user, get_current_verified_user
from api.handlers.response_handler import success, error
from constants import success_messages, app_constants

router = APIRouter()

@router.post("/register", 
             status_code=status.HTTP_201_CREATED,
             tags=[app_constants.TAGS.get("auth", "Authentication")],
             summary="Register a new user")
def register(user_data: UserCreate, db: Session = Depends(get_db)):
    """
    Register a new user account
    
    - **email**: Valid email address
    - **username**: Unique username (3-50 characters)
    - **password**: Strong password (min 8 chars, must include uppercase, lowercase, digit)
    - **full_name**: Optional full name
    - **bio**: Optional user bio
    """
    result = auth_controller.register(db, user_data)
    return success(
        message="User registered successfully",
        data=result,
        status_code=status.HTTP_201_CREATED
    )

@router.post("/login", 
             tags=[app_constants.TAGS.get("auth", "Authentication")],
             summary="Login user")
def login(login_data: UserLogin, db: Session = Depends(get_db)):
    """
    Login with email and password
    
    - **email**: Registered email address
    - **password**: User password
    
    Returns access token and refresh token
    """
    result = auth_controller.login(db, login_data)
    return success(
        message="Login successful",
        data=result,
        status_code=status.HTTP_200_OK
    )

@router.post("/refresh", 
             tags=[app_constants.TAGS.get("auth", "Authentication")],
             summary="Refresh access token")
def refresh_access_token(token_data: TokenRefresh, db: Session = Depends(get_db)):
    """
    Refresh access token using refresh token
    
    - **refresh_token**: Valid refresh token
    """
    result = auth_controller.refresh_token(db, token_data.refresh_token)
    return success(
        message="Token refreshed successfully",
        data=result,
        status_code=status.HTTP_200_OK
    )

@router.post("/verify-email",
             tags=[app_constants.TAGS.get("auth", "Authentication")],
             summary="Verify email address")
def verify_email(verification_data: EmailVerification, db: Session = Depends(get_db)):
    """
    Verify email address with verification token
    
    - **token**: Email verification token
    """
    result = auth_controller.verify_email(db, verification_data.token)
    return success(
        message="Email verified successfully",
        data=result,
        status_code=status.HTTP_200_OK
    )

@router.post("/request-password-reset",
             tags=[app_constants.TAGS.get("auth", "Authentication")],
             summary="Request password reset")
def request_password_reset(reset_data: PasswordReset, db: Session = Depends(get_db)):
    """
    Request password reset link
    
    - **email**: Registered email address
    """
    result = auth_controller.request_password_reset(db, reset_data)
    return success(
        message="If the email exists, a reset link has been sent",
        data=result,
        status_code=status.HTTP_200_OK
    )

@router.post("/reset-password",
             tags=[app_constants.TAGS.get("auth", "Authentication")],
             summary="Reset password")
def reset_password(reset_data: PasswordResetConfirm, db: Session = Depends(get_db)):
    """
    Reset password with reset token
    
    - **token**: Password reset token
    - **new_password**: New password (min 8 chars, must include uppercase, lowercase, digit)
    """
    result = auth_controller.reset_password(db, reset_data)
    return success(
        message="Password reset successfully",
        data=result,
        status_code=status.HTTP_200_OK
    )

@router.get("/profile", 
            tags=[app_constants.TAGS.get("auth", "Authentication")],
            summary="Get user profile")
def get_profile(
    current_user = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Get current user profile with statistics
    
    Requires authentication token
    """
    result = auth_controller.get_profile(db, current_user.id)
    return success(
        message="Profile retrieved successfully",
        data=result,
        status_code=status.HTTP_200_OK
    )

@router.put("/profile", 
            tags=[app_constants.TAGS.get("auth", "Authentication")],
            summary="Update user profile")
def update_profile(
    update_data: UserUpdate,
    current_user = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Update user profile information
    
    - **full_name**: Updated full name
    - **bio**: Updated bio
    - **avatar_url**: Updated avatar URL
    
    Requires authentication token
    """
    result = auth_controller.update_profile(db, current_user.id, update_data)
    return success(
        message="Profile updated successfully",
        data=result,
        status_code=status.HTTP_200_OK
    )

@router.get("/me", 
            tags=[app_constants.TAGS.get("auth", "Authentication")],
            summary="Get current user info")
def get_current_user_info(current_user = Depends(get_current_user)):
    """
    Get current authenticated user information
    
    Requires authentication token
    """
    # Serialize the user data
    user_data = {
        "id": current_user.id,
        "email": current_user.email,
        "username": current_user.username,
        "full_name": current_user.full_name,
        "is_active": current_user.is_active,
        "is_verified": current_user.is_verified,
        "role": current_user.role.value,
        "subscription_tier": current_user.subscription_tier.value,
        "created_at": current_user.created_at,
        "updated_at": current_user.updated_at,
        "last_login": current_user.last_login,
        "avatar_url": current_user.avatar_url,
        "bio": current_user.bio
    }
    return success(
        message="User information retrieved successfully",
        data=user_data,
        status_code=status.HTTP_200_OK
    )

@router.post("/change-password",
            tags=[app_constants.TAGS.get("auth", "Authentication")],
            summary="Change user password")
def change_password(
    password_data: PasswordChange,
    current_user = Depends(get_current_verified_user),
    db: Session = Depends(get_db)
):
    """
    Change user password
    
    - **current_password**: Current password
    - **new_password**: New password (min 8 chars, must include uppercase, lowercase, digit)
    
    Requires authentication token and verified email
    """
    result = auth_controller.change_password(
        db, current_user.id, password_data.current_password, password_data.new_password
    )
    return success(
        message="Password changed successfully",
        data=result,
        status_code=status.HTTP_200_OK
    )

@router.delete("/account",
            tags=[app_constants.TAGS.get("auth", "Authentication")],
            summary="Delete user account")
def delete_account(
    current_user = Depends(get_current_verified_user),
    db: Session = Depends(get_db)
):
    """
    Delete user account (soft delete)
    
    This will permanently delete your account and all associated data.
    This action cannot be undone.
    
    Requires authentication token and verified email
    """
    result = auth_controller.delete_account(db, current_user.id)
    return success(
        message="Account deleted successfully",
        data=result,
        status_code=status.HTTP_200_OK
    )
