from fastapi import APIRouter, status, Depends, HTTPException, Request
from sqlalchemy.orm import Session
from typing import List
from database.connection import get_db
from api.controllers.content_controller import content_controller
from api.handlers.response_handler import success
from api.services.transcribe_video_service import TranscriptionError
from api.schemas.content_schemas import (
    ContentGenerationRequest, EditContentRequest, ContentUpdateRequest, ContentResponse, 
    ContentListItem, ContentDetail
)
from typing import Dict, Any
from core.dependencies import get_current_verified_user
from database.models import User
from constants import success_messages, app_constants
from api.services.rate_limit_service import limiter, rate_limit_service
from api.services.subscription_limit_service import subscription_limit_service

router = APIRouter()

@router.post("/generate-content", 
             tags=[app_constants.TAGS["content"]], 
             summary="Generate Content from YouTube URL")
@limiter.limit("10/minute")  # Basic rate limit
def generate_content(
    request: Request,
    params: ContentGenerationRequest,
    current_user: User = Depends(get_current_verified_user),
    db: Session = Depends(get_db)
):
    """
    Generate content from YouTube video URL
    
    - **url**: YouTube video URL
    - **content_type**: Type of content (Blog, Notes, Article, Translation)
    - **title**: Optional custom title
    - **folder_id**: Optional folder ID to generate content in existing folder
    - **custom_prompt**: Optional custom prompt for content generation
    - **language**: Target language for content generation
    - **tone**: Tone of the content (professional, casual, academic, creative, technical, humorous)
    - **length**: Desired content length (short, medium, long, detailed)
    - **audience**: Target audience level (beginner, intermediate, advanced, general)
    - **format**: Content format (standard, qa, tutorial, list, comparison)
    
    Requires authentication and email verification
    """
    # Check subscription-based usage limits
    subscription_limit_service.enforce_usage_limit(db, current_user, "generate_content")
    
    # Check tier-specific rate limit
    if not rate_limit_service.check_rate_limit(current_user, "content_generation", request):
        user_limits = rate_limit_service.get_user_tier_limits(current_user)
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=f"Content generation rate limit exceeded. Your plan allows {user_limits['content_generation']} per hour. Please try again later."
        )
    
    try:
        # Increment usage counter
        rate_limit_service.increment_usage(current_user, "content_generation", request)
        
        result = content_controller.generate_content(
            db=db,
            user_id=current_user.id,
            url=params.url,
            content_type=params.content_type,
            title=params.title,
            folder_id=params.folder_id,
            custom_prompt=params.custom_prompt,
            language=params.language,
            tone=params.tone,
            length=params.length,
            audience=params.audience,
            format_type=params.format
        )
        return success(
            message=success_messages.CONTENT_GENERATION_SUCCESS,
            data=result,
            status_code=status.HTTP_201_CREATED
        )
    except TranscriptionError as e:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(e))
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Content generation failed: {str(e)}"
        )

@router.post("/edit-content", 
             tags=[app_constants.TAGS["content"]], 
             summary="Edit Existing Content")
@limiter.limit("20/minute")  # Higher limit for editing
def edit_content(
    request: Request,
    params: EditContentRequest,
    current_user: User = Depends(get_current_verified_user),
    db: Session = Depends(get_db)
):
    """
    Edit existing content with AI assistance
    
    - **content_id**: ID of the content to edit
    - **changes**: Description of changes to make
    
    Requires authentication and email verification
    """
    # Check tier-specific rate limit for editing
    if not rate_limit_service.check_rate_limit(current_user, "content_editing", request):
        user_limits = rate_limit_service.get_user_tier_limits(current_user)
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=f"Content editing rate limit exceeded. Your plan allows {user_limits['content_editing']} per hour. Please try again later."
        )
    
    try:
        # Increment usage counter
        rate_limit_service.increment_usage(current_user, "content_editing", request)
        
        result = content_controller.edit_content(
            db=db,
            user_id=current_user.id,
            content_id=params.content_id,
            changes=params.changes
        )
        return success(
            message=success_messages.CONTENT_AI_EDIT_SUCCESS,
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
            detail=f"Content editing failed: {str(e)}"
        )

@router.get("/my-contents", 
            tags=[app_constants.TAGS["content"]], 
            summary="Get User's Content List")
def get_my_contents(
    skip: int = 0,
    limit: int = 20,
    current_user: User = Depends(get_current_verified_user),
    db: Session = Depends(get_db)
):
    """
    Get current user's content list with pagination
    
    - **skip**: Number of items to skip (for pagination)
    - **limit**: Maximum number of items to return
    
    Requires authentication and email verification
    """
    try:
        contents = content_controller.get_user_contents(
            db=db,
            user_id=current_user.id,
            skip=skip,
            limit=limit
        )
        return success(
            message="Contents retrieved successfully",
            data=contents,
            status_code=status.HTTP_200_OK
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to retrieve contents: {str(e)}"
        )

