import os
import logging
import json
from typing import Optional
from pydantic import BaseModel, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

logger = logging.getLogger("app.config")


# ─── 单个领域的模型配置 ───
class ModelDomainConfig(BaseModel):
    """每个业务领域（文案/播客/视频/图片/LLM）的独立模型配置"""
    provider: str = ""           # anthropic / openai / custom
    api_endpoint: str = ""       # 自定义 endpoint（OpenAI 兼容）
    api_key: str = ""            # 该领域专用的 API Key
    model: str = ""              # 模型标识符
    temperature: float = 0.7
    max_tokens: int = 2048


class Settings(BaseSettings):
    # ─── 应用基础 ───
    PROJECT_NAME: str = "Poster AI Assistant Backend"
    LOG_LEVEL: str = "INFO"

    # ─── 全局默认模型（作为各领域的 fallback）───
    ANTHROPIC_API_KEY: str = ""
    ANTHROPIC_MODEL: str = "claude-3-5-sonnet-20240620"

    OPENAI_API_KEY: str = ""
    OPENAI_MODEL: str = "gpt-4o"

    CUSTOM_API_ENDPOINT: str = ""
    CUSTOM_API_KEY: str = ""
    CUSTOM_MODEL_NAME: str = ""

    # ─── 全局生成参数默认值 ───
    DEFAULT_MAX_TOKENS: int = 2048
    DEFAULT_TEMPERATURE: float = 0.7

    # ─── 图片生成 ───
    IMAGE_PROVIDER: str = "dalle"
    DASHSCOPE_API_KEY: str = ""

    # ─── TTS / 数字人 ───
    VOLCENGINE_ACCESS_KEY: str = ""
    VOLCENGINE_SECRET_KEY: str = ""
    GUIJI_API_KEY: str = ""
    HEYGEN_API_KEY: str = ""

    # ─── 分领域模型配置（环境变量格式: COPYWRITING_PROVIDER 等）───
    COPYWRITING_PROVIDER: str = ""
    COPYWRITING_API_ENDPOINT: str = ""
    COPYWRITING_API_KEY: str = ""
    COPYWRITING_MODEL: str = ""
    COPYWRITING_TEMPERATURE: float = 0.0  # 0 表示使用全局默认
    COPYWRITING_MAX_TOKENS: int = 0

    PODCAST_PROVIDER: str = ""
    PODCAST_API_ENDPOINT: str = ""
    PODCAST_API_KEY: str = ""
    PODCAST_MODEL: str = ""
    PODCAST_TEMPERATURE: float = 0.0
    PODCAST_MAX_TOKENS: int = 0

    VIDEO_PROVIDER: str = ""
    VIDEO_API_ENDPOINT: str = ""
    VIDEO_API_KEY: str = ""
    VIDEO_MODEL: str = ""
    VIDEO_TEMPERATURE: float = 0.0
    VIDEO_MAX_TOKENS: int = 0

    IMAGE_AI_PROVIDER: str = ""
    IMAGE_AI_API_ENDPOINT: str = ""
    IMAGE_AI_API_KEY: str = ""
    IMAGE_AI_MODEL: str = ""
    IMAGE_AI_TEMPERATURE: float = 0.0
    IMAGE_AI_MAX_TOKENS: int = 0

    LLM_PROVIDER: str = ""
    LLM_API_ENDPOINT: str = ""
    LLM_API_KEY: str = ""
    LLM_MODEL: str = ""
    LLM_TEMPERATURE: float = 0.0
    LLM_MAX_TOKENS: int = 0

    # ─── MCP ───
    XHS_MCP_URL: str = "http://xiaohongshu-mcp:18060/mcp"

    # ─── Redis ───
    REDIS_URL: str = "redis://localhost:6379/0"

    # ─── Celery ───
    CELERY_BROKER_URL: str = "redis://localhost:6379/1"
    CELERY_RESULT_BACKEND: str = "redis://localhost:6379/2"

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    def get_domain_config(self, domain: str) -> ModelDomainConfig:
        """
        获取指定领域的模型配置。
        优先使用领域专属配置，未配置则自动降级到全局默认值。
        """
        prefix_map = {
            "copywriting": "COPYWRITING",
            "podcast": "PODCAST",
            "video": "VIDEO",
            "image": "IMAGE_AI",
            "llm": "LLM",
        }

        prefix = prefix_map.get(domain)
        if not prefix:
            logger.warning("未知领域 '%s'，使用全局默认配置", domain)
            return self._build_fallback_config()

        provider = getattr(self, f"{prefix}_PROVIDER", "") or self._detect_global_provider()
        api_endpoint = getattr(self, f"{prefix}_API_ENDPOINT", "") or self.CUSTOM_API_ENDPOINT
        api_key = getattr(self, f"{prefix}_API_KEY", "") or self._get_global_key(provider)
        model = getattr(self, f"{prefix}_MODEL", "") or self._get_global_model(provider)
        temperature = getattr(self, f"{prefix}_TEMPERATURE", 0.0) or self.DEFAULT_TEMPERATURE
        max_tokens = getattr(self, f"{prefix}_MAX_TOKENS", 0) or self.DEFAULT_MAX_TOKENS

        config = ModelDomainConfig(
            provider=provider,
            api_endpoint=api_endpoint,
            api_key=api_key,
            model=model,
            temperature=temperature,
            max_tokens=max_tokens,
        )

        logger.debug("领域 [%s] 模型配置: provider=%s, model=%s", domain, config.provider, config.model)
        return config

    def _detect_global_provider(self) -> str:
        """自动检测全局配置了哪个 provider"""
        if self.ANTHROPIC_API_KEY:
            return "anthropic"
        if self.OPENAI_API_KEY:
            return "openai"
        if self.CUSTOM_API_KEY:
            return "custom"
        return "anthropic"  # 默认

    def _get_global_key(self, provider: str) -> str:
        """根据 provider 返回对应的全局 API Key"""
        return {
            "anthropic": self.ANTHROPIC_API_KEY,
            "openai": self.OPENAI_API_KEY,
            "custom": self.CUSTOM_API_KEY,
        }.get(provider, "")

    def _get_global_model(self, provider: str) -> str:
        """根据 provider 返回对应的全局模型名"""
        return {
            "anthropic": self.ANTHROPIC_MODEL,
            "openai": self.OPENAI_MODEL,
            "custom": self.CUSTOM_MODEL_NAME,
        }.get(provider, "")

    def _build_fallback_config(self) -> ModelDomainConfig:
        """构建全局 fallback 配置"""
        provider = self._detect_global_provider()
        return ModelDomainConfig(
            provider=provider,
            api_key=self._get_global_key(provider),
            model=self._get_global_model(provider),
            temperature=self.DEFAULT_TEMPERATURE,
            max_tokens=self.DEFAULT_MAX_TOKENS,
        )

    def get_all_domain_configs_summary(self) -> dict:
        """返回所有领域的配置摘要（不含敏感信息），供前端展示"""
        domains = ["copywriting", "podcast", "video", "image", "llm"]
        result = {}
        for domain in domains:
            cfg = self.get_domain_config(domain)
            result[domain] = {
                "provider": cfg.provider,
                "model": cfg.model,
                "temperature": cfg.temperature,
                "max_tokens": cfg.max_tokens,
                "has_key": bool(cfg.api_key),
                "has_endpoint": bool(cfg.api_endpoint),
            }
        return result


    def _load_user_config(self):
        """从专用配置文件夹加载用户自定义模型设置"""
        # 尝试多个可能路径加载用户配置
        # 优先加载项目根目录（前端保存时的写入位置），再 fallback 到 backend 子目录
        base_dir = os.getcwd()
        possible_paths = [
            os.path.join(base_dir, "..", "user_config", "models.json"),
            os.path.join(base_dir, "user_config", "models.json"),
        ]
        
        for config_path in possible_paths:
            if os.path.exists(config_path):
                try:
                    with open(config_path, "r", encoding="utf-8") as f:
                        data = json.load(f)
                        updated_count = 0
                        for k, v in data.items():
                            if hasattr(self, k):
                                try:
                                    # 根据字段类型进行转换
                                    current_val = getattr(self, k)
                                    if isinstance(current_val, float):
                                        setattr(self, k, float(v)) # type: ignore
                                    elif isinstance(current_val, int):
                                        setattr(self, k, int(v)) # type: ignore
                                    else:
                                        setattr(self, k, v)
                                    updated_count += 1
                                except (ValueError, TypeError):
                                    logger.warning("配置文件字段 %s 类型转换失败，已跳过", k)
                        logger.info("已从 %s 成功加载 %d 项持久化配置", config_path, updated_count)
                    return # 加载成功一个即停止
                except Exception as e:
                    logger.error("加载配置文件 %s 出错: %s", config_path, str(e))

settings = Settings()
# 初始化后立即尝试加载持久化配置
settings._load_user_config()
