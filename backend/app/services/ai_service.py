"""
统一 AI 调用服务

设计思路：
- 基于 domain（copywriting/podcast/video/image/llm）动态选择模型与参数
- 每个领域可独立配置 provider/model/temperature，未配置则自动 fallback 到全局
- 每次 AI 调用均记录结构化日志（领域、模型、耗时），便于性能分析与成本监控
"""
import time
import logging
from typing import Optional
import httpx
from anthropic import AsyncAnthropic
from openai import AsyncOpenAI
from app.config import settings, ModelDomainConfig

logger = logging.getLogger("app.services.ai")


class AIService:
    """多领域、多模型的统一 AI 调用入口"""

    def __init__(self):
        # 缓存全局级客户端（避免每次请求重建连接池）
        self._anthropic_client: Optional[AsyncAnthropic] = None
        self._openai_client: Optional[AsyncOpenAI] = None

    def _get_anthropic_client(self, api_key: str) -> AsyncAnthropic:
        """获取或创建 Anthropic 客户端"""
        if self._anthropic_client is None or api_key != settings.ANTHROPIC_API_KEY:
            self._anthropic_client = AsyncAnthropic(api_key=api_key)
        return self._anthropic_client

    def _get_openai_client(self, api_key: str, base_url: str = "") -> AsyncOpenAI:
        """获取或创建 OpenAI 客户端"""
        kwargs = {"api_key": api_key}
        if base_url:
            kwargs["base_url"] = base_url
        return AsyncOpenAI(**kwargs)

    async def generate_text(
        self,
        system_prompt: str,
        user_prompt: str,
        domain: str = "llm",
        temperature: Optional[float] = None,
        max_tokens: Optional[int] = None,
    ) -> str:
        """
        核心调用入口：根据 domain 自动选择对应的模型配置并发起请求。
        
        Args:
            system_prompt: 系统提示词
            user_prompt: 用户输入
            domain: 业务领域 (copywriting/podcast/video/image/llm)
            temperature: 覆盖领域默认温度（可选）
            max_tokens: 覆盖领域默认 max_tokens（可选）
        """
        config = settings.get_domain_config(domain)

        # 允许调用方覆盖参数
        final_temperature = temperature if temperature is not None else config.temperature
        final_max_tokens = max_tokens if max_tokens is not None else config.max_tokens

        logger.info(
            "AI 调用开始 [domain=%s, provider=%s, model=%s, temp=%.2f, max_tokens=%d]",
            domain, config.provider, config.model, final_temperature, final_max_tokens,
        )

        start_time = time.perf_counter()

        try:
            if config.provider == "anthropic":
                result = await self._call_anthropic(config, system_prompt, user_prompt, final_temperature, final_max_tokens)
            elif config.provider == "openai" and not config.api_endpoint:
                # 纯粹的官方 OpenAI (不带代理地址)
                result = await self._call_openai(config, system_prompt, user_prompt, final_temperature, final_max_tokens)
            elif config.provider in ("openai", "custom", "volcengine", "alibaba", "moonshot", "deepseek", "zhipu", "minimax", "tencent", "baichuan", "google", "baidu"):
                # 以上所有生态只要提供了 endpoint 和 proxy，一律按 OpenAI Compatible 处理
                result = await self._call_openai_compatible(config, system_prompt, user_prompt, final_temperature, final_max_tokens)
            else:
                raise ValueError(f"不支持的 provider: {config.provider}，请检查 {domain} 领域的环境变量配置")

            elapsed_ms = (time.perf_counter() - start_time) * 1000
            logger.info(
                "AI 调用完成 [domain=%s, model=%s, 耗时=%.0fms, 响应长度=%d字符]",
                domain, config.model, elapsed_ms, len(result),
            )
            return result

        except Exception as e:
            elapsed_ms = (time.perf_counter() - start_time) * 1000
            logger.error(
                "AI 调用失败 [domain=%s, model=%s, 耗时=%.0fms, 错误=%s]",
                domain, config.model, elapsed_ms, str(e),
            )
            raise

    async def test_connection(self, domain: str) -> dict:
        """
        测试指定领域的模型连通性。
        发送一个极短的 ping 请求，验证 API Key 和 Endpoint 是否正确。
        """
        config = settings.get_domain_config(domain)
        logger.info("模型连通性测试 [domain=%s, provider=%s, model=%s]", domain, config.provider, config.model)

        try:
            result = await self.generate_text(
                system_prompt="回复确切的一个字：好",
                user_prompt="测试连接",
                domain=domain,
                max_tokens=10,
            )
            return {
                "success": True,
                "domain": domain,
                "provider": config.provider,
                "model": config.model,
                "response": result[:50],
            }
        except Exception as e:
            return {
                "success": False,
                "domain": domain,
                "provider": config.provider,
                "model": config.model,
                "error": str(e),
            }

    # ─── 底层 Provider 调用 ───

    async def _call_anthropic(
        self, config: ModelDomainConfig, system_prompt: str, user_prompt: str, temperature: float, max_tokens: int
    ) -> str:
        if not config.api_key:
            raise ValueError("Anthropic API Key 未配置")

        client = self._get_anthropic_client(config.api_key)
        response = await client.messages.create(
            model=config.model,
            max_tokens=max_tokens,
            temperature=temperature,
            system=system_prompt,
            messages=[{"role": "user", "content": user_prompt}],
        )
        return response.content[0].text

    async def _call_openai(
        self, config: ModelDomainConfig, system_prompt: str, user_prompt: str, temperature: float, max_tokens: int
    ) -> str:
        if not config.api_key:
            raise ValueError("OpenAI API Key 未配置")

        client = self._get_openai_client(config.api_key, config.api_endpoint)
        response = await client.chat.completions.create(
            model=config.model,
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            temperature=temperature,
            max_tokens=max_tokens,
        )
        return response.choices[0].message.content

    async def _call_openai_compatible(
        self, config: ModelDomainConfig, system_prompt: str, user_prompt: str, temperature: float, max_tokens: int
    ) -> str:
        if not config.api_key or not config.api_endpoint:
            raise ValueError("Custom Endpoint 或 API Key 未配置")

        client = self._get_openai_client(config.api_key, config.api_endpoint)
        response = await client.chat.completions.create(
            model=config.model,
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            temperature=temperature,
            max_tokens=max_tokens,
        )
        return response.choices[0].message.content


ai_service = AIService()