@router.get("/my-contents/{content_id}", 
            tags=[app_constants.TAGS["content"]], 
            summary="Get Specific Content")
def get_content_by_id(
    content_id: int,
    current_user: User = Depends(get_current_verified_user),
    db: Session = Depends(get_db)
):
    """
    Get specific content by ID
    
    - **content_id**: ID of the content to retrieve
    
    Requires authentication and email verification
    """
    try:
        content = content_controller.get_content_by_id(
            db=db,
            user_id=current_user.id,
            content_id=content_id
        )
        return success(
            message="Content retrieved successfully",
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
            detail=f"Failed to retrieve content: {str(e)}"
        )

@router.put("/my-contents/{content_id}", 
            tags=[app_constants.TAGS["content"]], 
            summary="Update Content")
def update_content(
    content_id: int,
    params: ContentUpdateRequest,
    current_user: User = Depends(get_current_verified_user),
    db: Session = Depends(get_db)
):
    """
    Update specific content by ID
    
    - **content_id**: ID of the content to update
    - **generated_content**: Updated content text
    
    Requires authentication and email verification
    """
    try:
        content = content_controller.update_content(
            db=db,
            user_id=current_user.id,
            content_id=content_id,
            generated_content=params.generated_content
        )
        return success(
            message="Content updated successfully",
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
            detail=f"Failed to update content: {str(e)}"
        )

@router.delete("/my-contents/{content_id}", 
               tags=[app_constants.TAGS["content"]], 
               summary="Delete Content")
def delete_content(
    content_id: int,
    current_user: User = Depends(get_current_verified_user),
    db: Session = Depends(get_db)
):
    """
    Delete specific content by ID
    
    - **content_id**: ID of the content to delete
    
    Requires authentication and email verification
    """
    try:
        result = content_controller.delete_content(
            db=db,
            user_id=current_user.id,
            content_id=content_id
        )
        return success(
            message="Content deleted successfully",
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
            detail=f"Failed to delete content: {str(e)}"
        )

@router.get("/my-contents/{content_id}/history", 
            tags=[app_constants.TAGS["content"]], 
            summary="Get Content Version History")
def get_content_history(
    content_id: int,
    current_user: User = Depends(get_current_verified_user),
    db: Session = Depends(get_db)
):
    """
    Get version history for specific content
    
    - **content_id**: ID of the content to get history for
    
    Requires authentication and email verification
    """
    try:
        history = content_controller.get_content_history(
            db=db,
            user_id=current_user.id,
            content_id=content_id
        )
        return success(
            message="Content history retrieved successfully",
            data=history,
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
            detail=f"Failed to retrieve content history: {str(e)}"
        )

@router.get("/my-contents/{content_id}/versions/{version_number}", 
            tags=[app_constants.TAGS["content"]], 
            summary="Get Specific Content Version")
def get_content_version(
    content_id: int,
    version_number: int,
    current_user: User = Depends(get_current_verified_user),
    db: Session = Depends(get_db)
):
    """
    Get specific version of content
    
    - **content_id**: ID of the content
    - **version_number**: Version number to retrieve
    
    Requires authentication and email verification
    """
    try:
        version = content_controller.get_content_version(
            db=db,
            user_id=current_user.id,
            content_id=content_id,
            version_number=version_number
        )
        return success(
            message="Content version retrieved successfully",
            data=version,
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
            detail=f"Failed to retrieve content version: {str(e)}"
        )

@router.post("/my-contents/{content_id}/restore/{version_number}", 
             tags=[app_constants.TAGS["content"]], 
             summary="Restore Content to Previous Version")
def restore_content_version(
    content_id: int,
    version_number: int,
    current_user: User = Depends(get_current_verified_user),
    db: Session = Depends(get_db)
):
    """
    Restore content to a specific previous version
    
    - **content_id**: ID of the content to restore
    - **version_number**: Version number to restore to
    
    Requires authentication and email verification
    """
    try:
        result = content_controller.restore_content_version(
            db=db,
            user_id=current_user.id,
            content_id=content_id,
            version_number=version_number
        )
        return success(
            message="Content restored successfully",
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
            detail=f"Failed to restore content version: {str(e)}"
        )

@router.post("/my-contents/{content_id}/export/pdf", 
             tags=[app_constants.TAGS["content"]], 
             summary="Export Content to PDF")
