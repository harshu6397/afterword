from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime
from .content_schemas import ContentListItem

class FolderListItem(BaseModel):
    id: int
    folder_name: str
    content_type: str
    video_title: Optional[str]
    total_versions: int
    last_generated_at: Optional[datetime]
    created_at: datetime
    
    class Config:
        from_attributes = True

class FolderDetail(BaseModel):
    folder: FolderListItem
    contents: List[ContentListItem]
    total_versions: int
    
    class Config:
        from_attributes = True

class GenerateVersionRequest(BaseModel):
    url: Optional[str] = None  # If provided, use this URL; if not, use folder's URL
    title: Optional[str] = None
    custom_prompt: Optional[str] = None
    content_type: Optional[str] = None
    language: Optional[str] = None
    tone: Optional[str] = None
    length: Optional[str] = None
    audience: Optional[str] = None
    format: Optional[str] = None
    
    class Config:
        from_attributes = True