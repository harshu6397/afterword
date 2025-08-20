from fastapi import HTTPException, UploadFile, Depends
from sqlalchemy.orm import Session
from typing import Optional, List, Dict, Any
from database.connection import get_db
from database.models import User
from api.services.s3_service import s3_service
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
from api.utils.logger import logger
from core.dependencies import get_current_user


class S3Controller:
    """Controller for S3 file operations"""
    
    async def upload_file(
        self,
        file: UploadFile,
        current_user: User,
        folder: str = "uploads",
        metadata: Optional[FileUploadMetadata] = None
    ) -> FileUploadResponse:
        """
        Upload a file to S3
        
        Args:
            file: The file to upload
            current_user: Current authenticated user
            folder: S3 folder to upload to
            metadata: Additional file metadata
            
        Returns:
            FileUploadResponse with upload details
        """
        try:
            # Upload file using S3 service (pass metadata object directly)
            result = await s3_service.upload_file(
                file=file,
                user_id=current_user.id,
                folder=folder,
                metadata=metadata  # Pass the metadata object directly
            )
            
            logger.info(f"File uploaded successfully by user {current_user.id}: {result['file_key']}")
            
            return FileUploadResponse(**result)
            
        except HTTPException:
            raise
        except Exception as e:
            logger.error(f"Error in upload_file controller: {str(e)}")
            raise HTTPException(status_code=500, detail="File upload failed")
    
    def generate_presigned_url(
        self,
        request: PresignedUrlRequest,
        current_user: User
    ) -> PresignedUrlResponse:
        """
        Generate presigned URL for file access
        
        Args:
            request: Presigned URL request details
            current_user: Current authenticated user
            
        Returns:
            PresignedUrlResponse with the presigned URL
        """
        try:
            # Check if user has access to this file (basic check by user ID in path)
            if not self._user_can_access_file(request.file_key, current_user.id):
                raise HTTPException(status_code=403, detail="Access denied to this file")
            
            # Generate presigned URL
            presigned_url = s3_service.generate_presigned_url(
                file_key=request.file_key,
                expiration=request.expiration,
                method=request.method
            )
            
            logger.info(f"Presigned URL generated for user {current_user.id}: {request.file_key}")
            
            return PresignedUrlResponse(
                presigned_url=presigned_url,
                expiration=request.expiration,
                method=request.method
            )
            
        except HTTPException:
            raise
        except Exception as e:
            logger.error(f"Error generating presigned URL: {str(e)}")
            raise HTTPException(status_code=500, detail="Failed to generate presigned URL")
    
    def get_file_info(
        self,
        file_key: str,
        current_user: User
    ) -> FileInfoResponse:
        """
        Get file information
        
        Args:
            file_key: S3 key of the file
            current_user: Current authenticated user
            
        Returns:
            FileInfoResponse with file details
        """
        try:
            # Check if user has access to this file
            if not self._user_can_access_file(file_key, current_user.id):
                raise HTTPException(status_code=403, detail="Access denied to this file")
            
            # Get file info from S3
            file_info = s3_service.get_file_info(file_key)
            
            if not file_info:
                raise HTTPException(status_code=404, detail="File not found")
            
            return FileInfoResponse(**file_info)
            
        except HTTPException:
            raise
        except Exception as e:
            logger.error(f"Error getting file info: {str(e)}")
            raise HTTPException(status_code=500, detail="Failed to get file information")
    
    def list_user_files(
        self,
        current_user: User,
        folder: str = "uploads",
        limit: int = 100
    ) -> FileListResponse:
        """
        List files uploaded by the current user
        
        Args:
            current_user: Current authenticated user
            folder: S3 folder to search in
            limit: Maximum number of files to return
            
        Returns:
            FileListResponse with list of files
        """
        try:
            # Get user's files from S3
            files = s3_service.list_user_files(
                user_id=current_user.id,
                folder=folder,
                limit=limit
            )
            
            # Convert to response format
            file_responses = [
                FileInfoResponse(
                    file_key=file_info['file_key'],
                    size=file_info.get('size'),
                    content_type=file_info.get('content_type'),
                    last_modified=file_info.get('last_modified'),
                    metadata=file_info.get('metadata', {}),
                    etag=file_info.get('etag')
                )
                for file_info in files
            ]
            
            return FileListResponse(
                files=file_responses,
                total_count=len(file_responses)
            )
            
        except Exception as e:
            logger.error(f"Error listing user files: {str(e)}")
            raise HTTPException(status_code=500, detail="Failed to list files")
    
    def delete_file(
        self,
        file_key: str,
        current_user: User
    ) -> FileDeleteResponse:
        """
        Delete a file from S3
        
        Args:
            file_key: S3 key of the file to delete
            current_user: Current authenticated user
            
        Returns:
            FileDeleteResponse with deletion status
        """
        try:
            # Check if user has access to this file
            if not self._user_can_access_file(file_key, current_user.id):
                raise HTTPException(status_code=403, detail="Access denied to this file")
            
            # Check if file exists
            file_info = s3_service.get_file_info(file_key)
            if not file_info:
                raise HTTPException(status_code=404, detail="File not found")
            
            # Delete file from S3
            success = s3_service.delete_file(file_key)
            
            if success:
                logger.info(f"File deleted successfully by user {current_user.id}: {file_key}")
                return FileDeleteResponse(
                    success=True,
                    file_key=file_key,
                    message="File deleted successfully"
                )
            else:
                raise HTTPException(status_code=500, detail="Failed to delete file")
            
        except HTTPException:
            raise
        except Exception as e:
            logger.error(f"Error deleting file: {str(e)}")
            raise HTTPException(status_code=500, detail="Failed to delete file")
    
    def bulk_delete_files(
        self,
        request: BulkDeleteRequest,
        current_user: User
    ) -> BulkDeleteResponse:
        """
        Delete multiple files from S3
        
        Args:
            request: Bulk delete request with file keys
            current_user: Current authenticated user
            
        Returns:
            BulkDeleteResponse with deletion results
        """
        try:
            successful_deletes = []
            failed_deletes = []
            
            for file_key in request.file_keys:
                try:
                    # Check if user has access to this file
                    if not self._user_can_access_file(file_key, current_user.id):
                        failed_deletes.append({
                            "file_key": file_key,
                            "error": "Access denied"
                        })
                        continue
                    
                    # Delete file
                    success = s3_service.delete_file(file_key)
                    
                    if success:
                        successful_deletes.append(file_key)
                    else:
                        failed_deletes.append({
                            "file_key": file_key,
                            "error": "Deletion failed"
                        })
                        
                except Exception as e:
                    failed_deletes.append({
                        "file_key": file_key,
                        "error": str(e)
                    })
            
            logger.info(f"Bulk delete completed by user {current_user.id}: {len(successful_deletes)} successful, {len(failed_deletes)} failed")
            
            return BulkDeleteResponse(
                successful_deletes=successful_deletes,
                failed_deletes=failed_deletes,
                total_requested=len(request.file_keys),
                total_successful=len(successful_deletes),
                total_failed=len(failed_deletes)
            )
            
        except Exception as e:
            logger.error(f"Error in bulk delete: {str(e)}")
            raise HTTPException(status_code=500, detail="Bulk delete operation failed")
    
    def _user_can_access_file(self, file_key: str, user_id: int) -> bool:
        """
        Check if user can access the specified file
        
        Args:
            file_key: S3 key of the file
            user_id: ID of the user
            
        Returns:
            True if user can access the file, False otherwise
        """
        # Basic check: file path should contain user ID
        # Format: folder/user_id/timestamp/filename
        path_parts = file_key.split('/')
        if len(path_parts) >= 2:
            try:
                file_user_id = int(path_parts[1])
                return file_user_id == user_id
            except (ValueError, IndexError):
                pass
        
        # For admin users, you might want to allow access to all files
        # This would require additional logic based on user roles
        
        return False


# Create singleton instance
s3_controller = S3Controller()
