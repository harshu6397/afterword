import os
from dotenv import load_dotenv
from pathlib import Path

# Load environment variables from a .env file
env_path = Path('.') / '.env'
load_dotenv(dotenv_path=env_path)

# Function to fetch and validate environment variables
def get_env_variable(var_name, default=None):
    value = os.getenv(var_name, default)
    if value is None:
        raise EnvironmentError(f"Required environment variable '{var_name}' is missing.")
    return value

# Unified Configuration class
class Config:
    # Static settings
    APP_CONFIG = {
        "TITLE": "YT-Notes Backend APIs",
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
    
    # Database settings
    DB_HOST = get_env_variable("DB_HOST")
    DB_USERNAME = get_env_variable("DB_USERNAME")
    DB_PASSWORD = get_env_variable("DB_PASSWORD")
    DB_DATABASE = get_env_variable("DB_DATABASE")
    DB_PORT = int(get_env_variable("DB_PORT", "3306"))
    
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

config = Config()