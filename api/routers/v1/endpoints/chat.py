
from fastapi import APIRouter,status
from api.schemas.chatbot_schemas import ChatRequest
from api.controllers.chatbot_controller import chatbot_controller
from api.handlers.response_handler import success
from constants import success_messages, app_constants

router = APIRouter()

@router.post("/chat", tags=[app_constants.TAGS["chatbot"]], summary="Chat with bot")
def chat(params: ChatRequest):
    return success(message=success_messages.CHAT_RESPONSE_SUCCESS, data=chatbot_controller.chat(params.message), status_code=status.HTTP_200_OK)