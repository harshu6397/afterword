from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime

class ContentGenerationRequest(BaseModel):
    url: str = Field(..., description="YouTube video URL")
    content_type: str = Field("Blog", title="Content Type", description="Type of content to generate (Blog, Notes, Article, Translation)")
    title: Optional[str] = Field(None, description="Optional title for the content")
    folder_id: Optional[int] = Field(None, description="Optional folder ID to generate content in existing folder")
    custom_prompt: Optional[str] = Field(None, description="Optional custom prompt for content generation")
    language: Optional[str] = Field(None, description="Target language for content generation")
    tone: Optional[str] = Field(None, description="Tone of the content (professional, casual, academic, etc.)")
    length: Optional[str] = Field(None, description="Desired content length (short, medium, long, detailed)")
    audience: Optional[str] = Field(None, description="Target audience level (beginner, intermediate, advanced, general)")
    format: Optional[str] = Field(None, description="Content format (standard, qa, tutorial, list, comparison)")

class EditContentRequest(BaseModel):
    content_id: int = Field(..., title="Content ID", description="ID of the content to edit")
    changes: str = Field(..., title="Changes", description="Changes to make to the content")

class ContentUpdateRequest(BaseModel):
    generated_content: str = Field(..., title="Generated Content", description="Updated content text")

class ContentResponse(BaseModel):
    id: int
    title: str
    response: str
    processing_time: Optional[float]
    word_count: Optional[int]
    status: str
    share_token: Optional[str]

class ContentListItem(BaseModel):
    id: int
    title: str
    content_type: str
    status: str
    is_public: bool
    word_count: Optional[int]
    created_at: datetime
    processing_time: Optional[float]

class ContentDetail(BaseModel):
    id: int
    title: str
    youtube_url: str
    content_type: str
    status: str
    transcript: Optional[str]
    generated_content: Optional[str]
    is_public: bool
    share_token: Optional[str]
    processing_time: Optional[float]
    word_count: Optional[int]
    created_at: datetime
    updated_at: Optional[datetime]

