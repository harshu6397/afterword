from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.orm import Session
from typing import List, Optional

from core.dependencies import get_db, get_current_verified_user
from api.controllers.share_controller import share_controller
from database.models import User
from api.services.subscription_limit_service import subscription_limit_service
from api.services.rate_limit_service import rate_limit_service
from api.schemas.share_schemas import (
    CreateShareLinkRequest, ShareLinkResponse, ShareLinkListItem, 
    SharedContentView, ShareLinkUpdateRequest, SharePasswordRequest
)
from api.handlers.response_handler import success
from constants import app_constants

router = APIRouter()

@router.post("/create-share-link", 
             response_model=ShareLinkResponse,
             tags=[app_constants.TAGS["content"]], 
             summary="Create Share Link")
def create_share_link(
    request: Request,
    params: CreateShareLinkRequest,
    current_user: User = Depends(get_current_verified_user),
    db: Session = Depends(get_db)
):
    """
    Create a new share link for content
    
    - **content_id**: ID of the content to share
    - **link_type**: Type of link (TEMPORARY, PERMANENT, PASSWORD_PROTECTED)
    - **password**: Password for protected links
    - **expires_in_hours**: Hours until expiration (for TEMPORARY links)
    - **max_views**: Maximum number of views allowed
    - **allow_download**: Allow downloading content
    
    Requires authentication and email verification
    """
    # Check subscription-based usage limits
    subscription_limit_service.enforce_usage_limit(db, current_user, "create_share_link")
    
    # Check tier-specific rate limit
    if not rate_limit_service.check_rate_limit(current_user, "api_calls", request):
        user_limits = rate_limit_service.get_user_tier_limits(current_user)
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=f"API rate limit exceeded. Your plan allows {user_limits['api_calls']} per hour. Please try again later."
        )
    
    try:
        # Increment usage counter
        rate_limit_service.increment_usage(current_user, "api_calls", request)
        share_link = share_controller.create_share_link(
            db=db,
            user_id=current_user.id,
            content_id=params.content_id,
            link_type=params.link_type,
            password=params.password,
            expires_in_hours=params.expires_in_hours,
            max_views=params.max_views,
            allow_download=params.allow_download
        )
        return success(
            message="Share link created successfully",
            data=share_link,
            status_code=status.HTTP_201_CREATED
        )
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(e)
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to create share link: {str(e)}"
        )

@router.get("/my-share-links", 
            tags=[app_constants.TAGS["content"]], 
            summary="Get User's Share Links")
def get_my_share_links(
    skip: int = 0,
    limit: int = 20,
    current_user: User = Depends(get_current_verified_user),
    db: Session = Depends(get_db)
):
    """
    Get current user's share links with pagination
    
    - **skip**: Number of items to skip (for pagination)
    - **limit**: Maximum number of items to return
    
    Requires authentication and email verification
    """
    try:
        share_links = share_controller.get_user_share_links(
            db=db,
            user_id=current_user.id,
            skip=skip,
            limit=limit
        )
        return success(
            message="Share links retrieved successfully",
            data=share_links,
            status_code=status.HTTP_200_OK
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to retrieve share links: {str(e)}"
        )

@router.put("/share-links/{share_link_id}", 
            tags=[app_constants.TAGS["content"]], 
            summary="Update Share Link")
def update_share_link(
    share_link_id: int,
    params: ShareLinkUpdateRequest,
    current_user: User = Depends(get_current_verified_user),
    db: Session = Depends(get_db)
):
    """
    Update share link settings
    
    - **share_link_id**: ID of the share link to update
    - **is_active**: Activate/deactivate link
    - **expires_in_hours**: Update expiration time
    - **max_views**: Update maximum views
    - **allow_download**: Update download permission
    
    Requires authentication and email verification
    """
    try:
        share_link = share_controller.update_share_link(
            db=db,
            user_id=current_user.id,
            share_link_id=share_link_id,
            is_active=params.is_active,
            expires_in_hours=params.expires_in_hours,
            max_views=params.max_views,
            allow_download=params.allow_download
        )
        return success(
            message="Share link updated successfully",
            data=share_link,
            status_code=status.HTTP_200_OK
        )
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(e)
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to update share link: {str(e)}"
        )

@router.delete("/share-links/{share_link_id}", 
               tags=[app_constants.TAGS["content"]], 
               summary="Delete Share Link")
def delete_share_link(
    share_link_id: int,
    current_user: User = Depends(get_current_verified_user),
    db: Session = Depends(get_db)
):
    """
    Delete a share link
    
    - **share_link_id**: ID of the share link to delete
    
    Requires authentication and email verification
    """
    try:
        result = share_controller.delete_share_link(
            db=db,
            user_id=current_user.id,
            share_link_id=share_link_id
        )
        return success(
            message="Share link deleted successfully",
            data=result,
            status_code=status.HTTP_200_OK
        )
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(e)
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to delete share link: {str(e)}"
        )

# Public endpoints (no authentication required)

@router.get("/shared/{share_token}", 
            tags=["public"], 
            summary="View Shared Content")
def view_shared_content(
    share_token: str,
    db: Session = Depends(get_db)
):
    """
    View shared content using share token (public access)
    
    - **share_token**: Share token for the content
    
    No authentication required
    """
    try:
        content = share_controller.get_shared_content(
            db=db,
            share_token=share_token
        )
        return success(
            message="Shared content retrieved successfully",
            data=content,
            status_code=status.HTTP_200_OK
        )
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(e)
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to retrieve shared content: {str(e)}"
        )

@router.post("/shared/{share_token}/access", 
             tags=["public"], 
             summary="Access Password Protected Content")
def access_protected_content(
    share_token: str,
    params: SharePasswordRequest,
    db: Session = Depends(get_db)
):
    """
    Access password protected shared content
    
    - **share_token**: Share token for the content
    - **password**: Password to access the content
    
    No authentication required
    """
    try:
        content = share_controller.get_shared_content(
            db=db,
            share_token=share_token,
            password=params.password
        )
        return success(
            message="Protected content accessed successfully",
            data=content,
            status_code=status.HTTP_200_OK
        )
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=str(e)
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to access protected content: {str(e)}"
        )