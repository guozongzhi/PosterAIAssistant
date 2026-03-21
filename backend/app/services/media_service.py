import io
import os
import httpx
import logging
from typing import Optional
from openai import AsyncOpenAI
from app.config import settings

logger = logging.getLogger(__name__)

class MediaService:
    def __init__(self):
        # 仅当使用原生 Whisper API 时使用 OpenAI 客户端
        self.client = AsyncOpenAI(api_key=settings.OPENAI_API_KEY) if settings.OPENAI_API_KEY else None

    async def transcribe_audio(self, file_bytes: bytes, filename: str = "audio.mp4") -> str:
        """
        接收音视频字节数组，调用 OpenAI Whisper API 解析为文本。
        """
        if not self.client:
            raise Exception("OpenAI API key is missing. Required for Whisper transcription.")

        try:
            # Whisper API 接受类似 file-like 对象
            audio_file = (filename, file_bytes, "application/octet-stream")
            
            transcript = await self.client.audio.transcriptions.create(
                model="whisper-1",
                file=audio_file,
                response_format="text"
            )
            return transcript
        except Exception as e:
            logger.error(f"Whisper transcription failed: {e}")
            raise Exception(f"Failed to transcribe audio: {e}")

media_service = MediaService()
