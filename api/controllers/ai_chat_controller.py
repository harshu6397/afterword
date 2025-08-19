from sqlalchemy.orm import Session
from fastapi import HTTPException, status
from typing import List, Dict, Any
from api.services.ai_service import ai_service
from api.schemas.ai_schemas import (
    AIChatSessionCreate,
    AIChatMessageCreate,
    AIChatSessionResponse,
    AIChatMessageResponse,
    AIChatConversationResponse
)
from database.ai_models import AIChatSession, AIChatMessage
from api.utils.logger import logger

class AIChatController:
    
    def _serialize_session(self, session: AIChatSession, include_stats: bool = False) -> Dict[str, Any]:
        """Helper method to serialize session data consistently"""
        session_data = {
            "id": session.id,
            "user_id": session.user_id,
            "content_id": session.content_id,
            "session_title": session.session_title,
            "context_data": session.context_data,
            "is_active": session.is_active,
            "created_at": session.created_at,
            "updated_at": session.updated_at
        }
        
        if include_stats:
            # Add message count or other stats if needed
            pass
            
        return session_data
    
    def _serialize_message(self, message: AIChatMessage) -> Dict[str, Any]:
        """Helper method to serialize message data consistently"""
        return {
            "id": message.id,
            "session_id": message.session_id,
            "message_text": message.message_text,
            "is_user_message": message.is_user_message,
            "message_type": message.message_type,
            "message_metadata": message.message_metadata,
            "created_at": message.created_at
        }
    
    def create_session(self, db: Session, user_id: int, session_data: AIChatSessionCreate) -> Dict[str, Any]:
        """Create a new AI chat session"""
        try:
            session = ai_service.create_chat_session(db, user_id, session_data)
            return self._serialize_session(session)
            
        except ValueError as e:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=str(e)
            )
        except Exception as e:
            logger.error(f"Chat session creation error: {e}")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to create chat session"
            )
    
    def get_user_sessions(self, db: Session, user_id: int, limit: int = 20) -> List[Dict[str, Any]]:
        """Get user's chat sessions"""
        try:
            sessions = ai_service.get_user_sessions(db, user_id, limit)
            return [self._serialize_session(session, include_stats=True) for session in sessions]
            
        except Exception as e:
            logger.error(f"Get user sessions error: {e}")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to retrieve chat sessions"
            )
    
    def send_message(self, db: Session, user_id: int, session_id: int, message_data: AIChatMessageCreate) -> Dict[str, Any]:
        """Send a message and get AI response"""
        try:
            user_message, ai_message = ai_service.send_message(db, user_id, session_id, message_data)
            
            return {
                "user_message": self._serialize_message(user_message),
                "ai_message": self._serialize_message(ai_message)
            }
            
        except ValueError as e:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=str(e)
            )
        except Exception as e:
            logger.error(f"Send message error: {e}")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to process message"
            )
    
    def get_session_messages(self, db: Session, user_id: int, session_id: int, limit: int = 50) -> List[Dict[str, Any]]:
        """Get messages from a chat session"""
        try:
            messages = ai_service.get_session_history(db, user_id, session_id, limit)
            return [self._serialize_message(message) for message in messages]
            
        except ValueError as e:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=str(e)
            )
        except Exception as e:
            logger.error(f"Get session messages error: {e}")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to retrieve messages"
            )
    
    def get_session_details(self, db: Session, user_id: int, session_id: int) -> Dict[str, Any]:
        """Get details of a specific chat session"""
        try:
            session = db.query(AIChatSession).filter(
                AIChatSession.id == session_id,
                AIChatSession.user_id == user_id,
                AIChatSession.is_active == True
            ).first()
            
            if not session:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="Chat session not found"
                )
            
            return self._serialize_session(session, include_stats=True)
            
        except HTTPException:
            raise
        except Exception as e:
            logger.error(f"Get session details error: {e}")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to retrieve session details"
            )
    
    def delete_session(self, db: Session, user_id: int, session_id: int) -> Dict[str, Any]:
        """Soft delete a chat session"""
        try:
            session = db.query(AIChatSession).filter(
                AIChatSession.id == session_id,
                AIChatSession.user_id == user_id,
                AIChatSession.is_active == True
            ).first()
            
            if not session:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="Chat session not found"
                )
            
            # Soft delete
            session.is_active = False
            db.commit()
            
            return {"message": "Session deleted successfully"}
            
        except HTTPException:
            raise
        except Exception as e:
            logger.error(f"Delete session error: {e}")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to delete session"
            )

ai_chat_controller = AIChatController()
