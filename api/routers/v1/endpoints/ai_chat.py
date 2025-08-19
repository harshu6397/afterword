from fastapi import APIRouter, Depends, status, Request
from sqlalchemy.orm import Session
from typing import List, Optional
from database.connection import get_db
from api.controllers.ai_chat_controller import ai_chat_controller
from api.schemas.ai_schemas import (
    AIChatSessionCreate,
    AIChatSessionResponse,
    AIChatMessageCreate,
    AIChatMessageResponse,
    AIChatConversationResponse
)
from core.dependencies import get_current_verified_user
from database.models import User
from api.handlers.response_handler import success
from constants import app_constants
from api.services.rate_limit_service import limiter

router = APIRouter(prefix="/ai/chat")

@router.post("/sessions", 
             tags=[app_constants.TAGS.get("ai", "AI Assistant")],
             summary="Create new AI chat session")
@limiter.limit("20/minute")
def create_chat_session(
    request: Request,
    session_data: AIChatSessionCreate,
    current_user: User = Depends(get_current_verified_user),
    db: Session = Depends(get_db)
):
    """
    Create a new AI chat session
    
    - **content_id**: Optional content ID to associate with the session
    - **session_title**: Optional custom title for the session
    - **context_data**: Optional context data for the AI
    
    Requires authentication and email verification
    """
    result = ai_chat_controller.create_session(db, current_user.id, session_data)
    return success(
        message="Chat session created successfully",
        data=result,
        status_code=status.HTTP_201_CREATED
    )

@router.get("/sessions", 
            tags=[app_constants.TAGS.get("ai", "AI Assistant")],
            summary="Get user's chat sessions")
def get_user_sessions(
    limit: int = 20,
    current_user: User = Depends(get_current_verified_user),
    db: Session = Depends(get_db)
):
    """
    Get user's AI chat sessions
    
    - **limit**: Maximum number of sessions to return (default: 20)
    
    Returns list of user's chat sessions ordered by most recent
    """
    result = ai_chat_controller.get_user_sessions(db, current_user.id, limit)
    return success(
        message="Chat sessions retrieved successfully",
        data=result,
        status_code=status.HTTP_200_OK
    )

@router.post("/sessions/{session_id}/messages", 
             tags=[app_constants.TAGS.get("ai", "AI Assistant")],
             summary="Send message to AI")
@limiter.limit("30/minute")
def send_message(
    request: Request,
    session_id: int,
    message_data: AIChatMessageCreate,
    current_user: User = Depends(get_current_verified_user),
    db: Session = Depends(get_db)
):
    """
    Send a message to AI and get response
    
    - **session_id**: ID of the chat session
    - **message_text**: The message to send to AI
    - **message_type**: Type of message (default: "text")
    
    Returns both the user message and AI response
    """
    result = ai_chat_controller.send_message(db, current_user.id, session_id, message_data)
    return success(
        message="Message sent successfully",
        data=result,
        status_code=status.HTTP_200_OK
    )

@router.get("/sessions/{session_id}/messages", 
            tags=[app_constants.TAGS.get("ai", "AI Assistant")],
            summary="Get session messages")
def get_session_messages(
    session_id: int,
    limit: int = 50,
    current_user: User = Depends(get_current_verified_user),
    db: Session = Depends(get_db)
):
    """
    Get messages from a chat session
    
    - **session_id**: ID of the chat session
    - **limit**: Maximum number of messages to return (default: 50)
    
    Returns messages in chronological order
    """
    result = ai_chat_controller.get_session_messages(db, current_user.id, session_id, limit)
    return success(
        message="Messages retrieved successfully",
        data=result,
        status_code=status.HTTP_200_OK
    )

@router.get("/sessions/{session_id}", 
            tags=[app_constants.TAGS.get("ai", "AI Assistant")],
            summary="Get session details")
def get_session_details(
    session_id: int,
    current_user: User = Depends(get_current_verified_user),
    db: Session = Depends(get_db)
):
    """
    Get details of a specific chat session
    
    - **session_id**: ID of the chat session
    
    Returns session information including metadata
    """
    result = ai_chat_controller.get_session_details(db, current_user.id, session_id)
    return success(
        message="Session details retrieved successfully",
        data=result,
        status_code=status.HTTP_200_OK
    )

@router.delete("/sessions/{session_id}", 
               tags=[app_constants.TAGS.get("ai", "AI Assistant")],
               summary="Delete chat session")
def delete_session(
    session_id: int,
    current_user: User = Depends(get_current_verified_user),
    db: Session = Depends(get_db)
):
    """
    Delete a chat session (soft delete)
    
    - **session_id**: ID of the chat session to delete
    
    This will mark the session as inactive but preserve the data
    """
    result = ai_chat_controller.delete_session(db, current_user.id, session_id)
    return success(
        message="Session deleted successfully",
        data=result,
        status_code=status.HTTP_200_OK
    )
