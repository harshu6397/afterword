from sqlalchemy.orm import Session
from sqlalchemy import and_
from database.models import ContentFolder, Content
from api.utils.logger import logger
from datetime import datetime, timezone
import re


class FolderController:
    
    def get_or_create_folder(self, db: Session, user_id: int, youtube_url: str, content_type: str, video_title: str = None) -> ContentFolder:
        """Get existing folder or create new one for the given YouTube URL and content type"""
        try:
            # Try to find existing folder
            existing_folder = db.query(ContentFolder).filter(
                and_(
                    ContentFolder.user_id == user_id,
                    ContentFolder.youtube_url == youtube_url,
                    ContentFolder.content_type == content_type,
                    ContentFolder.is_deleted == False
                )
            ).first()
            
            if existing_folder:
                return existing_folder
            
            # Create new folder
            folder_name = self._generate_folder_name(video_title, content_type)
            
            new_folder = ContentFolder(
                user_id=user_id,
                folder_name=folder_name,
                youtube_url=youtube_url,
                content_type=content_type,
                video_title=video_title,
                total_versions=0
            )
            
            db.add(new_folder)
            db.commit()
            db.refresh(new_folder)
            
            logger.info(f"Created new content folder: {folder_name}")
            return new_folder
            
        except Exception as e:
            db.rollback()
            logger.error(f"Error creating/getting folder: {e}")
            raise e
    
    def get_user_folders(self, db: Session, user_id: int, skip: int = 0, limit: int = 20):
        """Get all folders for a user with pagination"""
        try:
            folders = db.query(ContentFolder).filter(
                ContentFolder.user_id == user_id,
                ContentFolder.is_deleted == False
            ).order_by(ContentFolder.last_generated_at.desc()).offset(skip).limit(limit).all()
            
            # Serialize the folders
            return [
                {
                    "id": folder.id,
                    "folder_name": folder.folder_name,
                    "content_type": folder.content_type,
                    "video_title": folder.video_title,
                    "total_versions": folder.total_versions,
                    "last_generated_at": folder.last_generated_at,
                    "created_at": folder.created_at
                }
                for folder in folders
            ]
            
        except Exception as e:
            logger.error(f"Error getting user folders: {e}")
            raise e
    
    def get_folder_contents(self, db: Session, user_id: int, folder_id: int, skip: int = 0, limit: int = 20):
        """Get all content versions within a folder"""
        try:
            # Verify folder belongs to user
            folder = db.query(ContentFolder).filter(
                and_(
                    ContentFolder.id == folder_id,
                    ContentFolder.user_id == user_id,
                    ContentFolder.is_deleted == False
                )
            ).first()
            
            if not folder:
                raise ValueError("Folder not found or access denied")
            
            # Get contents in folder
            contents = db.query(Content).filter(
                Content.folder_id == folder_id,
                Content.is_deleted == False
            ).order_by(Content.version_number.desc()).offset(skip).limit(limit).all()
            
            return {
                "folder": {
                    "id": folder.id,
                    "folder_name": folder.folder_name,
                    "content_type": folder.content_type,
                    "video_title": folder.video_title,
                    "total_versions": folder.total_versions,
                    "last_generated_at": folder.last_generated_at,
                    "created_at": folder.created_at
                },
                "contents": [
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
                ],
                "total_versions": folder.total_versions
            }
            
        except Exception as e:
            logger.error(f"Error getting folder contents: {e}")
            raise e
    
    def update_folder_stats(self, db: Session, folder_id: int):
        """Update folder statistics (total versions, last generated)"""
        try:
            from sqlalchemy import func
            
            # Count total versions in folder
            total_versions = db.query(Content).filter(
                Content.folder_id == folder_id,
                Content.is_deleted == False
            ).count()
            
            # Get last generated timestamp
            last_content = db.query(Content).filter(
                Content.folder_id == folder_id,
                Content.is_deleted == False
            ).order_by(Content.created_at.desc()).first()
            
            last_generated_at = last_content.created_at if last_content else None
            
            # Update folder
            db.query(ContentFolder).filter(ContentFolder.id == folder_id).update({
                "total_versions": total_versions,
                "last_generated_at": last_generated_at
            })
            
            db.commit()
            
        except Exception as e:
            logger.error(f"Error updating folder stats: {e}")
            raise e
    
    def get_next_version_number(self, db: Session, folder_id: int) -> int:
        """Get the next version number for content in this folder"""
        try:
            max_version = db.query(
                db.func.max(Content.version_number)
            ).filter(
                Content.folder_id == folder_id,
                Content.is_deleted == False
            ).scalar()
            
            return (max_version or 0) + 1
            
        except Exception as e:
            logger.error(f"Error getting next version number: {e}")
            return 1
    
    def _generate_folder_name(self, video_title: str, content_type: str) -> str:
        """Generate a folder name from video title and content type"""
        if not video_title:
            video_title = "Untitled Video"
        
        # Clean up video title (remove special characters, limit length)
        clean_title = re.sub(r'[^\w\s-]', '', video_title)
        clean_title = re.sub(r'\s+', ' ', clean_title).strip()
        
        # Limit length
        if len(clean_title) > 50:
            clean_title = clean_title[:50] + "..."
        
        # Capitalize content type
        content_type_formatted = content_type.replace('_', ' ').title()
        
        return f"{clean_title} - {content_type_formatted}"
    
    def delete_folder(self, db: Session, user_id: int, folder_id: int):
        """Delete a folder (soft delete)"""
        try:
            # Verify folder belongs to user
            folder = db.query(ContentFolder).filter(
                and_(
                    ContentFolder.id == folder_id,
                    ContentFolder.user_id == user_id,
                    ContentFolder.is_deleted == False
                )
            ).first()
            
            if not folder:
                raise ValueError("Folder not found or access denied")
            
            # Soft delete the folder
            folder.is_deleted = True
            folder.deleted_at = datetime.now(timezone.utc)
            folder.deleted_by = user_id
            
            # Also soft delete all contents in the folder
            db.query(Content).filter(
                Content.folder_id == folder_id,
                Content.is_deleted == False
            ).update({
                "is_deleted": True,
                "deleted_at": datetime.now(timezone.utc),
                "deleted_by": user_id
            })
            
            db.commit()
            
            return {"message": "Folder deleted successfully"}
            
        except Exception as e:
            db.rollback()
            logger.error(f"Error deleting folder: {e}")
            raise e


folder_controller = FolderController()