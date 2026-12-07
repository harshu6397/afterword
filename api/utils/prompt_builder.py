"""
Enhanced prompt building utilities for content generation
"""
from typing import Optional
from constants import CONTENT_TYPES_PROMPT

class EnhancedPromptBuilder:
    """Builds enhanced prompts with all customization options"""
    
    # Language mappings
    LANGUAGE_NAMES = {
        'en': 'English',
        'es': 'Spanish', 
        'fr': 'French',
        'de': 'German',
        'it': 'Italian',
        'pt': 'Portuguese',
        'ru': 'Russian',
        'ja': 'Japanese',
        'ko': 'Korean',
        'zh': 'Chinese',
        'ar': 'Arabic',
        'hi': 'Hindi'
    }
    
    # Length specifications
    LENGTH_SPECS = {
        'short': 'concise (aim for 300-500 words)',
        'medium': 'moderate length (aim for 500-1000 words)', 
        'long': 'detailed and comprehensive (aim for 1000-2000 words)',
        'detailed': 'very detailed and thorough (aim for 2000+ words)'
    }
    
    # Format specifications
    FORMAT_SPECS = {
        'standard': 'standard article format',
        'qa': 'question and answer format with clear Q&A sections',
        'tutorial': 'step-by-step tutorial format with numbered instructions',
        'list': 'list or listicle format with bullet points or numbered items',
        'comparison': 'comparison format analyzing different aspects or options'
    }
    
    # Tone specifications
    TONE_SPECS = {
        'professional': 'professional and formal tone',
        'casual': 'casual and conversational tone',
        'academic': 'academic and scholarly tone with analytical approach',
        'creative': 'creative and engaging tone with imaginative elements',
        'technical': 'technical and precise tone with detailed explanations',
        'humorous': 'light-hearted and humorous tone while maintaining informativeness'
    }
    
    # Audience specifications
    AUDIENCE_SPECS = {
        'beginner': 'beginners who are new to the topic (explain concepts clearly and avoid jargon)',
        'intermediate': 'readers with some knowledge of the topic (moderate complexity)',
        'advanced': 'experts or advanced practitioners (use technical terms and assume knowledge)',
        'general': 'general public with varied knowledge levels (balance accessibility and depth)'
    }

    @classmethod
    def build_enhanced_prompt(
        cls,
        base_content_type: str,
        custom_prompt: Optional[str] = None,
        target_content_type: Optional[str] = None,
        language: Optional[str] = None,
        tone: Optional[str] = None,
        length: Optional[str] = None,
        audience: Optional[str] = None,
        format_type: Optional[str] = None
    ) -> str:
        """
        Build an enhanced prompt with all customization options
        
        Args:
            base_content_type: Original content type from the folder/content
            custom_prompt: User's custom instructions
            target_content_type: Target content type if different from base
            language: Target language code
            tone: Desired tone
            length: Desired content length
            audience: Target audience level
            format_type: Content format type
            
        Returns:
            Complete enhanced prompt string
        """
        
        # Start with base prompt or custom instructions
        if custom_prompt:
            if target_content_type and target_content_type.lower() != base_content_type.lower():
                # User wants to change content type + custom instructions
                base_prompt = f"Transform this content with the following instructions: {custom_prompt}"
            else:
                # Just custom instructions for same content type
                base_prompt = f"You are generating a new version of existing content. The user wants the following changes: {custom_prompt}"
        else:
            # No custom instructions, just use default for target content type
            target_type = target_content_type or base_content_type
            base_prompt = CONTENT_TYPES_PROMPT.get(target_type.lower(), CONTENT_TYPES_PROMPT.get("blog", ""))
        
        # Build enhancement instructions
        enhancements = []
        
        # Content type conversion
        if target_content_type and target_content_type.lower() != base_content_type.lower():
            enhancements.append(f"Convert this to a {target_content_type.lower()} format")
        
        # Language specification
        if language and language != 'en':
            language_name = cls.LANGUAGE_NAMES.get(language, language)
            enhancements.append(f"Write the content in {language_name}")
        
        # Tone specification
        if tone and tone != 'professional':
            tone_spec = cls.TONE_SPECS.get(tone, f"{tone} tone")
            enhancements.append(f"Use a {tone_spec}")
        
        # Length specification
        if length and length != 'medium':
            length_spec = cls.LENGTH_SPECS.get(length, f"{length} length")
            enhancements.append(f"Make the content {length_spec}")
        
        # Audience specification
        if audience and audience != 'general':
            audience_spec = cls.AUDIENCE_SPECS.get(audience, f"{audience} level readers")
            enhancements.append(f"Target the content for {audience_spec}")
        
        # Format specification
        if format_type and format_type != 'standard':
            format_spec = cls.FORMAT_SPECS.get(format_type, f"{format_type} format")
            enhancements.append(f"Structure the content using {format_spec}")
        
        # Combine base prompt with enhancements
        if enhancements:
            enhancement_text = ". ".join(enhancements)
            if custom_prompt:
                # Add enhancements to custom prompt
                full_prompt = f"{base_prompt}. Additionally: {enhancement_text}."
            else:
                # Add enhancements to default prompt
                full_prompt = f"{base_prompt}\n\nSpecial Instructions: {enhancement_text}."
        else:
            full_prompt = base_prompt
        
        # Keep the output grounded in the video, whatever its length.
        full_prompt += (
            "\n\nGrounding rules (these override the template above):"
            "\n- Use only facts that are in the transcript. Do not invent sources, names, numbers or examples."
            "\n- Scale the length to the transcript: a short clip gets a short result."
            "\n- Skip any template section the transcript gives you nothing for."
            "\n- Never output bracketed placeholders such as [Topic] or [Estimated time]."
        )

        # Add final instruction
        full_prompt += "\n\nBased on the following transcript, create the content according to all the above specifications:"
        
        return full_prompt

    @classmethod
    def build_simple_enhanced_prompt(
        cls,
        custom_prompt: str,
        content_type: Optional[str] = None,
        language: Optional[str] = None,
        tone: Optional[str] = None,
        length: Optional[str] = None,
        audience: Optional[str] = None,
        format_type: Optional[str] = None
    ) -> str:
        """
        Build a simple enhanced prompt for cases where we just have custom instructions
        and want to add styling options
        """
        
        prompt_parts = [custom_prompt]
        
        if content_type:
            prompt_parts.append(f"Convert this to a {content_type.lower()} format")
        
        if language and language != 'en':
            language_name = cls.LANGUAGE_NAMES.get(language, language)
            prompt_parts.append(f"Write this in {language_name}")
        
        if tone and tone != 'professional':
            prompt_parts.append(f"Use a {tone} tone")
        
        if length and length != 'medium':
            length_spec = cls.LENGTH_SPECS.get(length, f"{length} length")
            prompt_parts.append(f"Make it {length_spec}")
        
        if audience and audience != 'general':
            prompt_parts.append(f"Target it for {audience} level readers")
        
        if format_type and format_type != 'standard':
            format_spec = cls.FORMAT_SPECS.get(format_type, f"{format_type} format")
            prompt_parts.append(f"Use a {format_spec}")
        
        return ". ".join(prompt_parts) + "."