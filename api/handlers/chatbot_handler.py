from api.services.chatbot_service import ChatbotService

class ChatbotHandler:
    def __init__(self):
        self.chatbot_service = ChatbotService()

    def handle_message(self, messages: list) -> str:
        chatbot_response = self.chatbot_service.get_chatbot_response(messages).choices[0].message.content
        return chatbot_response
    