def export_content_to_pdf(
    request: Request,
    content_id: int,
    current_user: User = Depends(get_current_verified_user),
    db: Session = Depends(get_db)
):
    """
    Export content to PDF format
    
    - **content_id**: ID of the content to export
    
    Requires authentication and email verification
    """
    # Check subscription-based usage limits
    subscription_limit_service.enforce_usage_limit(db, current_user, "export_content")
    
    # Check tier-specific rate limit
    if not rate_limit_service.check_rate_limit(current_user, "export", request):
        user_limits = rate_limit_service.get_user_tier_limits(current_user)
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=f"Export rate limit exceeded. Your plan allows {user_limits['export']} per hour. Please try again later."
        )
    
    try:
        # Increment usage counter
        rate_limit_service.increment_usage(current_user, "export", request)
        result = content_controller.export_content_to_pdf(
            db=db,
            user_id=current_user.id,
            content_id=content_id
        )
        return success(
            message="Content exported to PDF successfully",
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
            detail=f"Failed to export content to PDF: {str(e)}"
        )

@router.post("/my-contents/{content_id}/export/docx", 
             tags=[app_constants.TAGS["content"]], 
             summary="Export Content to DOCX")
def export_content_to_docx(
    request: Request,
    content_id: int,
    current_user: User = Depends(get_current_verified_user),
    db: Session = Depends(get_db)
):
    """
    Export content to DOCX format
    
    - **content_id**: ID of the content to export
    
    Requires authentication and email verification
    """
    # Check subscription-based usage limits
    subscription_limit_service.enforce_usage_limit(db, current_user, "export_content")
    
    # Check tier-specific rate limit
    if not rate_limit_service.check_rate_limit(current_user, "export", request):
        user_limits = rate_limit_service.get_user_tier_limits(current_user)
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=f"Export rate limit exceeded. Your plan allows {user_limits['export']} per hour. Please try again later."
        )
    
    try:
        # Increment usage counter
        rate_limit_service.increment_usage(current_user, "export", request)
        result = content_controller.export_content_to_docx(
            db=db,
            user_id=current_user.id,
            content_id=content_id
        )
        return success(
            message="Content exported to DOCX successfully",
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
            detail=f"Failed to export content to DOCX: {str(e)}"
        )

@router.get("/usage-stats", 
            tags=[app_constants.TAGS["content"]], 
            summary="Get User Usage Statistics")
def get_usage_stats(
    days: int = 30,
    current_user: User = Depends(get_current_verified_user),
    db: Session = Depends(get_db)
):
    """
    Get user's usage statistics for the past N days
    
    - **days**: Number of days to look back (default: 30)
    
    Requires authentication and email verification
    """
    try:
        stats = content_controller.get_user_usage_stats(
            db=db,
            user_id=current_user.id,
            days=days
        )
        
        # Add current rate limit info and subscription limits
        from api.services.rate_limit_service import rate_limit_service
        user_limits = rate_limit_service.get_user_tier_limits(current_user)
        subscription_limits = subscription_limit_service.get_all_usage_limits(db, current_user)
        
        result = {
            "usage_stats": stats,
            "subscription_tier": current_user.subscription_tier.value,
            "rate_limits": user_limits,
            "subscription_limits": subscription_limits
        }
        
        return success(
            message="Usage statistics retrieved successfully",
            data=result,
            status_code=status.HTTP_200_OK
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to retrieve usage statistics: {str(e)}"
        )

@router.get("/stats", 
            tags=[app_constants.TAGS["content"]], 
            summary="Get User Content Statistics")
def get_content_stats(
    current_user: User = Depends(get_current_verified_user),
    db: Session = Depends(get_db)
):
    """
    Get user's content statistics including total count and recent content
    
    Requires authentication and email verification
    """
    try:
        stats = content_controller.get_user_content_stats(db, current_user.id)
        return success(
            message="Content statistics retrieved successfully",
            data=stats,
            status_code=status.HTTP_200_OK
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to retrieve content statistics: {str(e)}"
        )

@router.get("/recently-transcribed-videos", 
            tags=[app_constants.TAGS["content"]], 
            summary="Get Recently Transcribed Unique Videos")
def get_recently_transcribed_videos(
    limit: int = 6,
    current_user: User = Depends(get_current_verified_user),
    db: Session = Depends(get_db)
):
    """
    Get recently transcribed unique YouTube videos with their content data
    
    - **limit**: Maximum number of unique videos to return (default: 6)
    
    Returns unique YouTube videos that have been transcribed, with statistics about
    the content generated from each video.
    
    Requires authentication and email verification
    """
    try:
        videos_data = content_controller.get_recently_transcribed_videos(db, current_user.id, limit)
        return success(
            message="Recently transcribed videos retrieved successfully",
            data=videos_data,
            status_code=status.HTTP_200_OK
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to retrieve recently transcribed videos: {str(e)}"
        )