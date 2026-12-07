import aiosmtplib
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from jinja2 import Environment, BaseLoader
from typing import List, Optional
from core.config import config
from api.utils.logger import logger

class EmailService:
    def __init__(self):
        self.smtp_host = config.EMAIL_HOST
        self.smtp_port = config.EMAIL_PORT
        self.sender_email = config.SENDER_EMAIL
        self.sender_password = config.SENDER_EMAIL_PASSWORD
        self.jinja_env = Environment(loader=BaseLoader())
    
    def _get_email_templates(self):
        """Define email templates"""
        return {
            "verification": {
                "subject": "Verify Your Afterword Account",
                "template": """
                <html>
                <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
                    <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
                        <h2 style="color: #2c3e50;">Welcome to Afterword!</h2>
                        <p>Hello {{ user_name }},</p>
                        <p>Thank you for registering with Afterword. To complete your registration, please verify your email address by clicking the button below:</p>
                        
                        <div style="text-align: center; margin: 30px 0;">
                            <a href="{{ verification_url }}" 
                               style="background-color: #3498db; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; display: inline-block;">
                                Verify Email Address
                            </a>
                        </div>
                        
                        <p>Or copy and paste this link into your browser:</p>
                        <p style="word-break: break-all; color: #3498db;">{{ verification_url }}</p>
                        
                        <p>This verification link will expire in 24 hours.</p>
                        
                        <p>If you didn't create an account with Afterword, please ignore this email.</p>
                        
                        <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;">
                        <p style="font-size: 14px; color: #666;">
                            Best regards,<br>
                            The Afterword Team
                        </p>
                    </div>
                </body>
                </html>
                """
            },
            "password_reset": {
                "subject": "Reset Your Afterword Password",
                "template": """
                <html>
                <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
                    <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
                        <h2 style="color: #2c3e50;">Password Reset Request</h2>
                        <p>Hello {{ user_name }},</p>
                        <p>We received a request to reset your password for your Afterword account.</p>
                        
                        <div style="text-align: center; margin: 30px 0;">
                            <a href="{{ reset_url }}" 
                               style="background-color: #e74c3c; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; display: inline-block;">
                                Reset Password
                            </a>
                        </div>
                        
                        <p>Or copy and paste this link into your browser:</p>
                        <p style="word-break: break-all; color: #e74c3c;">{{ reset_url }}</p>
                        
                        <p>This reset link will expire in 1 hour.</p>
                        
                        <p>If you didn't request a password reset, please ignore this email. Your password will remain unchanged.</p>
                        
                        <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;">
                        <p style="font-size: 14px; color: #666;">
                            Best regards,<br>
                            The Afterword Team
                        </p>
                    </div>
                </body>
                </html>
                """
            },
            "welcome": {
                "subject": "Welcome to Afterword - Your AI Content Creation Journey Begins!",
                "template": """
                <html>
                <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
                    <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
                        <h2 style="color: #27ae60;">Welcome to Afterword!</h2>
                        <p>Hello {{ user_name }},</p>
                        <p>Congratulations! Your email has been verified and your Afterword account is now active.</p>
                        
                        <h3 style="color: #2c3e50;">What's Next?</h3>
                        <ul style="padding-left: 20px;">
                            <li>🎥 <strong>Generate Content:</strong> Transform YouTube videos into blogs, articles, and notes</li>
                            <li>📝 <strong>Edit & Refine:</strong> Use AI to enhance your content</li>
                            <li>📄 <strong>Export:</strong> Download your content as PDF or DOCX files</li>
                            <li>🔄 <strong>Version Control:</strong> Track changes and restore previous versions</li>
                        </ul>
                        
                        <div style="background-color: #f8f9fa; padding: 20px; border-radius: 5px; margin: 20px 0;">
                            <h4 style="color: #2c3e50; margin-top: 0;">Your Subscription:</h4>
                            <p><strong>Plan:</strong> {{ subscription_tier }}</p>
                            <p><strong>Content Generation:</strong> {{ content_limit }} per hour</p>
                            <p><strong>Export Limit:</strong> {{ export_limit }} per hour</p>
                        </div>
                        
                        <div style="text-align: center; margin: 30px 0;">
                            <a href="{{ dashboard_url }}" 
                               style="background-color: #27ae60; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; display: inline-block;">
                                Start Creating Content
                            </a>
                        </div>
                        
                        <p>Need help getting started? Check out our documentation or contact our support team.</p>
                        
                        <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;">
                        <p style="font-size: 14px; color: #666;">
                            Happy creating!<br>
                            The Afterword Team
                        </p>
                    </div>
                </body>
                </html>
                """
            },
            "usage_limit_warning": {
                "subject": "Afterword Usage Limit Warning",
                "template": """
                <html>
                <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
                    <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
                        <h2 style="color: #f39c12;">Usage Limit Warning</h2>
                        <p>Hello {{ user_name }},</p>
                        <p>You're approaching your usage limits for this hour:</p>
                        
                        <div style="background-color: #fff3cd; padding: 15px; border-radius: 5px; border-left: 4px solid #f39c12; margin: 20px 0;">
                            <p><strong>Content Generation:</strong> {{ content_used }}/{{ content_limit }}</p>
                            <p><strong>Content Editing:</strong> {{ editing_used }}/{{ editing_limit }}</p>
                            <p><strong>Exports:</strong> {{ export_used }}/{{ export_limit }}</p>
                        </div>
                        
                        <p>To continue using Afterword without interruption, consider upgrading your subscription:</p>
                        
                        <div style="text-align: center; margin: 30px 0;">
                            <a href="{{ upgrade_url }}" 
                               style="background-color: #3498db; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; display: inline-block;">
                                Upgrade Subscription
                            </a>
                        </div>
                        
                        <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;">
                        <p style="font-size: 14px; color: #666;">
                            Best regards,<br>
                            The Afterword Team
                        </p>
                    </div>
                </body>
                </html>
                """
            }
        }
    
    async def send_email_async(self, to_email: str, subject: str, html_body: str, text_body: Optional[str] = None) -> bool:
        """Send email asynchronously"""
        try:
            message = MIMEMultipart("alternative")
            message["Subject"] = subject
            message["From"] = self.sender_email
            message["To"] = to_email
            
            # Add text version if provided
            if text_body:
                text_part = MIMEText(text_body, "plain")
                message.attach(text_part)
            
            # Add HTML version
            html_part = MIMEText(html_body, "html")
            message.attach(html_part)
            
            # Send email
            async with aiosmtplib.SMTP(hostname=self.smtp_host, port=self.smtp_port) as server:
                await server.starttls()
                await server.login(self.sender_email, self.sender_password)
                await server.send_message(message)
            
            logger.info(f"Email sent successfully to {to_email}")
            return True
            
        except Exception as e:
            logger.error(f"Failed to send email to {to_email}: {e}")
            return False
    
    def send_email_sync(self, to_email: str, subject: str, html_body: str, text_body: Optional[str] = None) -> bool:
        """Send email synchronously"""
        try:
            message = MIMEMultipart("alternative")
            message["Subject"] = subject
            message["From"] = self.sender_email
            message["To"] = to_email
            
            # Add text version if provided
            if text_body:
                text_part = MIMEText(text_body, "plain")
                message.attach(text_part)
            
            # Add HTML version
            html_part = MIMEText(html_body, "html")
            message.attach(html_part)
            
            # Send email
            with smtplib.SMTP(self.smtp_host, self.smtp_port) as server:
                server.starttls()
                server.login(self.sender_email, self.sender_password)
                server.send_message(message)
            
            logger.info(f"Email sent successfully to {to_email}")
            return True
            
        except Exception as e:
            logger.error(f"Failed to send email to {to_email}: {e}")
            return False
    
    def _render_template(self, template_name: str, **kwargs) -> tuple:
        """Render email template with provided data"""
        templates = self._get_email_templates()
        
        if template_name not in templates:
            raise ValueError(f"Template '{template_name}' not found")
        
        template_data = templates[template_name]
        
        # Render HTML template
        template = self.jinja_env.from_string(template_data["template"])
        html_body = template.render(**kwargs)
        
        # Create text version (basic HTML stripping)
        import re
        text_body = re.sub('<[^<]+?>', '', html_body)
        text_body = re.sub(r'\s+', ' ', text_body).strip()
        
        return template_data["subject"], html_body, text_body
    
    async def send_verification_email(self, to_email: str, user_name: str, verification_token: str) -> bool:
        """Send email verification email"""
        verification_url = f"{config.get_env_variable('FRONTEND_URL', 'http://localhost:3000')}/verify-email?token={verification_token}"
        
        # For development: Log verification link to console
        if config.ENV == "development":
            print("\n" + "="*80)
            print("📧 EMAIL VERIFICATION LINK")
            print("="*80)
            print(f"To: {to_email}")
            print(f"User: {user_name}")
            print(f"Verification URL: {verification_url}")
            print("="*80)
        
        subject, html_body, text_body = self._render_template(
            "verification",
            user_name=user_name,
            verification_url=verification_url
        )
        
        return await self.send_email_async(to_email, subject, html_body, text_body)
    
    async def send_password_reset_email(self, to_email: str, user_name: str, reset_token: str) -> bool:
        """Send password reset email"""
        reset_url = f"{config.get_env_variable('FRONTEND_URL', 'http://localhost:3000')}/reset-password?token={reset_token}"
        
        # For development: Log reset link to console
        if config.ENV == "development":
            print("\n" + "="*80)
            print("🔐 PASSWORD RESET LINK")
            print("="*80)
            print(f"To: {to_email}")
            print(f"User: {user_name}")
            print(f"Reset URL: {reset_url}")
            print("="*80)
        
        subject, html_body, text_body = self._render_template(
            "password_reset",
            user_name=user_name,
            reset_url=reset_url
        )
        
        return await self.send_email_async(to_email, subject, html_body, text_body)
    
    async def send_welcome_email(self, to_email: str, user_name: str, subscription_tier: str) -> bool:
        """Send welcome email after verification"""
        from database.models import SubscriptionTier
        from api.services.rate_limit_service import RATE_LIMITS
        
        # Get subscription limits
        tier = SubscriptionTier(subscription_tier.lower())
        limits = RATE_LIMITS.get(tier, RATE_LIMITS[SubscriptionTier.FREE])
        
        dashboard_url = f"{config.get_env_variable('FRONTEND_URL', 'http://localhost:3000')}/dashboard"
        
        # For development: Log welcome email info to console
        if config.ENV == "development":
            print("\n" + "="*80)
            print("🎉 WELCOME EMAIL")
            print("="*80)
            print(f"To: {to_email}")
            print(f"User: {user_name}")
            print(f"Subscription: {subscription_tier.title()}")
            print(f"Dashboard URL: {dashboard_url}")
            print("="*80)
        
        subject, html_body, text_body = self._render_template(
            "welcome",
            user_name=user_name,
            subscription_tier=subscription_tier.title(),
            content_limit=limits["content_generation"],
            export_limit=limits["export"],
            dashboard_url=dashboard_url
        )
        
        return await self.send_email_async(to_email, subject, html_body, text_body)
    
    async def send_usage_warning_email(self, to_email: str, user_name: str, usage_data: dict) -> bool:
        """Send usage limit warning email"""
        upgrade_url = f"{config.get_env_variable('FRONTEND_URL', 'http://localhost:3000')}/upgrade"
        
        subject, html_body, text_body = self._render_template(
            "usage_limit_warning",
            user_name=user_name,
            upgrade_url=upgrade_url,
            **usage_data
        )
        
        return await self.send_email_async(to_email, subject, html_body, text_body)

# Global instance
email_service = EmailService()