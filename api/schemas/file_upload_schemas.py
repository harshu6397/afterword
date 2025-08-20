from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime

class FileUploadCreate(BaseModel):
    original_filename: str
    file_key: str
    file_size: int
    file_type: str
    file_extension: Optional[str] = None
    bucket_name: str
    folder_path: Optional[str] = None
    s3_url: str
    public_url: Optional[str] = None
    description: Optional[str] = None
    category: Optional[str] = None
    tags: Optional[List[str]] = None
    is_public: bool = False
    upload_status: str = "completed"
    upload_duration: Optional[float] = None
    checksum: Optional[str] = None

class FileUploadUpdate(BaseModel):
    description: Optional[str] = None
    category: Optional[str] = None
    tags: Optional[List[str]] = None
    is_public: Optional[bool] = None
    upload_status: Optional[str] = None

class FileUploadResponse(BaseModel):
    id: int
    user_id: int
    original_filename: str
    file_key: str
    file_size: int
    file_type: str
    file_extension: Optional[str]
    bucket_name: str
    folder_path: Optional[str]
    s3_url: str
    public_url: Optional[str]
    description: Optional[str]
    category: Optional[str]
    tags: Optional[List[str]]
    is_public: bool
    upload_status: str
    upload_duration: Optional[float]
    checksum: Optional[str]
    created_at: datetime
    updated_at: datetime
    is_deleted: bool

    class Config:
        from_attributes = True

class FileUploadListResponse(BaseModel):
    total: int
    files: List[FileUploadResponse]
    page: int
    page_size: int
    total_pages: int

class FileAccessLogCreate(BaseModel):
    file_upload_id: int
    user_id: Optional[int] = None
    access_type: str
    ip_address: Optional[str] = None
    user_agent: Optional[str] = None
    referer: Optional[str] = None
    status_code: Optional[int] = None
    bytes_transferred: Optional[int] = None
    response_time: Optional[float] = None

class FileAccessLogResponse(BaseModel):
    id: int
    file_upload_id: int
    user_id: Optional[int]
    access_type: str
    ip_address: Optional[str]
    user_agent: Optional[str]
    referer: Optional[str]
    status_code: Optional[int]
    bytes_transferred: Optional[int]
    response_time: Optional[float]
    accessed_at: datetime

    class Config:
        from_attributes = True
