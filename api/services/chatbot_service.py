import openai
from api.utils.logger import logger
from core.config import config
from constants.app_constants import DEFAULT_GPT_MODEL

class ChatbotService:
    def __init__(self):
        openai.api_key = config.OPENAI_API_KEY
            
    def get_chatbot_response(self, messages: list, model_name="gpt-4o") -> dict:
        try:
            response = openai.chat.completions.create(
                model=model_name,
                messages=messages
            )
            print(f"Response from {model_name} model: {response.choices[0].message.content}")
            return response
        except Exception as e:          
            logger.error(e)
