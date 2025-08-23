from fastapi import FastAPI, status, Request
from fastapi.middleware.cors import CORSMiddleware
from starlette.exceptions import HTTPException 
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from core.config import config
from constants.error_messages import INTERNAL_SERVER_ERROR
from api.handlers.response_handler import error, success
from api.utils.logger import logger
from api.services.rate_limit_service import limiter
import os
import importlib
import uvicorn
import logging

# Suppress SQLAlchemy logging
logging.getLogger('sqlalchemy.engine').setLevel(logging.WARNING)
logging.getLogger('sqlalchemy.pool').setLevel(logging.WARNING)
logging.getLogger('sqlalchemy.dialects').setLevel(logging.WARNING)

app = FastAPI(
    title=config.APP_CONFIG["TITLE"],
    description=config.APP_CONFIG["DESCRIPTION"],
    version=config.APP_CONFIG["VERSION"],
    docs_url=config.API_DOCS_CONFIG.get("DOCS_URL"),
    redoc_url=config.API_DOCS_CONFIG.get("REDOC_URL"),
    openapi_url=config.API_DOCS_CONFIG.get("OPENAPI_URL")
)

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins= ["*"] if config.ENV == 'development' else ["http://localhost:5173", "http://127.0.0.1:5173", "http://localhost:3000", "http://192.168.0.40:5173"],
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["*"],
)

# Add rate limiting
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

def include_versioned_routers(app: FastAPI, api_version: str):
    routes_dir = f"api/routers/{api_version}/endpoints"
    route_files = [
        f for f in os.listdir(routes_dir)
        if os.path.isfile(os.path.join(routes_dir, f)) and f.endswith(".py") and f != "__init__.py"
    ]

    for route_file in route_files:
        module_name = f"api.routers.{api_version}.endpoints.{route_file[:-3]}"  # Strip ".py" extension
        route_module = importlib.import_module(module_name)
        app.include_router(route_module.router, prefix=f"/backend/api/{api_version}")

# Include routers for both versions during startup
include_versioned_routers(app, "v1")

@app.exception_handler(HTTPException)
async def http_exception_handler(request: Request, exc: HTTPException):
    logger.error(f"exe.detail: {exc.detail}")
    return error(status=False, message=exc.detail, status_code=exc.status_code)

@app.exception_handler(Exception)
async def generic_exception_handler(request: Request, exc: Exception):
    logger.error(f"Unhandled Exception - Detail: {exc}")
    return error(status=False, message=INTERNAL_SERVER_ERROR, status_code=500)

@app.get("/backend/api/health")
async def health_check():
    return success(message="Server Health Check Succeed, Server is Working Fine", status_code=status.HTTP_200_OK)

if __name__ == "__main__":
    uvicorn.run(app, host="127.0.0.1", port=8000)
