from sqlalchemy import Column, Integer, String, Text, DateTime, Boolean, JSON, ForeignKey
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from database.models import Base

class AIChatSession(Base):
    __tablename__ = "ai_chat_sessions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    content_id = Column(Integer, ForeignKey("contents.id", ondelete="CASCADE"), nullable=True)
    session_title = Column(String(200), nullable=True)
    context_data = Column(JSON, nullable=True)  # Store content context, page type, etc.
    created_at = Column(DateTime(timezone=True), default=func.now())
    updated_at = Column(DateTime(timezone=True), default=func.now(), onupdate=func.now())
    is_active = Column(Boolean, default=True)
    
    # Relationships
    user = relationship("User", back_populates="ai_chat_sessions")
    content = relationship("Content", back_populates="ai_chat_sessions")
    messages = relationship("AIChatMessage", back_populates="session", cascade="all, delete-orphan")

class AIChatMessage(Base):
    __tablename__ = "ai_chat_messages"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("ai_chat_sessions.id", ondelete="CASCADE"), nullable=False)
    message_text = Column(Text, nullable=False)
    is_user_message = Column(Boolean, default=True, nullable=False)
    message_type = Column(String(50), default="text")  # text, image, file, etc.
    message_metadata = Column(JSON)  # Store additional message metadata
    generated_at = Column(DateTime(timezone=True), default=func.now())
    
    # Relationships
    session = relationship("AIChatSession", back_populates="messages")

class AIInsightsHistory(Base):
    __tablename__ = "ai_insights_history"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    content_id = Column(Integer, ForeignKey("contents.id", ondelete="CASCADE"), nullable=False)
    insights_data = Column(JSON, nullable=False)  # Store generated insights
    insight_type = Column(String(50), nullable=False)  # key_points, action_items, etc.
    timestamp = Column(DateTime(timezone=True), default=func.now())
    
    # Relationships
    user = relationship("User")
    content = relationship("Content")

class AIQuizHistory(Base):
    __tablename__ = "ai_quiz_history"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    content_id = Column(Integer, ForeignKey("contents.id", ondelete="CASCADE"), nullable=False)
    quiz_data = Column(JSON, nullable=False)  # Store quiz questions and answers
    quiz_settings = Column(JSON, nullable=True)  # Store quiz preferences
    user_responses = Column(JSON, nullable=True)  # Store user answers if taken
    score = Column(Integer, nullable=True)  # Score if quiz was completed
    completed_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), default=func.now())
    
    # Relationships
    user = relationship("User")
    content = relationship("Content")

class AISearchHistory(Base):
    __tablename__ = "ai_search_history"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    search_query = Column(String(500), nullable=False)
    search_context = Column(JSON, nullable=True)  # Content context that influenced search
    search_results = Column(JSON, nullable=True)  # Store search results
    created_at = Column(DateTime(timezone=True), default=func.now())
    
    # Relationships
    user = relationship("User")
