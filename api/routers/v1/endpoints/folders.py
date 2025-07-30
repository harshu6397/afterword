from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional

from core.dependencies import get_db, get_current_verified_user
from api.controllers.folder_controller import folder_controller
from api.controllers.content_controller import content_controller
from database.models import User
from api.schemas.folder_schemas import FolderListItem, FolderDetail, GenerateVersionRequest
from constants import app_constants

router = APIRouter()

@router.get("/folders", 
            response_model=List[FolderListItem],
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
        return folders
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to retrieve folders: {str(e)}"
        )

@router.get("/folders/{folder_id}", 
            response_model=FolderDetail,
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
        return folder_data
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
    try:
        # Get folder to extract YouTube URL and content type
        folder_data = folder_controller.get_folder_contents(
            db=db,
            user_id=current_user.id,
            folder_id=folder_id,
            skip=0,
            limit=1
        )
        
        folder = folder_data["folder"]
        
        # Generate new version using existing folder
        result = content_controller.generate_content(
            db=db,
            user_id=current_user.id,
            url=folder.youtube_url,
            content_type=request.content_type or folder.content_type,  # Allow content type override
            title=request.title,
            folder_id=folder_id,
            custom_prompt=request.custom_prompt,
            language=request.language,
            tone=request.tone,
            length=request.length,
            audience=request.audience,
            format_type=request.format
        )
        
        return result
        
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