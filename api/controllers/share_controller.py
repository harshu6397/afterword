from sqlalchemy.orm import Session
from database.models import ShareLink, ShareLinkType, Content
from datetime import datetime, timedelta, timezone
import secrets
import bcrypt
from typing import Optional

class ShareController:
    def create_share_link(
        self, 
        db: Session, 
        user_id: int, 
        content_id: int,
        link_type: str = "TEMPORARY",
        password: Optional[str] = None,
        expires_in_hours: Optional[int] = 24,
        max_views: Optional[int] = None,
        allow_download: bool = False
    ):
        """Create a new share link for content"""
        
        # Verify content ownership
        content = db.query(Content).filter(
            Content.id == content_id,
            Content.user_id == user_id,
            Content.is_deleted == False
        ).first()
        
        if not content:
            raise ValueError("Content not found or access denied")
        
        # Generate unique share token
        share_token = secrets.token_urlsafe(32)
        
        # Calculate expiration date
        expires_at = None
        if link_type == "TEMPORARY" and expires_in_hours:
            expires_at = datetime.now(timezone.utc) + timedelta(hours=expires_in_hours)
        
        # Hash password if provided
        password_hash = None
        if password and link_type == "PASSWORD_PROTECTED":
            password_hash = bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')
        
        # Create share link
        share_link = ShareLink(
            content_id=content_id,
            user_id=user_id,
            share_token=share_token,
            link_type=ShareLinkType(link_type),
            password_hash=password_hash,
            expires_at=expires_at,
            max_views=max_views,
            allow_download=allow_download
        )
        
        db.add(share_link)
        db.commit()
        db.refresh(share_link)
        
        return {
            "id": share_link.id,
            "content_id": share_link.content_id,
            "share_token": share_link.share_token,
            "link_type": share_link.link_type.value,
            "expires_at": share_link.expires_at,
            "max_views": share_link.max_views,
            "current_views": share_link.current_views,
            "is_active": share_link.is_active,
            "allow_download": share_link.allow_download,
            "created_at": share_link.created_at,
            "share_url": f"/shared/{share_link.share_token}"
        }
    
    def get_user_share_links(self, db: Session, user_id: int, skip: int = 0, limit: int = 20):
        """Get all share links created by user"""
        share_links = db.query(ShareLink).join(Content).filter(
            ShareLink.user_id == user_id,
            ShareLink.is_deleted == False,
            Content.is_deleted == False
        ).order_by(ShareLink.created_at.desc()).offset(skip).limit(limit).all()
        
        return [
            {
                "id": link.id,
                "content_id": link.content_id,
                "content_title": link.content.title,
                "share_token": link.share_token,
                "link_type": link.link_type.value,
                "expires_at": link.expires_at,
                "max_views": link.max_views,
                "current_views": link.current_views,
                "is_active": link.is_active,
                "created_at": link.created_at,
                "last_accessed_at": link.last_accessed_at,
                "share_url": f"/shared/{link.share_token}"
            }
            for link in share_links
        ]
    
    def get_shared_content(self, db: Session, share_token: str, password: Optional[str] = None):
        """Get content by share token (public access)"""
        share_link = db.query(ShareLink).join(Content).filter(
            ShareLink.share_token == share_token,
            ShareLink.is_active == True,
            ShareLink.is_deleted == False,
            Content.is_deleted == False
        ).first()
        
        if not share_link:
            raise ValueError("Share link not found or inactive")
        
        # Check expiration
        if share_link.expires_at and datetime.now(timezone.utc) > share_link.expires_at:
            raise ValueError("Share link has expired")
        
        # Check view limit
        if share_link.max_views and share_link.current_views >= share_link.max_views:
            raise ValueError("Share link has reached maximum views")
        
        # Check password for protected links
        if share_link.link_type == ShareLinkType.PASSWORD_PROTECTED:
            if not password:
                raise ValueError("Password required for this content")
            
            if not bcrypt.checkpw(password.encode('utf-8'), share_link.password_hash.encode('utf-8')):
                raise ValueError("Invalid password")
        
        # Update access tracking
        share_link.current_views += 1
        share_link.last_accessed_at = datetime.now(timezone.utc)
        db.commit()
        
        content = share_link.content
        
        return {
            "id": content.id,
            "title": content.title,
            "content_type": content.content_type.value,
            "generated_content": content.generated_content,
            "word_count": content.word_count,
            "created_at": content.created_at,
            "processing_time": content.processing_time,
            "allow_download": share_link.allow_download,
            "share_info": {
                "views": share_link.current_views,
                "max_views": share_link.max_views,
                "expires_at": share_link.expires_at,
                "link_type": share_link.link_type.value
            }
        }
    
    def update_share_link(
        self, 
        db: Session, 
        user_id: int, 
        share_link_id: int,
        is_active: Optional[bool] = None,
        expires_in_hours: Optional[int] = None,
        max_views: Optional[int] = None,
        allow_download: Optional[bool] = None
    ):
        """Update share link settings"""
        share_link = db.query(ShareLink).filter(
            ShareLink.id == share_link_id,
            ShareLink.user_id == user_id,
            ShareLink.is_deleted == False
        ).first()
        
        if not share_link:
            raise ValueError("Share link not found or access denied")
        
        # Update fields
        if is_active is not None:
            share_link.is_active = is_active
        
        if expires_in_hours is not None:
            if expires_in_hours > 0:
                share_link.expires_at = datetime.now(timezone.utc) + timedelta(hours=expires_in_hours)
            else:
                share_link.expires_at = None
        
        if max_views is not None:
            share_link.max_views = max_views
        
        if allow_download is not None:
            share_link.allow_download = allow_download
        
        db.commit()
        db.refresh(share_link)
        
        return {
            "id": share_link.id,
            "content_id": share_link.content_id,
            "share_token": share_link.share_token,
            "link_type": share_link.link_type.value,
            "expires_at": share_link.expires_at,
            "max_views": share_link.max_views,
            "current_views": share_link.current_views,
            "is_active": share_link.is_active,
            "allow_download": share_link.allow_download,
            "created_at": share_link.created_at,
            "share_url": f"/shared/{share_link.share_token}"
        }
    
    def delete_share_link(self, db: Session, user_id: int, share_link_id: int):
        """Delete a share link (soft delete)"""
        share_link = db.query(ShareLink).filter(
            ShareLink.id == share_link_id,
            ShareLink.user_id == user_id,
            ShareLink.is_deleted == False
        ).first()
        
        if not share_link:
            raise ValueError("Share link not found or access denied")
        
        # Soft delete the share link
        share_link.is_deleted = True
        share_link.deleted_at = datetime.now(timezone.utc)
        share_link.deleted_by = user_id
        
        db.commit()
        
        return {"message": "Share link deleted successfully"}

share_controller = ShareController()