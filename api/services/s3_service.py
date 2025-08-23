import boto3
import uuid
import os
from typing import Optional, Dict, Any, BinaryIO, List
from botocore.exceptions import ClientError, NoCredentialsError
from fastapi import HTTPException, UploadFile
from sqlalchemy.orm import Session
from core.config import config
from database.connection import SessionLocal
from database.models import FileUpload
from api.schemas.file_upload_schemas import FileUploadCreate
from api.schemas.s3_schemas import FileUploadMetadata
from api.utils.logger import logger
import mimetypes
import hashlib
import time
from datetime import datetime, timedelta, timezone


class S3Service:
    def __init__(self):
        """Initialize S3 service with configuration"""
        self.aws_access_key_id = config.AWS_ACCESS_KEY_ID
        self.aws_secret_access_key = config.AWS_SECRET_ACCESS_KEY
        self.region = config.AWS_REGION
        self.bucket_name = config.S3_BUCKET_NAME
        self.endpoint_url = config.S3_ENDPOINT_URL
        
        # Initialize S3 client
        self.s3_client = self._initialize_s3_client()
        
        # Configuration
        self.max_file_size = config.S3_CONFIG["MAX_FILE_SIZE"]
        self.allowed_extensions = config.S3_CONFIG["ALLOWED_EXTENSIONS"]
        self.signed_url_expiry = config.S3_CONFIG["SIGNED_URL_EXPIRY"]
    
    def _initialize_s3_client(self):
        """Initialize and return S3 client"""
        try:
            if not self.aws_access_key_id or not self.aws_secret_access_key:
                logger.warning("AWS credentials not provided, S3 service will be disabled")
                return None
            
            client_config = {
                'aws_access_key_id': self.aws_access_key_id,
                'aws_secret_access_key': self.aws_secret_access_key,
                'region_name': self.region
            }
            
            if self.endpoint_url:
                client_config['endpoint_url'] = self.endpoint_url
            
            s3_client = boto3.client('s3', **client_config)
            logger.info("S3 client initialized successfully")
            return s3_client
            
        except Exception as e:
            logger.error(f"Failed to initialize S3 client: {str(e)}")
            return None
    
    def _validate_file(self, file: UploadFile) -> None:
        """Validate uploaded file"""
        if not self.s3_client:
            raise HTTPException(status_code=503, detail="S3 service is not available")
        
        if not self.bucket_name:
            raise HTTPException(status_code=503, detail="S3 bucket not configured")
        
        # Check file size
        if file.size and file.size > self.max_file_size:
            raise HTTPException(
                status_code=413, 
                detail=f"File size exceeds maximum allowed size of {self.max_file_size} bytes"
            )
        
        # Check file extension
        if file.filename:
            file_extension = file.filename.split('.')[-1].lower()
            if file_extension not in self.allowed_extensions:
                raise HTTPException(
                    status_code=400, 
                    detail=f"File type not allowed. Allowed types: {', '.join(self.allowed_extensions)}"
                )
    
    async def delete_user_avatars(self, user_id: int) -> bool:
        """
        Delete all existing avatars for a user
        
        Args:
            user_id: ID of the user
            
        Returns:
            bool: True if deletion was successful
        """
        try:
            db = SessionLocal()
            try:
                # Find all avatar uploads for this user
                avatar_uploads = db.query(FileUpload).filter(
                    FileUpload.user_id == user_id,
                    FileUpload.category == "avatar",
                    FileUpload.is_deleted == False
                ).all()
                
                deleted_keys = []
                for upload in avatar_uploads:
                    try:
                        # Delete from S3
                        self.s3_client.delete_object(
                            Bucket=self.bucket_name,
                            Key=upload.file_key
                        )
                        
                        # Mark as deleted in database
                        upload.is_deleted = True
                        upload.deleted_at = datetime.now(timezone.utc)
                        deleted_keys.append(upload.file_key)
                        
                    except ClientError as e:
                        logger.warning(f"Failed to delete avatar from S3: {upload.file_key}, Error: {str(e)}")
                        continue
                
                db.commit()
                logger.info(f"Deleted {len(deleted_keys)} old avatars for user {user_id}")
                return True
                
            finally:
                db.close()
                
        except Exception as e:
            logger.error(f"Error deleting user avatars: {str(e)}")
            return False

    def _generate_file_key(self, user_id: int, original_filename: str, folder: str = "uploads") -> str:
        """Generate unique S3 key for file"""
        file_extension = original_filename.split('.')[-1].lower() if '.' in original_filename else ''
        unique_id = str(uuid.uuid4())
        timestamp = datetime.now().strftime("%Y%m%d")
        
        return f"{folder}/{user_id}/{timestamp}/{unique_id}.{file_extension}"
    
    def _generate_public_url(self, file_key: str) -> str:
        """Generate Supabase-style public URL for the file"""
        # Extract project reference from endpoint URL
        if self.endpoint_url and "supabase" in self.endpoint_url:
            # Extract project ref from URL like: https://zxigakeqobjwseudwjrf.supabase.co
            project_ref = self.endpoint_url.split("//")[1].split(".")[0]
            return f"https://{project_ref}.supabase.co/storage/v1/object/public/{self.bucket_name}/{file_key}"
        else:
            # Fallback to standard S3 URL
            return f"https://{self.bucket_name}.s3.{self.region}.amazonaws.com/{file_key}"
    
    async def upload_file(
        self, 
        file: UploadFile, 
        user_id: int, 
        folder: str = "uploads",
        metadata: Optional[FileUploadMetadata] = None
    ) -> Dict[str, Any]:
        """
        Upload file to S3 bucket and save record to database
        
        Args:
            file: FastAPI UploadFile object
            user_id: ID of the user uploading the file
            folder: S3 folder to upload to
            metadata: Additional metadata to store with the file
            
        Returns:
            Dict containing upload details including database record
        """
        start_time = time.time()
        db = SessionLocal()
        
        try:
            # Validate file
            self._validate_file(file)
            
            # Generate unique file key
            file_key = self._generate_file_key(user_id, file.filename, folder)
            
            # Read file content
            file_content = await file.read()
            file_size = len(file_content)
            
            # Calculate file checksum
            checksum = hashlib.md5(file_content).hexdigest()
            
            # Determine content type
            content_type = file.content_type
            if not content_type:
                content_type, _ = mimetypes.guess_type(file.filename)
                content_type = content_type or 'application/octet-stream'
            
            # Get file extension
            file_extension = None
            if '.' in file.filename:
                file_extension = file.filename.rsplit('.', 1)[1].lower()
            
            # Prepare S3 metadata
            upload_metadata = {
                'user_id': str(user_id),
                'original_filename': file.filename,
                'upload_timestamp': datetime.now().isoformat(),
                'content_type': content_type,
                'checksum': checksum
            }
            
            # Add metadata if provided
            if metadata:
                if metadata.description:
                    upload_metadata['description'] = metadata.description
                if metadata.category:
                    upload_metadata['category'] = metadata.category
                if metadata.tags:
                    upload_metadata['tags'] = ','.join(metadata.tags)
                upload_metadata['is_public'] = str(metadata.is_public)
            
            # Upload to S3
            self.s3_client.put_object(
                Bucket=self.bucket_name,
                Key=file_key,
                Body=file_content,
                ContentType=content_type,
                Metadata=upload_metadata
            )
            
            # Generate URLs
            s3_url = f"s3://{self.bucket_name}/{file_key}"
            public_url = self._generate_public_url(file_key)
            
            # Calculate upload duration
            upload_duration = time.time() - start_time
            
            # Create database record
            file_upload_data = FileUploadCreate(
                original_filename=file.filename,
                file_key=file_key,
                file_size=file_size,
                file_type=content_type,
                file_extension=file_extension,
                bucket_name=self.bucket_name,
                folder_path=folder,
                s3_url=s3_url,
                public_url=public_url,
                description=metadata.description if metadata else None,
                category=metadata.category if metadata else None,
                tags=metadata.tags if metadata else [],
                is_public=metadata.is_public if metadata else False,
                upload_status="completed",
                upload_duration=upload_duration,
                checksum=checksum
            )
            
            # Save to database
            db_file_upload = FileUpload(
                user_id=user_id,
                **file_upload_data.dict()
            )
            db.add(db_file_upload)
            db.commit()
            db.refresh(db_file_upload)
            
            logger.info(f"File uploaded successfully: {file_key}, DB ID: {db_file_upload.id}")
            
            return {
                "success": True,
                "file_id": db_file_upload.id,
                "file_key": file_key,
                "public_url": public_url,
                "s3_url": s3_url,
                "bucket": self.bucket_name,
                "size": file_size,
                "content_type": content_type,
                "checksum": checksum,
                "upload_duration": upload_duration,
                "metadata": upload_metadata,
                "created_at": db_file_upload.created_at.isoformat()
            }
            
        except HTTPException:
            # Update database record to failed status if it was created
            try:
                if 'db_file_upload' in locals():
                    db_file_upload.upload_status = "failed"
                    db.commit()
            except Exception:
                pass
            raise
        except ClientError as e:
            logger.error(f"AWS S3 error during upload: {str(e)}")
            raise HTTPException(status_code=500, detail="Failed to upload file to S3")
        except Exception as e:
            logger.error(f"Unexpected error during file upload: {str(e)}")
            raise HTTPException(status_code=500, detail="File upload failed")
        finally:
            db.close()
    
    def generate_presigned_url(
        self, 
        file_key: str, 
        expiration: Optional[int] = None,
        method: str = "GET"
    ) -> str:
        """
        Generate presigned URL for file access
        
        Args:
            file_key: S3 key of the file
            expiration: URL expiration time in seconds
            method: HTTP method (GET, PUT, etc.)
            
        Returns:
            Presigned URL string
        """
        try:
            if not self.s3_client:
                raise HTTPException(status_code=503, detail="S3 service is not available")
            
            expiration = expiration or self.signed_url_expiry
            
            if method.upper() == "GET":
                url = self.s3_client.generate_presigned_url(
                    'get_object',
                    Params={'Bucket': self.bucket_name, 'Key': file_key},
                    ExpiresIn=expiration
                )
            elif method.upper() == "PUT":
                url = self.s3_client.generate_presigned_url(
                    'put_object',
                    Params={'Bucket': self.bucket_name, 'Key': file_key},
                    ExpiresIn=expiration
                )
            else:
                raise HTTPException(status_code=400, detail="Unsupported method for presigned URL")
            
            return url
            
        except ClientError as e:
            logger.error(f"AWS S3 error generating presigned URL: {str(e)}")
            raise HTTPException(status_code=500, detail="Failed to generate presigned URL")
        except HTTPException:
            raise
        except Exception as e:
            logger.error(f"Unexpected error generating presigned URL: {str(e)}")
            raise HTTPException(status_code=500, detail="Failed to generate presigned URL")
    
    def delete_file(self, file_key: str) -> bool:
        """
        Delete file from S3 bucket
        
        Args:
            file_key: S3 key of the file to delete
            
        Returns:
            True if successful, False otherwise
        """
        try:
            if not self.s3_client:
                logger.warning("S3 service is not available")
                return False
            
            self.s3_client.delete_object(Bucket=self.bucket_name, Key=file_key)
            logger.info(f"File deleted successfully: {file_key}")
            return True
            
        except ClientError as e:
            logger.error(f"AWS S3 error deleting file: {str(e)}")
            return False
        except Exception as e:
            logger.error(f"Unexpected error deleting file: {str(e)}")
            return False
    
    def get_file_info(self, file_key: str) -> Optional[Dict[str, Any]]:
        """
        Get file information from S3
        
        Args:
            file_key: S3 key of the file
            
        Returns:
            File information dict or None if not found
        """
        try:
            if not self.s3_client:
                return None
            
            response = self.s3_client.head_object(Bucket=self.bucket_name, Key=file_key)
            
            return {
                "file_key": file_key,
                "size": response.get('ContentLength'),
                "content_type": response.get('ContentType'),
                "last_modified": response.get('LastModified'),
                "metadata": response.get('Metadata', {}),
                "etag": response.get('ETag', '').strip('"')
            }
            
        except ClientError as e:
            if e.response['Error']['Code'] == '404':
                return None
            logger.error(f"AWS S3 error getting file info: {str(e)}")
            return None
        except Exception as e:
            logger.error(f"Unexpected error getting file info: {str(e)}")
            return None
    
    def list_user_files(
        self, 
        user_id: int, 
        folder: str = "uploads", 
        limit: int = 100
    ) -> List[Dict[str, Any]]:
        """
        List files uploaded by a specific user
        
        Args:
            user_id: ID of the user
            folder: S3 folder to search in
            limit: Maximum number of files to return
            
        Returns:
            List of file information dicts
        """
        try:
            if not self.s3_client:
                return []
            
            prefix = f"{folder}/{user_id}/"
            
            response = self.s3_client.list_objects_v2(
                Bucket=self.bucket_name,
                Prefix=prefix,
                MaxKeys=limit
            )
            
            files = []
            for obj in response.get('Contents', []):
                file_info = {
                    "file_key": obj['Key'],
                    "size": obj['Size'],
                    "last_modified": obj['LastModified'],
                    "etag": obj['ETag'].strip('"')
                }
                
                # Get additional metadata
                metadata = self.get_file_info(obj['Key'])
                if metadata:
                    file_info.update(metadata)
                
                files.append(file_info)
            
            return files
            
        except ClientError as e:
            logger.error(f"AWS S3 error listing files: {str(e)}")
            return []
        except Exception as e:
            logger.error(f"Unexpected error listing files: {str(e)}")
            return []


# Create singleton instance
s3_service = S3Service()
