from pydantic import BaseModel, Field
from typing import Optional, Dict, Any, List
from datetime import datetime


class FileUploadResponse(BaseModel):
    success: bool
    file_id: int = Field(..., description="Database ID of the uploaded file")
    file_key: str
    public_url: str = Field(..., description="Public URL to access the uploaded file")
    s3_url: str = Field(..., description="S3 URL of the uploaded file")
    bucket: str
    size: int
    content_type: str
    checksum: str = Field(..., description="MD5 checksum of the file")
    upload_duration: float = Field(..., description="Upload duration in seconds")
    metadata: Dict[str, str]
    created_at: str = Field(..., description="Upload timestamp in ISO format")
    
    class Config:
        json_encoders = {
            datetime: lambda v: v.isoformat()
        }


class PresignedUrlRequest(BaseModel):
    file_key: str = Field(..., description="S3 key of the file")
    expiration: Optional[int] = Field(3600, description="URL expiration time in seconds", ge=1, le=604800)  # Max 7 days
    method: str = Field("GET", description="HTTP method for the presigned URL")


class PresignedUrlResponse(BaseModel):
    presigned_url: str
    expiration: int
    method: str


class FileInfoResponse(BaseModel):
    file_key: str
    size: Optional[int]
    content_type: Optional[str]
    last_modified: Optional[datetime]
    metadata: Dict[str, str]
    etag: Optional[str]
    
    class Config:
        json_encoders = {
            datetime: lambda v: v.isoformat()
        }


class FileListResponse(BaseModel):
    files: List[FileInfoResponse]
    total_count: int


class FileDeleteResponse(BaseModel):
    success: bool
    file_key: str
    message: str


class FileUploadMetadata(BaseModel):
    description: Optional[str] = Field(None, description="File description")
    category: Optional[str] = Field(None, description="File category")
    tags: Optional[List[str]] = Field(None, description="File tags")
    is_public: Optional[bool] = Field(False, description="Whether file is publicly accessible")
    
    def to_dict(self) -> Dict[str, str]:
        """Convert to dict for S3 metadata (all values must be strings)"""
        metadata = {}
        if self.description:
            metadata['description'] = self.description
        if self.category:
            metadata['category'] = self.category
        if self.tags:
            metadata['tags'] = ','.join(self.tags)
        if self.is_public is not None:
            metadata['is_public'] = str(self.is_public).lower()
        return metadata


class BulkDeleteRequest(BaseModel):
    file_keys: List[str] = Field(..., description="List of S3 keys to delete")


class BulkDeleteResponse(BaseModel):
    successful_deletes: List[str]
    failed_deletes: List[Dict[str, str]]  # [{"file_key": "key", "error": "reason"}]
    total_requested: int
    total_successful: int
    total_failed: int
