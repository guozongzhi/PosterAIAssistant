from typing import Optional
import json
import httpx
from anthropic import AsyncAnthropic
from openai import AsyncOpenAI
from app.config import settings

class AIService:
    def __init__(self):
        self.anthropic_client = AsyncAnthropic(api_key=settings.ANTHROPIC_API_KEY) if settings.ANTHROPIC_API_KEY else None
        self.openai_client = AsyncOpenAI(api_key=settings.OPENAI_API_KEY) if settings.OPENAI_API_KEY else None

    async def generate_text(self, system_prompt: str, user_prompt: str, provider: str = "claude", temperature: float = settings.DEFAULT_TEMPERATURE) -> str:
        """统一封装模型调用，支持 Claude 或 OpenAI"""
        if provider == "claude" and self.anthropic_client:
            return await self._call_claude(system_prompt, user_prompt, temperature)
        elif provider == "openai" and self.openai_client:
            return await self._call_openai(system_prompt, user_prompt, temperature)
        elif settings.CUSTOM_API_ENDPOINT and settings.CUSTOM_API_KEY:
            return await self._call_custom_openai_compatible(system_prompt, user_prompt, temperature)
        else:
            raise ValueError(f"Provider {provider} is not configured.")

    async def _call_claude(self, system_prompt: str, user_prompt: str, temperature: float) -> str:
        response = await self.anthropic_client.messages.create(
            model=settings.ANTHROPIC_MODEL,
            max_tokens=settings.DEFAULT_MAX_TOKENS,
            temperature=temperature,
            system=system_prompt,
            messages=[{"role": "user", "content": user_prompt}]
        )
        return response.content[0].text

    async def _call_openai(self, system_prompt: str, user_prompt: str, temperature: float) -> str:
        response = await self.openai_client.chat.completions.create(
            model=settings.OPENAI_MODEL,
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt}
            ],
            temperature=temperature,
            max_tokens=settings.DEFAULT_MAX_TOKENS,
        )
        return response.choices[0].message.content

    async def _call_custom_openai_compatible(self, system_prompt: str, user_prompt: str, temperature: float) -> str:
        client = AsyncOpenAI(api_key=settings.CUSTOM_API_KEY, base_url=settings.CUSTOM_API_ENDPOINT)
        response = await client.chat.completions.create(
            model=settings.CUSTOM_MODEL_NAME,
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt}
            ],
            temperature=temperature,
            max_tokens=settings.DEFAULT_MAX_TOKENS,
        )
        return response.choices[0].message.content

ai_service = AIService()
