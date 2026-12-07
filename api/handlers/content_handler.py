from api.services.transcribe_video_service import transcribe
import re
import requests

class ContentHandler:
    def transcribe_video(self, url: str) -> str:
        return transcribe(url)
    
    def get_video_title(self, url: str) -> str:
        return self.get_video_details(url)["title"]

    def get_video_details(self, url: str) -> dict:
        """Title and channel name from YouTube's public oEmbed endpoint."""
        unknown = {"title": "Unknown Video", "channel": None}
        try:
            video_id = self._extract_video_id(url)
            if not video_id:
                return unknown
            oembed_url = f"https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v={video_id}&format=json"
            response = requests.get(oembed_url, timeout=10)
            if response.status_code != 200:
                return unknown
            data = response.json()
            return {"title": data.get("title") or "Unknown Video", "channel": data.get("author_name")}
        except Exception as e:
            print(f"Error getting video details: {e}")
            return unknown

    def _extract_video_id(self, url: str) -> str:
        """Extract YouTube video ID from various URL formats"""
        patterns = [
            r'(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&\n?#]+)',
            r'youtube\.com\/watch\?.*v=([^&\n?#]+)'
        ]
        
        for pattern in patterns:
            match = re.search(pattern, url)
            if match:
                return match.group(1)
        
        return None
    