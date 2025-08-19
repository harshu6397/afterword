import openai
import time
import json
from typing import Dict, Any, List, Optional
from sqlalchemy.orm import Session
from sqlalchemy import text
from database.ai_models import AIChatSession, AIChatMessage, AIInsightsHistory
from database.models import User, Content
from api.schemas.ai_schemas import AIChatMessageCreate, AIChatSessionCreate
from core.config import config
from api.utils.logger import logger
from api.utils.logger import logger

class AIService:
    def __init__(self):
        # Initialize OpenAI client
        openai.api_key = config.OPENAI_API_KEY if hasattr(config, 'OPENAI_API_KEY') else None
    
    def create_chat_session(
        self, 
        db: Session, 
        user_id: int, 
        session_data: AIChatSessionCreate
    ) -> AIChatSession:
        """Create a new AI chat session"""
        
        # Validate content exists if content_id is provided
        if session_data.content_id:
            content = db.query(Content).filter(
                Content.id == session_data.content_id,
                Content.user_id == user_id,
                Content.is_deleted == False
            ).first()
            if not content:
                raise ValueError("Content not found or access denied")
        
        # Create session
        db_session = AIChatSession(
            user_id=user_id,
            content_id=session_data.content_id,
            session_title=session_data.session_title or "New Chat Session",
            context_data=session_data.context_data
        )
        
        db.add(db_session)
        db.commit()
        db.refresh(db_session)
        
        return db_session
    
    def send_message(
        self,
        db: Session,
        user_id: int,
        session_id: int,
        message_data: AIChatMessageCreate
    ) -> tuple[AIChatMessage, AIChatMessage]:
        """Send a message and get AI response"""
        
        # Get session
        session = db.query(AIChatSession).filter(
            AIChatSession.id == session_id,
            AIChatSession.user_id == user_id,
            AIChatSession.is_active == True
        ).first()
        
        if not session:
            raise ValueError("Chat session not found or access denied")
        
        # Save user message
        user_message = AIChatMessage(
            session_id=session_id,
            message_text=message_data.message_text,
            is_user_message=True,
            message_type=message_data.message_type
        )
        
        db.add(user_message)
        db.commit()
        db.refresh(user_message)
        
        # Generate AI response
        start_time = time.time()
        ai_response_text = self._generate_ai_response(
            message=message_data.message_text,
            session=session,
            db=db
        )
        processing_time = time.time() - start_time
        
        # Save AI response
        ai_message = AIChatMessage(
            session_id=session_id,
            message_text=ai_response_text,
            is_user_message=False,
            message_type="text",
            message_metadata={"processing_time": processing_time}
        )
        
        db.add(ai_message)
        db.commit()
        db.refresh(ai_message)
        
        # Update session timestamp
        session.updated_at = db.execute(text("SELECT NOW()")).scalar()
        db.commit()
        
        return user_message, ai_message
    
    def _generate_ai_response(
        self,
        message: str,
        session: AIChatSession,
        db: Session
    ) -> str:
        """Generate AI response using OpenAI or fallback to mock"""
        
        try:
            # Get context
            context = self._build_context(session, db)
            
            # Get conversation history
            recent_messages = db.query(AIChatMessage).filter(
                AIChatMessage.session_id == session.id
            ).order_by(AIChatMessage.created_at.desc()).limit(10).all()
            
            # Build conversation for AI
            conversation = self._build_conversation(recent_messages, context)
            
            # Try OpenAI first
            if openai.api_key:
                try:
                    response = openai.chat.completions.create(
                        model="gpt-3.5-turbo",
                        messages=conversation + [{"role": "user", "content": message}],
                        max_tokens=1000,
                        temperature=0.7
                    )
                    return response.choices[0].message.content
                except Exception as e:
                    logger.error(f"OpenAI API error: {e}")
                    # Fall back to mock response
                    pass
            
            # Mock AI response for development/fallback
            return self._generate_mock_response(message, context)
            
        except Exception as e:
            logger.error(f"AI response generation error: {e}")
            return "I apologize, but I'm having trouble generating a response right now. Please try again."
    
    def _build_context(self, session: AIChatSession, db: Session) -> Dict[str, Any]:
        """Build context for AI response"""
        context = {
            "session_context": session.context_data or {},
            "content_info": None
        }
        
        # Add content context if available
        if session.content_id:
            content = db.query(Content).filter(Content.id == session.content_id).first()
            if content:
                context["content_info"] = {
                    "title": content.title,
                    "content_type": content.content_type.value,
                    "youtube_url": content.youtube_url,
                    "content_text": content.generated_content[:2000] if content.generated_content else None  # Limit context size
                }
        
        return context
    
    def _build_conversation(self, recent_messages: List[AIChatMessage], context: Dict[str, Any]) -> List[Dict[str, str]]:
        """Build conversation history for AI"""
        
        # System prompt
        system_prompt = self._get_system_prompt(context)
        conversation = [{"role": "system", "content": system_prompt}]
        
        # Add recent messages (reverse to get chronological order)
        for msg in reversed(recent_messages):
            role = "user" if msg.is_user_message else "assistant"
            conversation.append({
                "role": role,
                "content": msg.message_text
            })
        
        return conversation
    
    def _get_system_prompt(self, context: Dict[str, Any]) -> str:
        """Generate system prompt based on context"""
        
        base_prompt = """You are an AI assistant specialized in helping users with content analysis, learning, and productivity. You provide helpful, accurate, and engaging responses."""
        
        # Add content-specific context
        if context.get("content_info"):
            content_info = context["content_info"]
            base_prompt += f"""
            
Current Content Context:
- Title: {content_info.get('title', 'Unknown')}
- Type: {content_info.get('content_type', 'Unknown')}
- Source: YouTube video
            """
            
            if content_info.get("content_text"):
                base_prompt += f"""
- Content Preview: {content_info['content_text'][:500]}...
                """
        
        base_prompt += """

Guidelines:
- Provide helpful and accurate information
- If discussing the content, reference specific points when relevant
- Ask clarifying questions when needed
- Keep responses concise but comprehensive
- Be encouraging and supportive of learning goals
        """
        
        return base_prompt
    
    def _generate_mock_response(self, message: str, context: Dict[str, Any]) -> str:
        """Generate mock AI response for development"""
        
        message_lower = message.lower()
        
        # Content-related responses
        if any(word in message_lower for word in ["explain", "what", "how", "why"]):
            if context.get("content_info"):
                return f"Based on the content '{context['content_info'].get('title', 'your content')}', I can help explain that concept. This appears to be {context['content_info'].get('content_type', 'content')} material. What specific aspect would you like me to elaborate on?"
            else:
                return "I'd be happy to explain that! Could you provide more details about what you'd like me to clarify?"
        
        elif any(word in message_lower for word in ["summary", "summarize", "key points"]):
            return "Here are the key points I've identified:\n\n1. Main concept and core principles\n2. Practical applications and examples\n3. Important takeaways for implementation\n\nWould you like me to elaborate on any of these points?"
        
        elif any(word in message_lower for word in ["quiz", "test", "questions"]):
            return "I can help create quiz questions based on this content! Would you like:\n\n• Multiple choice questions\n• True/false questions\n• Short answer questions\n• Scenario-based questions\n\nWhat type would be most helpful for your learning?"
        
        elif any(word in message_lower for word in ["improve", "better", "suggestions"]):
            return "Here are some suggestions to enhance your understanding:\n\n• Practice implementing the concepts discussed\n• Look for real-world examples of these principles\n• Connect this material to what you already know\n• Consider creating a mind map of the key relationships\n\nWhat area would you like to focus on improving?"
        
        else:
            return "That's a great question! I'm here to help you understand and work with your content. Feel free to ask me about key concepts, request summaries, or get help with any specific aspects you'd like to explore further."
    
    def get_session_history(
        self,
        db: Session,
        user_id: int,
        session_id: int,
        limit: int = 50
    ) -> List[AIChatMessage]:
        """Get chat session message history"""
        
        # Verify session belongs to user
        session = db.query(AIChatSession).filter(
            AIChatSession.id == session_id,
            AIChatSession.user_id == user_id
        ).first()
        
        if not session:
            raise ValueError("Chat session not found or access denied")
        
        # Get messages
        messages = db.query(AIChatMessage).filter(
            AIChatMessage.session_id == session_id
        ).order_by(AIChatMessage.created_at.asc()).limit(limit).all()
        
        return messages
    
    def get_user_sessions(
        self,
        db: Session,
        user_id: int,
        limit: int = 20
    ) -> List[AIChatSession]:
        """Get user's chat sessions"""
        
        sessions = db.query(AIChatSession).filter(
            AIChatSession.user_id == user_id,
            AIChatSession.is_active == True
        ).order_by(AIChatSession.updated_at.desc()).limit(limit).all()
        
        return sessions

ai_service = AIService()
