from fastapi import APIRouter, Depends, UploadFile, File, Form, Query, Path, HTTPException
from fastapi.responses import JSONResponse
from typing import Optional, List
from sqlalchemy.orm import Session

from database.connection import get_db
from database.models import User
from core.dependencies import get_current_user
from api.controllers.s3_controller import s3_controller
from api.schemas.s3_schemas import (
    FileUploadResponse,
    PresignedUrlRequest,
    PresignedUrlResponse,
    FileInfoResponse,
    FileListResponse,
    FileDeleteResponse,
    FileUploadMetadata,
    BulkDeleteRequest,
    BulkDeleteResponse
)
from api.handlers.response_handler import success, error
from api.utils.logger import logger

router = APIRouter(prefix="/s3", tags=["S3 Storage"])


@router.post("/upload-avatar", response_model=FileUploadResponse)
async def upload_avatar(
    file: UploadFile = File(..., description="Avatar image file"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Upload user avatar image
    
    - **file**: Avatar image file (jpg, jpeg, png, gif, webp)
    - Automatically replaces existing avatar
    - Updates user profile with new avatar URL
    """
    try:
        # Validate file type for avatar
        allowed_types = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp']
        if file.content_type not in allowed_types:
            raise HTTPException(
                status_code=400,
                detail=f"Invalid file type. Allowed types: {', '.join(allowed_types)}"
            )
        
        # Validate file size (max 5MB for avatar)
        file_content = await file.read()
        await file.seek(0)  # Reset file pointer
        
        max_size = 5 * 1024 * 1024  # 5MB
        if len(file_content) > max_size:
            raise HTTPException(
                status_code=400,
                detail="File too large. Maximum size is 5MB for avatars"
            )
        
        # Delete existing avatars before uploading new one
        from api.services.s3_service import s3_service
        await s3_service.delete_user_avatars(current_user.id)
        
        # Prepare metadata for avatar
        metadata = FileUploadMetadata(
            description=f"Avatar for user {current_user.username}",
            category="avatar",
            tags=["avatar", "profile"],
            is_public=True  # Avatars are typically public
        )
        
        # Upload avatar to avatars folder
        result = await s3_controller.upload_file(
            file=file,
            current_user=current_user,
            folder="avatars",
            metadata=metadata
        )
        
        # Update user's avatar_url in database
        current_user.avatar_url = result.public_url
        db.commit()
        db.refresh(current_user)
        
        logger.info(f"Avatar uploaded successfully for user {current_user.id}: {result.public_url}")
        
        return result
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Avatar upload endpoint error: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail="Avatar upload failed"
        )


@router.post("/upload", response_model=FileUploadResponse)
async def upload_file(
    file: UploadFile = File(..., description="File to upload"),
    folder: str = Form("uploads", description="S3 folder to upload to"),
    description: Optional[str] = Form(None, description="File description"),
    category: Optional[str] = Form(None, description="File category"),
    tags: Optional[str] = Form(None, description="Comma-separated tags"),
    is_public: bool = Form(False, description="Whether file is publicly accessible"),
    current_user: User = Depends(get_current_user)
):
    """
    Upload a file to S3
    
    - **file**: The file to upload
    - **folder**: S3 folder to upload to (default: uploads)
    - **description**: Optional file description
    - **category**: Optional file category
    - **tags**: Optional comma-separated tags
    - **is_public**: Whether file should be publicly accessible
    """
    try:
        # Prepare metadata
        metadata = None
        if any([description, category, tags, is_public]):
            tag_list = [tag.strip() for tag in tags.split(',')] if tags else None
            metadata = FileUploadMetadata(
                description=description,
                category=category,
                tags=tag_list,
                is_public=is_public
            )
        
        # Upload file
        result = await s3_controller.upload_file(
            file=file,
            current_user=current_user,
            folder=folder,
            metadata=metadata
        )
        
        return result
        
    except Exception as e:
        logger.error(f"File upload endpoint error: {str(e)}")
        raise e


@router.post("/presigned-url", response_model=PresignedUrlResponse)
async def generate_presigned_url(
    request: PresignedUrlRequest,
    current_user: User = Depends(get_current_user)
):
    """
    Generate a presigned URL for file access
    
    - **file_key**: S3 key of the file
    - **expiration**: URL expiration time in seconds (default: 3600, max: 604800)
    - **method**: HTTP method for the URL (GET or PUT)
    """
    try:
        result = s3_controller.generate_presigned_url(
            request=request,
            current_user=current_user
        )
        
        return result
        
    except Exception as e:
        logger.error(f"Presigned URL endpoint error: {str(e)}")
        raise e


@router.get("/file-info/{file_key:path}", response_model=FileInfoResponse)
async def get_file_info(
    file_key: str = Path(..., description="S3 key of the file"),
    current_user: User = Depends(get_current_user)
):
    """
    Get information about a specific file
    
    - **file_key**: S3 key of the file
    """
    try:
        result = s3_controller.get_file_info(
            file_key=file_key,
            current_user=current_user
        )
        
        return result
        
    except Exception as e:
        logger.error(f"Get file info endpoint error: {str(e)}")
        raise e


@router.get("/files", response_model=FileListResponse)
async def list_user_files(
    folder: str = Query("uploads", description="S3 folder to search in"),
    limit: int = Query(100, description="Maximum number of files to return", ge=1, le=1000),
    current_user: User = Depends(get_current_user)
):
    """
    List files uploaded by the current user
    
    - **folder**: S3 folder to search in (default: uploads)
    - **limit**: Maximum number of files to return (1-1000, default: 100)
    """
    try:
        result = s3_controller.list_user_files(
            current_user=current_user,
            folder=folder,
            limit=limit
        )
        
        return result
        
    except Exception as e:
        logger.error(f"List files endpoint error: {str(e)}")
        raise e


@router.delete("/file/{file_key:path}", response_model=FileDeleteResponse)
async def delete_file(
    file_key: str = Path(..., description="S3 key of the file to delete"),
    current_user: User = Depends(get_current_user)
):
    """
    Delete a specific file from S3
    
    - **file_key**: S3 key of the file to delete
    """
    try:
        result = s3_controller.delete_file(
            file_key=file_key,
            current_user=current_user
        )
        
        return result
        
    except Exception as e:
        logger.error(f"Delete file endpoint error: {str(e)}")
        raise e


@router.post("/bulk-delete", response_model=BulkDeleteResponse)
async def bulk_delete_files(
    request: BulkDeleteRequest,
    current_user: User = Depends(get_current_user)
):
    """
    Delete multiple files from S3
    
    - **file_keys**: List of S3 keys to delete
    """
    try:
        result = s3_controller.bulk_delete_files(
            request=request,
            current_user=current_user
        )
        
        return result
        
    except Exception as e:
        logger.error(f"Bulk delete endpoint error: {str(e)}")
        raise e


@router.get("/health")
async def s3_health_check():
    """
    Check S3 service health
    """
    try:
        from api.services.s3_service import s3_service
        
        # Basic health check
        if s3_service.s3_client is None:
            return JSONResponse(
                status_code=503,
                content={
                    "status": "unhealthy",
                    "message": "S3 client not initialized"
                }
            )
        
        # Try to list objects (this will verify connectivity)
        try:
            s3_service.s3_client.list_objects_v2(
                Bucket=s3_service.bucket_name,
                MaxKeys=1
            )
            
            return {
                "status": "healthy",
                "service": "S3",
                "bucket": s3_service.bucket_name,
                "region": s3_service.region
            }
            
        except Exception as e:
            return JSONResponse(
                status_code=503,
                content={
                    "status": "unhealthy",
                    "message": f"S3 connectivity issue: {str(e)}"
                }
            )
            
    except Exception as e:
        logger.error(f"S3 health check error: {str(e)}")
        return JSONResponse(
            status_code=500,
            content={
                "status": "error",
                "message": "Health check failed"
            }
        )
