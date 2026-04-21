"""Text-to-Speech service using TTS library."""

import asyncio
import tempfile
from typing import Optional
import soundfile as sf
import numpy as np


class TTSService:
    """Text-to-Speech service."""

    def __init__(self):
        """Initialize the TTS service."""
        try:
            import TTS as tts_lib
            self.tts = tts_lib.TTS(model_name="tts_models/en/ljspeech/tacotron2-DDC", gpu=False)
        except Exception as e:
            print(f"TTS Warning: {str(e)} - Using mock TTS")
            self.tts = None

    async def text_to_speech(self, text: str, language: str = "en") -> bytes:
        """
        Convert text to speech.
        
        Args:
            text: Text to convert
            language: Language code
            
        Returns:
            Audio bytes in WAV format
        """
        try:
            loop = asyncio.get_event_loop()
            
            if self.tts:
                # Use actual TTS
                wav_path = await loop.run_in_executor(
                    None,
                    lambda: self._synthesize(text, language)
                )
                with open(wav_path, "rb") as f:
                    audio_bytes = f.read()
            else:
                # Mock TTS for demo
                audio_bytes = self._create_mock_audio()

            return audio_bytes
        except Exception as e:
            print(f"TTS Error: {str(e)}")
            return self._create_mock_audio()

    def _synthesize(self, text: str, language: str) -> str:
        """Synthesize speech and return file path."""
        if self.tts:
            wav_path = tempfile.mktemp(suffix=".wav")
            self.tts.tts_to_file(text=text, file_path=wav_path, language=language)
            return wav_path
        return ""

    def _create_mock_audio(self) -> bytes:
        """Create a mock audio response for demo purposes."""
        # Generate simple sine wave audio
        sample_rate = 22050
        duration = 1  # 1 second
        frequency = 440  # A4 note
        
        t = np.linspace(0, duration, int(sample_rate * duration))
        audio = 0.3 * np.sin(2 * np.pi * frequency * t)
        
        # Convert to WAV format
        wav_path = tempfile.mktemp(suffix=".wav")
        sf.write(wav_path, audio, sample_rate)
        
        with open(wav_path, "rb") as f:
            return f.read()

    async def text_to_speech_stream(self, text: str, language: str = "en"):
        """
        Stream text-to-speech output (for real-time response).
        
        Args:
            text: Text to convert
            language: Language code
            
        Yields:
            Audio chunks
        """
        audio_bytes = await self.text_to_speech(text, language)
        # Yield in chunks for streaming
        chunk_size = 4096
        for i in range(0, len(audio_bytes), chunk_size):
            yield audio_bytes[i:i + chunk_size]
