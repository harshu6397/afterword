from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime

class CreateShareLinkRequest(BaseModel):
    content_id: int = Field(..., description="ID of the content to share")
    link_type: str = Field("TEMPORARY", description="Type of share link (TEMPORARY, PERMANENT, PASSWORD_PROTECTED)")
    password: Optional[str] = Field(None, description="Password for password protected links")
    expires_in_hours: Optional[int] = Field(24, description="Hours until link expires (for TEMPORARY links)")
    max_views: Optional[int] = Field(None, description="Maximum number of views allowed")
    allow_download: Optional[bool] = Field(False, description="Allow downloading content")

class ShareLinkResponse(BaseModel):
    id: int
    content_id: int
    share_token: str
    link_type: str
    expires_at: Optional[datetime]
    max_views: Optional[int]
    current_views: int
    is_active: bool
    allow_download: bool
    created_at: datetime
    share_url: str  # Full URL for sharing

class ShareLinkListItem(BaseModel):
    id: int
    content_id: int
    content_title: str
    share_token: str
    link_type: str
    expires_at: Optional[datetime]
    max_views: Optional[int]
    current_views: int
    is_active: bool
    created_at: datetime
    last_accessed_at: Optional[datetime]
    share_url: str
    
class SharedContentView(BaseModel):
    id: int
    title: str
    content_type: str
    generated_content: str
    word_count: Optional[int]
    created_at: datetime
    processing_time: Optional[float]
    allow_download: bool
    share_info: dict  # Contains sharing metadata

class ShareLinkUpdateRequest(BaseModel):
    is_active: Optional[bool] = Field(None, description="Activate/deactivate link")
    expires_in_hours: Optional[int] = Field(None, description="Update expiration time")
    max_views: Optional[int] = Field(None, description="Update maximum views")
    allow_download: Optional[bool] = Field(None, description="Update download permission")

class SharePasswordRequest(BaseModel):
    password: str = Field(..., description="Password to access protected content")