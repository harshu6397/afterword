from api.handlers.content_handler import ContentHandler
from api.handlers.chatbot_handler import ChatbotHandler
from api.services.content_export_service import content_export_service
from api.controllers.folder_controller import folder_controller
from constants import CONTENT_TYPES_PROMPT
from api.utils.prompt_builder import EnhancedPromptBuilder
from database.models import Content, ContentType, ContentStatus, ContentVersion, UsageLog
from sqlalchemy.orm import Session
from typing import Optional
import time
import secrets

class ContentController:
    @staticmethod
    def _with_title(video_title, video_channel, transcription):
        """Give the model the video's real title and channel so it doesn't guess them."""
        header = []
        if video_title and video_title != "Unknown Video":
            header.append(f"Video title: {video_title}")
        if video_channel:
            header.append(f"Channel: {video_channel}")
        if not header:
            return transcription
        return "\n".join(header) + f"\n\nTranscript:\n{transcription}"

    @staticmethod
    def _default_title(video_title, content_type, url, version_number=None):
        """Name new content after the video, e.g. "Me at the zoo · Notes (v1)"."""
        source = video_title if video_title and video_title != "Unknown Video" else url
        title = f"{source} · {content_type.capitalize()}"
        return f"{title} (v{version_number})" if version_number else title

    def __init__(self):
        self.chatbot_handler = ChatbotHandler()
        self.content_handler = ContentHandler()
    
    def _create_content_version(self, db: Session, content: Content, change_description: str = "Initial version"):
        """Create a new version of the content"""
        content_version = ContentVersion(
            content_id=content.id,
            version_number=content.current_version,
            title=content.title,
            generated_content=content.generated_content,
            content_metadata=content.content_metadata,
            word_count=content.word_count,
            change_description=change_description
        )
        db.add(content_version)
        return content_version
    
    def _log_usage(self, db: Session, user_id: int, action: str, content_type: Optional[ContentType] = None, 
                   processing_time: Optional[float] = None, cost: Optional[float] = None, metadata: Optional[str] = None):
        """Log user action to usage logs"""
        usage_log = UsageLog(
            user_id=user_id,
            action=action,
            content_type=content_type,
            processing_time=processing_time,
            cost=cost,
            log_metadata=metadata
        )
        db.add(usage_log)
        return usage_log

    def generate_content_in_specific_folder(
        self, 
        db: Session, 
        user_id: int, 
        url: str, 
        content_type: str, 
        title: Optional[str] = None, 
        folder_id: Optional[int] = None, 
        custom_prompt: Optional[str] = None,
        language: Optional[str] = None,
        tone: Optional[str] = None,
        length: Optional[str] = None,
        audience: Optional[str] = None,
        format_type: Optional[str] = None
    ):
        """Generate content and force it into a specific folder without versioning logic"""
        print(f"Generating content for {url} in specific folder {folder_id}")
        
        # Get video title for the new URL
        video = self.content_handler.get_video_details(url)
        video_title, video_channel = video["title"], video["channel"]
        
        # Don't use versioning - create as standalone content in the folder
        version_number = 1  # Always start at 1 for new URL content
        
        # Create content record in database
        content_record = Content(
            user_id=user_id,
            folder_id=folder_id,
            title=title or self._default_title(video_title, content_type, url),
            youtube_url=url,  # Use the new URL, not the folder's URL
            content_type=ContentType(content_type.upper()),
            status=ContentStatus.PROCESSING,
            version_number=version_number
        )
        
        db.add(content_record)
        db.commit()
        db.refresh(content_record)
        
        try:
            start_time = time.time()
            
            # Get transcription
            transcription = self.content_handler.transcribe_video(url)
            
            # Update content with transcript
            content_record.transcript = transcription
            db.commit()
            
            # Generate content using AI with enhanced prompt building
            system_prompt = EnhancedPromptBuilder.build_enhanced_prompt(
                base_content_type=content_type,
                custom_prompt=custom_prompt,
                target_content_type=content_type,
                language=language,
                tone=tone,
                length=length,
                audience=audience,
                format_type=format_type
            )
            
            chatbot_response = self.chatbot_handler.handle_message([
                {
                    "role": "system",
                    "content": system_prompt
                },
                {
                    "role": "user",
                    "content": self._with_title(video_title, video_channel, transcription)
                }
            ])
            
            # Calculate processing time and word count
            processing_time = time.time() - start_time
            word_count = len(chatbot_response.split()) if chatbot_response else 0
            
            # Update content record
            content_record.generated_content = chatbot_response
            content_record.processing_time = processing_time
            content_record.word_count = word_count
            content_record.status = ContentStatus.COMPLETED
            
            # Generate share token if content should be shareable
            if not content_record.share_token:
                content_record.share_token = secrets.token_urlsafe(16)
            
            db.commit()
            db.refresh(content_record)
            
            # Create initial version
            self._create_content_version(db, content_record, "Initial content generation")
            
            # Log usage
            self._log_usage(
                db=db,
                user_id=user_id,
                action="generate_content",
                content_type=ContentType(content_type.upper()),
                processing_time=processing_time,
                metadata=f"URL: {url}, Title: {title or 'Auto-generated'}"
            )
            
            # Update folder statistics
            folder_controller.update_folder_stats(db, folder_id)
            
            db.commit()
            
            # Send notification for successful content generation
            try:
                from api.controllers.notification_controller import notification_controller
                notification_controller.notify_content_generated(
                    db, user_id, content_record.id, content_record.title
                )
            except Exception as notification_error:
                # Don't fail the main operation if notification fails
                print(f"Failed to send notification: {notification_error}")
            
            return {
                "id": content_record.id,
                "title": content_record.title,
                "response": chatbot_response,
                "processing_time": processing_time,
                "word_count": word_count,
                "status": content_record.status.value,
                "share_token": content_record.share_token
            }
            
        except Exception as e:
            # Update status to failed
            content_record.status = ContentStatus.FAILED
            db.commit()
            
            # Send notification for failed content generation
            try:
                from api.controllers.notification_controller import notification_controller
                notification_controller.notify_content_failed(
                    db, user_id, content_record.id, content_record.title, str(e)
                )
            except Exception as notification_error:
                # Don't fail the main operation if notification fails
                print(f"Failed to send failure notification: {notification_error}")
            
            print(f"Error generating content: {e}")
            raise e

    def generate_content(
        self, 
        db: Session, 
        user_id: int, 
        url: str, 
        content_type: str, 
        title: Optional[str] = None, 
        folder_id: Optional[int] = None, 
        custom_prompt: Optional[str] = None,
        language: Optional[str] = None,
        tone: Optional[str] = None,
        length: Optional[str] = None,
        audience: Optional[str] = None,
        format_type: Optional[str] = None
    ): 
        print(f"Generating content for {url} with content type {content_type}")
        
        # Get video title for folder creation
        video = self.content_handler.get_video_details(url)
        video_title, video_channel = video["title"], video["channel"]
        
        # Get or create folder if folder_id not provided
        if not folder_id:
            folder = folder_controller.get_or_create_folder(
                db=db,
                user_id=user_id,
                youtube_url=url,
                content_type=content_type.upper(),
                video_title=video_title
            )
            folder_id = folder.id
        
        # Get next version number for this folder
        version_number = folder_controller.get_next_version_number(db, folder_id)
        
        # Create content record in database
        content_record = Content(
            user_id=user_id,
            folder_id=folder_id,
            title=title or self._default_title(video_title, content_type, url, version_number),
            youtube_url=url,
            content_type=ContentType(content_type.upper()),
            status=ContentStatus.PROCESSING,
            version_number=version_number
        )
        
        db.add(content_record)
        db.commit()
        db.refresh(content_record)
        
        try:
            start_time = time.time()
            
            # Get transcription
            transcription = self.content_handler.transcribe_video(url)
            
            # Update content with transcript
            content_record.transcript = transcription
            db.commit()
            
            # Generate content using AI with enhanced prompt building
            system_prompt = EnhancedPromptBuilder.build_enhanced_prompt(
                base_content_type=content_type,
                custom_prompt=custom_prompt,
                target_content_type=content_type,  # Use same type unless folder has different type
                language=language,
                tone=tone,
                length=length,
                audience=audience,
                format_type=format_type
            )
            
            chatbot_response = self.chatbot_handler.handle_message([
                {
                    "role": "system",
                    "content": system_prompt
                },
                {
                    "role": "user",
                    "content": self._with_title(video_title, video_channel, transcription)
                }
            ])
            
            # Calculate processing time and word count
            processing_time = time.time() - start_time
            word_count = len(chatbot_response.split()) if chatbot_response else 0
            
            # Update content record
            content_record.generated_content = chatbot_response
            content_record.processing_time = processing_time
            content_record.word_count = word_count
            content_record.status = ContentStatus.COMPLETED
            
            # Generate share token if content should be shareable
            if not content_record.share_token:
                content_record.share_token = secrets.token_urlsafe(16)
            
            db.commit()
            db.refresh(content_record)
            
            # Create initial version
            self._create_content_version(db, content_record, "Initial content generation")
            
            # Log usage
            self._log_usage(
                db=db,
                user_id=user_id,
                action="generate_content",
                content_type=ContentType(content_type.upper()),
                processing_time=processing_time,
                metadata=f"URL: {url}, Title: {title or 'Auto-generated'}"
            )
            
            # Update folder statistics
            folder_controller.update_folder_stats(db, content_record.folder_id)
            
            db.commit()
            
            # Send notification for successful content generation
            try:
                from api.controllers.notification_controller import notification_controller
                print(f"🔔 [generate_content] Attempting to send notification for content {content_record.id} to user {user_id}")
                notification_controller.notify_content_generated(
                    db, user_id, content_record.id, content_record.title
                )
                print(f"✅ [generate_content] Notification request sent successfully for content {content_record.id}")
            except Exception as notification_error:
                # Don't fail the main operation if notification fails
                print(f"❌ [generate_content] Failed to send notification: {notification_error}")
                import traceback
                traceback.print_exc()
            
            return {
                "id": content_record.id,
                "title": content_record.title,
                "response": chatbot_response,
                "processing_time": processing_time,
                "word_count": word_count,
                "status": content_record.status.value,
                "share_token": content_record.share_token
            }
            
        except Exception as e:
            # Update status to failed
            content_record.status = ContentStatus.FAILED
            db.commit()
            
            # Send notification for failed content generation
            try:
                from api.controllers.notification_controller import notification_controller
                notification_controller.notify_content_failed(
                    db, user_id, content_record.id, content_record.title, str(e)
                )
            except Exception as notification_error:
                # Don't fail the main operation if notification fails
                print(f"Failed to send failure notification: {notification_error}")
            
            print(f"Error generating content: {e}")
            raise e
    
    def edit_content(self, db: Session, user_id: int, content_id: int, changes: str):
        print(f"Editing content {content_id} with changes {changes}")
        
        # Get the content record
        content_record = db.query(Content).filter(
            Content.id == content_id,
            Content.user_id == user_id
        ).first()
        
        if not content_record:
            raise ValueError("Content not found or access denied")
        
        if not content_record.generated_content:
            raise ValueError("No content to edit")
        
        try:
            chatbot_response = self.chatbot_handler.handle_message([
                {
                    "role": "system",
                    "content": "You are an expert editor. Edit the following content based on the user's requested changes. Maintain the original style and structure while implementing the requested modifications."
                },
                {
                    "role": "user",
                    "content": f"Original content:\n\n{content_record.generated_content}\n\nRequested changes:\n{changes}"
                }
            ])
            
            # Update the content
            content_record.generated_content = chatbot_response
            content_record.word_count = len(chatbot_response.split()) if chatbot_response else 0
            content_record.current_version += 1
            
            db.commit()
            db.refresh(content_record)
            
            # Create new version
            self._create_content_version(db, content_record, f"Edited: {changes[:100]}...")
            
            # Log usage
            self._log_usage(
                db=db,
                user_id=user_id,
                action="edit_content",
                content_type=content_record.content_type,
                metadata=f"Content ID: {content_id}, Changes: {changes[:200]}..."
            )
            
            db.commit()
            
            return {
                "id": content_record.id,
                "response": chatbot_response,
                "word_count": content_record.word_count
            }
            
        except Exception as e:
            print(f"Error editing content: {e}")
            raise e
    
    def get_user_contents(self, db: Session, user_id: int, skip: int = 0, limit: int = 20):
        """Get user's content list with pagination"""
        contents = db.query(Content).filter(
            Content.user_id == user_id
        ).order_by(Content.created_at.desc()).offset(skip).limit(limit).all()
        
        return [
            {
                "id": content.id,
                "title": content.title,
                "content_type": content.content_type.value,
                "status": content.status.value,
                "is_public": content.is_public,
                "word_count": content.word_count,
                "created_at": content.created_at,
                "processing_time": content.processing_time
            }
            for content in contents
        ]
    
    def get_content_by_id(self, db: Session, user_id: int, content_id: int):
        """Get specific content by ID"""
        content = db.query(Content).filter(
            Content.id == content_id,
            Content.user_id == user_id
        ).first()
        
        if not content:
            raise ValueError("Content not found or access denied")
        
        return {
            "id": content.id,
            "title": content.title,
            "youtube_url": content.youtube_url,
            "content_type": content.content_type.value,
            "status": content.status.value,
            "transcript": content.transcript,
            "generated_content": content.generated_content,
            "is_public": content.is_public,
            "share_token": content.share_token,
            "processing_time": content.processing_time,
            "word_count": content.word_count,
            "created_at": content.created_at,
            "updated_at": content.updated_at
        }
    
    def delete_content(self, db: Session, user_id: int, content_id: int):
        """Delete content"""
        content = db.query(Content).filter(
            Content.id == content_id,
            Content.user_id == user_id
        ).first()
        
        if not content:
            raise ValueError("Content not found or access denied")
        
        db.delete(content)
        db.commit()
        
        return {"message": "Content deleted successfully"}
    
    def update_content(self, db: Session, user_id: int, content_id: int, generated_content: str):
        """Update content directly"""
        content = db.query(Content).filter(
            Content.id == content_id,
            Content.user_id == user_id
        ).first()
        
        if not content:
            raise ValueError("Content not found or access denied")
        
        # Update the content
        content.generated_content = generated_content
        content.word_count = len(generated_content.split()) if generated_content else 0
        content.current_version += 1
        
        db.commit()
        db.refresh(content)
        
        # Create new version to track the update
        self._create_content_version(db, content, "Direct content update")
        
        # Log usage
        self._log_usage(
            db=db,
            user_id=user_id,
            action="update_content",
            content_type=content.content_type,
            metadata=f"Content ID: {content_id}, Direct update"
        )
        
        db.commit()
        
        return {
            "id": content.id,
            "title": content.title,
            "youtube_url": content.youtube_url,
            "content_type": content.content_type.value,
            "status": content.status.value,
            "transcript": content.transcript,
            "generated_content": content.generated_content,
            "is_public": content.is_public,
            "share_token": content.share_token,
            "processing_time": content.processing_time,
            "word_count": content.word_count,
            "created_at": content.created_at,
            "updated_at": content.updated_at
        }
    
    def get_content_history(self, db: Session, user_id: int, content_id: int):
        """Get version history for specific content"""
        content = db.query(Content).filter(
            Content.id == content_id,
            Content.user_id == user_id
        ).first()
        
        if not content:
            raise ValueError("Content not found or access denied")
        
        versions = db.query(ContentVersion).filter(
            ContentVersion.content_id == content_id
        ).order_by(ContentVersion.version_number.desc()).all()
        
        return {
            "content_id": content_id,
            "title": content.title,
            "current_version": content.current_version,
            "versions": [
                {
                    "version_number": version.version_number,
                    "change_description": version.change_description,
                    "word_count": version.word_count,
                    "created_at": version.created_at
                }
                for version in versions
            ]
        }
    
    def get_content_version(self, db: Session, user_id: int, content_id: int, version_number: int):
        """Get specific version of content"""
        content = db.query(Content).filter(
            Content.id == content_id,
            Content.user_id == user_id
        ).first()
        
        if not content:
            raise ValueError("Content not found or access denied")
        
        version = db.query(ContentVersion).filter(
            ContentVersion.content_id == content_id,
            ContentVersion.version_number == version_number
        ).first()
        
        if not version:
            raise ValueError("Version not found")
        
        return {
            "content_id": content_id,
            "version_number": version.version_number,
            "title": version.title,
            "generated_content": version.generated_content,
            "content_metadata": version.content_metadata,
            "word_count": version.word_count,
            "change_description": version.change_description,
            "created_at": version.created_at
        }
    
    def restore_content_version(self, db: Session, user_id: int, content_id: int, version_number: int):
        """Restore content to a specific version"""
        content = db.query(Content).filter(
            Content.id == content_id,
            Content.user_id == user_id
        ).first()
        
        if not content:
            raise ValueError("Content not found or access denied")
        
        version = db.query(ContentVersion).filter(
            ContentVersion.content_id == content_id,
            ContentVersion.version_number == version_number
        ).first()
        
        if not version:
            raise ValueError("Version not found")
        
        # Update content with version data
        content.title = version.title
        content.generated_content = version.generated_content
        content.content_metadata = version.content_metadata
        content.word_count = version.word_count
        content.current_version += 1
        
        db.commit()
        db.refresh(content)
        
        # Create new version to track the restore
        self._create_content_version(
            db, content, 
            f"Restored to version {version_number}: {version.change_description}"
        )
        db.commit()
        
        return {
            "id": content.id,
            "message": f"Content restored to version {version_number}",
            "current_version": content.current_version
        }
    
    def export_content_to_pdf(self, db: Session, user_id: int, content_id: int):
        """Export content to PDF format"""
        content = db.query(Content).filter(
            Content.id == content_id,
            Content.user_id == user_id
        ).first()
        
        if not content:
            raise ValueError("Content not found or access denied")
        
        if not content.generated_content:
            raise ValueError("No content to export")
        
        file_path = content_export_service.export_to_pdf(content)
        
        if not file_path:
            raise Exception("Failed to export content to PDF")
        
        export_info = content_export_service.get_export_info(file_path)
        
        # Log export usage
        self._log_usage(
            db=db,
            user_id=user_id,
            action="export_pdf",
            content_type=content.content_type,
            metadata=f"Content ID: {content_id}, Export type: PDF"
        )
        db.commit()
        
        return {
            "content_id": content_id,
            "export_type": "pdf",
            "file_info": export_info,
            "message": "Content exported to PDF successfully"
        }
    
    def export_content_to_docx(self, db: Session, user_id: int, content_id: int):
        """Export content to DOCX format"""
        content = db.query(Content).filter(
            Content.id == content_id,
            Content.user_id == user_id
        ).first()
        
        if not content:
            raise ValueError("Content not found or access denied")
        
        if not content.generated_content:
            raise ValueError("No content to export")
        
        file_path = content_export_service.export_to_docx(content)
        
        if not file_path:
            raise Exception("Failed to export content to DOCX")
        
        export_info = content_export_service.get_export_info(file_path)
        
        # Log export usage
        self._log_usage(
            db=db,
            user_id=user_id,
            action="export_docx",
            content_type=content.content_type,
            metadata=f"Content ID: {content_id}, Export type: DOCX"
        )
        db.commit()
        
        return {
            "content_id": content_id,
            "export_type": "docx",
            "file_info": export_info,
            "message": "Content exported to DOCX successfully"
        }
    
    def get_user_usage_stats(self, db: Session, user_id: int, days: int = 30):
        """Get user's usage statistics for the past N days"""
        from datetime import datetime, timedelta
        
        start_date = datetime.now() - timedelta(days=days)
        
        # Get usage logs for the time period
        usage_logs = db.query(UsageLog).filter(
            UsageLog.user_id == user_id,
            UsageLog.created_at >= start_date
        ).all()
        
        # Aggregate statistics
        stats = {
            "period_days": days,
            "total_actions": len(usage_logs),
            "actions_by_type": {},
            "content_types_generated": {},
            "total_processing_time": 0,
            "average_processing_time": 0,
            "daily_usage": {}
        }
        
        for log in usage_logs:
            # Count by action type
            action = log.action
            if action not in stats["actions_by_type"]:
                stats["actions_by_type"][action] = 0
            stats["actions_by_type"][action] += 1
            
            # Count by content type
            if log.content_type:
                content_type = log.content_type.value
                if content_type not in stats["content_types_generated"]:
                    stats["content_types_generated"][content_type] = 0
                stats["content_types_generated"][content_type] += 1
            
            # Processing time
            if log.processing_time:
                stats["total_processing_time"] += log.processing_time
            
            # Daily usage
            day = log.created_at.date().isoformat()
            if day not in stats["daily_usage"]:
                stats["daily_usage"][day] = 0
            stats["daily_usage"][day] += 1
        
        # Calculate average processing time
        processing_actions = [log for log in usage_logs if log.processing_time]
        if processing_actions:
            stats["average_processing_time"] = stats["total_processing_time"] / len(processing_actions)
        
        return stats

    def get_user_content_stats(self, db: Session, user_id: int):
        """Get user's content statistics"""
        total_content = db.query(Content).filter(
            Content.user_id == user_id
        ).count()
        
        recent_content = db.query(Content).filter(
            Content.user_id == user_id
        ).order_by(Content.created_at.desc()).limit(3).all()
        
        return {
            "total_count": total_content,
            "recent_content": [
                {
                    "id": content.id,
                    "title": content.title,
                    "content_type": content.content_type.value,
                    "status": content.status.value,
                    "processing_time": content.processing_time,
                    "word_count": content.word_count,
                    "youtube_url": content.youtube_url,
                    "created_at": content.created_at,
                    "updated_at": content.updated_at
                }
                for content in recent_content
            ]
        }

    def get_recently_transcribed_videos(self, db: Session, user_id: int, limit: int = 6):
        """Get recently transcribed unique videos with their content data"""
        # Get unique YouTube URLs with their most recent content
        from sqlalchemy import func
        
        # Subquery to get the most recent content for each unique YouTube URL
        subquery = db.query(
            Content.youtube_url,
            func.max(Content.created_at).label('latest_created_at')
        ).filter(
            Content.user_id == user_id,
            Content.youtube_url.isnot(None),
            Content.youtube_url != ""
        ).group_by(Content.youtube_url).subquery()
        
        # Get the actual content records for these unique videos
        recent_videos = db.query(Content).join(
            subquery,
            (Content.youtube_url == subquery.c.youtube_url) &
            (Content.created_at == subquery.c.latest_created_at)
        ).filter(
            Content.user_id == user_id
        ).order_by(Content.created_at.desc()).limit(limit).all()
        
        # Get all content for each unique video for statistics
        video_data = []
        for video in recent_videos:
            # Count total content pieces from this video
            total_content_from_video = db.query(Content).filter(
                Content.user_id == user_id,
                Content.youtube_url == video.youtube_url
            ).count()
            
            # Get different content types generated from this video
            content_types = db.query(Content.content_type).filter(
                Content.user_id == user_id,
                Content.youtube_url == video.youtube_url
            ).distinct().all()
            
            video_data.append({
                "id": video.id,
                "title": video.title,
                "youtube_url": video.youtube_url,
                "content_type": video.content_type.value,
                "status": video.status.value,
                "processing_time": video.processing_time,
                "word_count": video.word_count,
                "created_at": video.created_at,
                "updated_at": video.updated_at,
                "total_content_pieces": total_content_from_video,
                "content_types_generated": [ct[0].value for ct in content_types],
                "is_favorite": video.is_favorite,
                "view_count": video.view_count or 0
            })
        
        return {
            "videos": video_data,
            "total_unique_videos": len(video_data)
        }


content_controller = ContentController()