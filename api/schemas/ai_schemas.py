from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from datetime import datetime

# AI Chat Schemas
class AIChatMessageCreate(BaseModel):
    message_text: str = Field(..., min_length=1, max_length=2000, description="The message text")
    message_type: Optional[str] = Field("text", description="Type of message: text, system, error")

class AIChatMessageResponse(BaseModel):
    id: int
    message_text: str
    is_user_message: bool
    message_type: str
    created_at: datetime
    message_metadata: Optional[Dict[str, Any]] = None

    class Config:
        from_attributes = True

class AIChatSessionCreate(BaseModel):
    content_id: Optional[int] = None
    session_title: Optional[str] = Field(None, max_length=200)
    context_data: Optional[Dict[str, Any]] = None

class AIChatSessionResponse(BaseModel):
    id: int
    content_id: Optional[int]
    session_title: Optional[str]
    context_data: Optional[Dict[str, Any]]
    created_at: datetime
    updated_at: datetime
    is_active: bool
    message_count: Optional[int] = None
    last_message: Optional[AIChatMessageResponse] = None

    class Config:
        from_attributes = True

class AIChatSessionWithMessages(AIChatSessionResponse):
    messages: List[AIChatMessageResponse] = []

class AIChatConversationResponse(BaseModel):
    user_message: AIChatMessageResponse
    ai_message: AIChatMessageResponse

    class Config:
        from_attributes = True

# AI Insights Schemas
class AIInsightCreate(BaseModel):
    content_id: int
    insight_type: str = Field(..., description="Type of insight: key_points, action_items, etc.")

class AIInsightResponse(BaseModel):
    id: int
    content_id: int
    insights_data: Dict[str, Any]
    insight_type: str
    generated_at: datetime

    class Config:
        from_attributes = True

# AI Quiz Schemas
class AIQuizCreate(BaseModel):
    content_id: int
    quiz_settings: Optional[Dict[str, Any]] = None

class AIQuizResponse(BaseModel):
    id: int
    content_id: int
    quiz_data: Dict[str, Any]
    quiz_settings: Optional[Dict[str, Any]]
    score: Optional[int]
    completed_at: Optional[datetime]
    created_at: datetime

    class Config:
        from_attributes = True

# AI Search Schemas
class AISearchCreate(BaseModel):
    search_query: str = Field(..., min_length=1, max_length=500)
    search_context: Optional[Dict[str, Any]] = None

class AISearchResponse(BaseModel):
    id: int
    search_query: str
    search_context: Optional[Dict[str, Any]]
    search_results: Optional[Dict[str, Any]]
    created_at: datetime

    class Config:
        from_attributes = True

# General AI Request/Response
class AIProcessingRequest(BaseModel):
    content_text: Optional[str] = None
    content_id: Optional[int] = None
    additional_context: Optional[Dict[str, Any]] = None

class AIProcessingResponse(BaseModel):
    success: bool
    data: Optional[Dict[str, Any]] = None
    processing_time: Optional[float] = None
    error_message: Optional[str] = None
