from api.handlers.chatbot_handler import ChatbotHandler
from constants.app_constants import DEFAULT_SYSTEM_PROMPT

class ChatbotController:
    def __init__(self):
        self.chatbot_handler = ChatbotHandler()
        self.session_messages = [
            {
                "role": "system",
                "content": DEFAULT_SYSTEM_PROMPT
            }
        ]

    def chat(self, message: str): 
        message = message.strip()
        chatbot_response = self.chatbot_handler.handle_message([
            {
                "role": "system",
                "content": DEFAULT_SYSTEM_PROMPT
            },
            {
                "role": "user",
                "content": message
            }
        ])
        with open('transcription.md', 'w') as file:
            file.write(chatbot_response)
        return {
            "response": chatbot_response
        }

chatbot_controller = ChatbotController()