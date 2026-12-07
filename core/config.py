import os
from dotenv import load_dotenv
from pathlib import Path

# Load environment variables from a .env file
env_path = Path('.') / '.env'
load_dotenv(dotenv_path=env_path)

# Function to fetch and validate environment variables
def get_env_variable(var_name, default=None):
    value = os.getenv(var_name, default)
    if value is None and default is None:
        raise EnvironmentError(f"Required environment variable '{var_name}' is missing.")
    return value

def get_optional_env_variable(var_name, default=None):
    """Get environment variable that is optional"""
    return os.getenv(var_name, default)

# Unified Configuration class
class Config:
    # Static settings
    APP_CONFIG = {
        "TITLE": "Afterword Backend APIs",
        "DESCRIPTION": "AI-powered YouTube video content generation platform",
        "VERSION": "1.0.0",
    }

    API_DOCS_CONFIG = {
        "DOCS_URL": "/backend/docs",
        "REDOC_URL": "/backend/redoc",
        "OPENAPI_URL": "/backend/openapi.json"
    }

    # Environment variables
    ENV = get_env_variable("ENV", "development")
    
    # OpenAI settings
    OPENAI_API_KEY = get_env_variable("OPENAI_API_KEY")
    TRANSCRIBE_MODEL = get_env_variable("TRANSCRIBE_MODEL", "gpt-4o-mini-transcribe")
    MAX_VIDEO_MINUTES = int(get_env_variable("MAX_VIDEO_MINUTES", "90"))
    
    # Database settings
    DB_HOST = get_env_variable("DB_HOST")
    DB_USERNAME = get_env_variable("DB_USERNAME")
    DB_PASSWORD = get_env_variable("DB_PASSWORD")
    DB_DATABASE = get_env_variable("DB_DATABASE")
    DB_PORT = int(get_env_variable("DB_PORT", "5432"))
    
    # JWT settings
    JWT_SECRET_KEY = get_env_variable("JWT_SECRET_KEY")
    JWT_ALGORITHM = get_env_variable("JWT_ALGORITHM", "HS256")
    ACCESS_TOKEN_EXPIRE_MINUTES = int(get_env_variable("ACCESS_TOKEN_EXPIRE_MINUTES", "30"))
    
    # Email settings
    EMAIL_HOST = get_env_variable("EMAIL_HOST", "smtp.gmail.com")
    EMAIL_PORT = int(get_env_variable("EMAIL_PORT", "587"))
    SENDER_EMAIL = get_env_variable("SENDER_EMAIL")
    SENDER_EMAIL_PASSWORD = get_env_variable("SENDER_EMAIL_PASSWORD")
    
    # File storage settings
    FILE_STORAGE = {
        "BASE_PATH": get_env_variable("STORAGE_BASE_PATH", "./storage"),
        "MAX_FILE_SIZE": int(get_env_variable("MAX_FILE_SIZE", "10485760")),  # 10MB default
        "ALLOWED_EXTENSIONS": ["pdf", "docx", "txt", "md"],
        "CLEANUP_INTERVAL_HOURS": int(get_env_variable("CLEANUP_INTERVAL_HOURS", "24"))
    }
    
    # AWS S3 settings
    AWS_ACCESS_KEY_ID = get_optional_env_variable("AWS_ACCESS_KEY_ID")
    AWS_SECRET_ACCESS_KEY = get_optional_env_variable("AWS_SECRET_ACCESS_KEY")
    AWS_REGION = get_optional_env_variable("AWS_REGION", "us-east-1")
    S3_BUCKET_NAME = get_optional_env_variable("S3_BUCKET_NAME")
    S3_ENDPOINT_URL = get_optional_env_variable("S3_ENDPOINT_URL")  # For custom S3-compatible services
    
    # S3 File upload settings
    S3_CONFIG = {
        "MAX_FILE_SIZE": int(get_optional_env_variable("S3_MAX_FILE_SIZE", "52428800")),  # 50MB default
        "ALLOWED_EXTENSIONS": ["jpg", "jpeg", "png", "gif", "pdf", "docx", "txt", "md", "mp4", "mp3", "wav"],
        "SIGNED_URL_EXPIRY": int(get_optional_env_variable("S3_SIGNED_URL_EXPIRY", "3600"))  # 1 hour
    }

config = Config()