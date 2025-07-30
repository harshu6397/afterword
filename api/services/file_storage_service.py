import os
import uuid
from datetime import datetime
from pathlib import Path
from typing import Optional, BinaryIO
from core.config import config
import aiofiles
import shutil

class FileStorageService:
    def __init__(self):
        self.base_storage_path = Path(config.FILE_STORAGE.get("BASE_PATH", "./storage"))
        self.ensure_directories()
    
    def ensure_directories(self):
        """Ensure all required storage directories exist"""
        directories = [
            self.base_storage_path,
            self.base_storage_path / "exports",
            self.base_storage_path / "exports" / "pdf",
            self.base_storage_path / "exports" / "docx",
            self.base_storage_path / "temp",
            self.base_storage_path / "user_files"
        ]
        
        for directory in directories:
            directory.mkdir(parents=True, exist_ok=True)
    
    def generate_file_path(self, user_id: int, content_id: int, file_type: str, extension: str) -> Path:
        """Generate a unique file path for storing files"""
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        filename = f"{content_id}_{timestamp}_{uuid.uuid4().hex[:8]}.{extension}"
        
        return self.base_storage_path / "exports" / file_type / str(user_id) / filename
    
    def save_file(self, file_path: Path, content: bytes) -> bool:
        """Save binary content to file"""
        try:
            # Ensure parent directory exists
            file_path.parent.mkdir(parents=True, exist_ok=True)
            
            # Write content to file
            with open(file_path, 'wb') as f:
                f.write(content)
            
            return True
        except Exception as e:
            print(f"Error saving file: {e}")
            return False
    
    async def save_file_async(self, file_path: Path, content: bytes) -> bool:
        """Save binary content to file asynchronously"""
        try:
            # Ensure parent directory exists
            file_path.parent.mkdir(parents=True, exist_ok=True)
            
            # Write content to file asynchronously
            async with aiofiles.open(file_path, 'wb') as f:
                await f.write(content)
            
            return True
        except Exception as e:
            print(f"Error saving file async: {e}")
            return False
    
    def delete_file(self, file_path: Path) -> bool:
        """Delete a file"""
        try:
            if file_path.exists():
                file_path.unlink()
                return True
            return False
        except Exception as e:
            print(f"Error deleting file: {e}")
            return False
    
    def get_file_size(self, file_path: Path) -> Optional[int]:
        """Get file size in bytes"""
        try:
            if file_path.exists():
                return file_path.stat().st_size
            return None
        except Exception as e:
            print(f"Error getting file size: {e}")
            return None
    
    def cleanup_temp_files(self, older_than_hours: int = 24):
        """Clean up temporary files older than specified hours"""
        temp_dir = self.base_storage_path / "temp"
        if not temp_dir.exists():
            return
        
        import time
        current_time = time.time()
        cutoff_time = current_time - (older_than_hours * 3600)
        
        try:
            for file_path in temp_dir.iterdir():
                if file_path.is_file() and file_path.stat().st_mtime < cutoff_time:
                    file_path.unlink()
                    print(f"Cleaned up temp file: {file_path}")
        except Exception as e:
            print(f"Error during temp file cleanup: {e}")
    
    def get_user_storage_usage(self, user_id: int) -> dict:
        """Get storage usage statistics for a user"""
        user_dir = self.base_storage_path / "exports" / str(user_id)
        
        if not user_dir.exists():
            return {"total_files": 0, "total_size": 0, "file_types": {}}
        
        total_files = 0
        total_size = 0
        file_types = {}
        
        try:
            for file_path in user_dir.rglob("*"):
                if file_path.is_file():
                    total_files += 1
                    file_size = file_path.stat().st_size
                    total_size += file_size
                    
                    # Track by file extension
                    ext = file_path.suffix.lower()
                    if ext not in file_types:
                        file_types[ext] = {"count": 0, "size": 0}
                    file_types[ext]["count"] += 1
                    file_types[ext]["size"] += file_size
        
        except Exception as e:
            print(f"Error calculating storage usage: {e}")
        
        return {
            "total_files": total_files,
            "total_size": total_size,
            "file_types": file_types
        }
    
    def create_temp_file(self, content: bytes, extension: str) -> Path:
        """Create a temporary file with given content"""
        temp_filename = f"temp_{uuid.uuid4().hex}.{extension}"
        temp_path = self.base_storage_path / "temp" / temp_filename
        
        self.save_file(temp_path, content)
        return temp_path

# Global instance
file_storage_service = FileStorageService()