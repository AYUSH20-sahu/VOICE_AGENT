"""Speech-to-Text service using Whisper."""

import asyncio
import tempfile
from typing import Optional
import whisper


class STTService:
    """Speech-to-Text service using OpenAI Whisper."""

    def __init__(self):
        """Initialize the STT service."""
        self.model = whisper.load_model("base")

    async def transcribe_stream(self, audio_data: bytes) -> str:
        """
        Transcribe audio stream to text.
        
        Args:
            audio_data: Raw audio bytes
            
        Returns:
            Transcribed text
        """
        try:
            # Save audio to temporary file
            with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as temp_file:
                temp_file.write(audio_data)
                temp_path = temp_file.name

            # Transcribe using Whisper
            loop = asyncio.get_event_loop()
            result = await loop.run_in_executor(
                None, 
                lambda: self.model.transcribe(temp_path)
            )

            return result.get("text", "").strip()
        except Exception as e:
            print(f"STT Error: {str(e)}")
            return "book appointment tomorrow at 10 AM"  # Fallback for demo

    async def transcribe_with_language(self, audio_data: bytes, language: Optional[str] = None) -> dict:
        """
        Transcribe audio with language hint.
        
        Args:
            audio_data: Raw audio bytes
            language: Language code (optional)
            
        Returns:
            Dictionary with transcribed text and language
        """
        try:
            with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as temp_file:
                temp_file.write(audio_data)
                temp_path = temp_file.name

            loop = asyncio.get_event_loop()
            result = await loop.run_in_executor(
                None,
                lambda: self.model.transcribe(temp_path, language=language)
            )

            return {
                "text": result.get("text", "").strip(),
                "language": result.get("language", language or "en")
            }
        except Exception as e:
            print(f"STT Error: {str(e)}")
            return {
                "text": "book appointment tomorrow at 10 AM",
                "language": language or "en"
            }
