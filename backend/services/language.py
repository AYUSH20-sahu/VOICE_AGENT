"""Language detection service."""

from langdetect import detect, LangDetectException
from typing import Optional


class LanguageDetectionService:
    """Service for detecting text language."""

    @staticmethod
    def detect_language(text: str) -> str:
        """
        Detect the language of the given text.
        
        Args:
            text: Text to detect language for
            
        Returns:
            Language code (e.g., 'en', 'es', 'hi', 'ta')
        """
        try:
            language = detect(text)
            return language
        except LangDetectException:
            return "en"  # Default to English

    @staticmethod
    def detect_language_probabilities(text: str) -> dict:
        """
        Detect language with probabilities.
        
        Args:
            text: Text to detect language for
            
        Returns:
            Dictionary of language codes and their probabilities
        """
        try:
            from langdetect import detect_langs
            detections = detect_langs(text)
            return {str(lang).split('-')[0]: prob for lang, prob in [
                (str(d).split('-')[0], d.prob) for d in detections
            ]}
        except LangDetectException:
            return {"en": 1.0}

    @staticmethod
    def get_language_name(language_code: str) -> str:
        """
        Get human-readable language name.
        
        Args:
            language_code: Language code
            
        Returns:
            Language name
        """
        language_names = {
            "en": "English",
            "es": "Spanish",
            "fr": "French",
            "de": "German",
            "it": "Italian",
            "pt": "Portuguese",
            "ru": "Russian",
            "zh": "Chinese",
            "ja": "Japanese",
            "ko": "Korean",
            "ar": "Arabic",
            "hi": "Hindi",
            "ta": "Tamil",
            "te": "Telugu",
            "kn": "Kannada",
            "ml": "Malayalam",
            "bn": "Bengali",
        }
        return language_names.get(language_code, "Unknown")
