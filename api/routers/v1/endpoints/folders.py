from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.orm import Session
from typing import List, Optional

from core.dependencies import get_db, get_current_verified_user
from api.controllers.folder_controller import folder_controller
from api.controllers.content_controller import content_controller
from database.models import User
from api.services.subscription_limit_service import subscription_limit_service
from api.services.rate_limit_service import rate_limit_service
from api.schemas.folder_schemas import FolderListItem, FolderDetail, GenerateVersionRequest
from api.handlers.response_handler import success
from api.services.transcribe_video_service import TranscriptionError
from constants import app_constants

router = APIRouter()

@router.get("/folders", 
            tags=[app_constants.TAGS["content"]], 
            summary="Get User's Content Folders")
def get_user_folders(
    skip: int = 0,
    limit: int = 20,
    current_user: User = Depends(get_current_verified_user),
    db: Session = Depends(get_db)
):
    """
    Get current user's content folders with pagination
    
    - **skip**: Number of items to skip (for pagination)
    - **limit**: Maximum number of items to return
    
    Requires authentication and email verification
    """
    try:
        folders = folder_controller.get_user_folders(
            db=db,
            user_id=current_user.id,
            skip=skip,
            limit=limit
        )
        return success(
            message="Folders retrieved successfully",
            data=folders,
            status_code=status.HTTP_200_OK
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to retrieve folders: {str(e)}"
        )

@router.get("/folders/{folder_id}", 
            tags=[app_constants.TAGS["content"]], 
            summary="Get Folder Contents")
def get_folder_contents(
    folder_id: int,
    skip: int = 0,
    limit: int = 20,
    current_user: User = Depends(get_current_verified_user),
    db: Session = Depends(get_db)
):
    """
    Get all versions of content within a specific folder
    
    - **folder_id**: ID of the folder to retrieve
    - **skip**: Number of items to skip (for pagination)
    - **limit**: Maximum number of items to return
    
    Requires authentication and email verification
    """
    try:
        folder_data = folder_controller.get_folder_contents(
            db=db,
            user_id=current_user.id,
            folder_id=folder_id,
            skip=skip,
            limit=limit
        )
        return success(
            message="Folder contents retrieved successfully",
            data=folder_data,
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
            detail=f"Failed to retrieve folder contents: {str(e)}"
        )

@router.post("/folders/{folder_id}/generate", 
             tags=[app_constants.TAGS["content"]], 
             summary="Generate New Version in Folder")
def generate_new_version_in_folder(
    http_request: Request,
    folder_id: int,
    request: GenerateVersionRequest,
    current_user: User = Depends(get_current_verified_user),
    db: Session = Depends(get_db)
):
    """
    Generate a new version of content within an existing folder
    
    - **folder_id**: ID of the folder to add the new version to
    - **request**: Generation parameters (title, custom prompt, etc.)
    
    Requires authentication and email verification
    """
    # Check subscription-based usage limits
    subscription_limit_service.enforce_usage_limit(db, current_user, "generate_content")
    
    # Check tier-specific rate limit
    if not rate_limit_service.check_rate_limit(current_user, "content_generation", http_request):
        user_limits = rate_limit_service.get_user_tier_limits(current_user)
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=f"Content generation rate limit exceeded. Your plan allows {user_limits['content_generation']} per hour. Please try again later."
        )
    
    try:
        # Increment usage counter
        rate_limit_service.increment_usage(current_user, "content_generation", http_request)
        # Get folder to extract YouTube URL and content type
        folder_data = folder_controller.get_folder_contents(
            db=db,
            user_id=current_user.id,
            folder_id=folder_id,
            skip=0,
            limit=1
        )
        
        folder = folder_data["folder"]
        
        # Determine which URL to use and whether to create version or new content
        target_url = request.url if request.url else folder.youtube_url
        is_same_url = target_url == folder.youtube_url
        
        if is_same_url:
            # Same URL: Create version in existing folder
            result = content_controller.generate_content(
                db=db,
                user_id=current_user.id,
                url=target_url,
                content_type=request.content_type or folder.content_type,
                title=request.title,
                folder_id=folder_id,  # Use existing folder for versioning
                custom_prompt=request.custom_prompt,
                language=request.language,
                tone=request.tone,
                length=request.length,
                audience=request.audience,
                format_type=request.format
            )
        else:
            # Different URL: Create new content in this folder (not as version)
            result = content_controller.generate_content_in_specific_folder(
                db=db,
                user_id=current_user.id,
                url=target_url,
                content_type=request.content_type or folder.content_type,
                title=request.title,
                folder_id=folder_id,  # Force into this specific folder
                custom_prompt=request.custom_prompt,
                language=request.language,
                tone=request.tone,
                length=request.length,
                audience=request.audience,
                format_type=request.format
            )
        
        return success(
            message="Content generated successfully",
            data=result,
            status_code=status.HTTP_201_CREATED
        )
        
    except TranscriptionError as e:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(e))
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(e)
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to generate new version: {str(e)}"
        )