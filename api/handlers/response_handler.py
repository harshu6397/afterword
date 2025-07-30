from typing import Any
from fastapi.responses import JSONResponse

# Function to generate success responses
def success(status: bool = True, message: str = "Success", data: Any = None, status_code: int = 200):
    try:
        return JSONResponse(
            status_code=status_code,
            content={
                "status": status,
                "message": message,
                "data": data
            }
        )
    except Exception as e:
        return {
                "status": status,
                "message": message,
                "data": data
            }

# Function to generate error responses
def error(status: bool = False, message: str = "An error occurred", data: Any = None, status_code: int = 200):
    try:
        return JSONResponse(
            status_code=status_code,
            content={
                "status": status,
                "message": message,
                "data": data
            }
        )
    except Exception as e:
        return {
                "status": status,
                "message": message,
                "data": data
            }
