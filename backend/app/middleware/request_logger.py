"""
HTTP 请求日志中间件

功能：
- 为每个请求生成唯一 X-Request-ID（便于跨服务追踪）
- 自动记录请求方法、路径、状态码、耗时
- 异常请求自动在日志中升级为 ERROR 级别
"""
import time
import uuid
import logging
from starlette.middleware.base import BaseHTTPMiddleware, RequestResponseEndpoint
from starlette.requests import Request
from starlette.responses import Response

logger = logging.getLogger("app.middleware.request")


class RequestLoggerMiddleware(BaseHTTPMiddleware):
    """FastAPI 请求日志与追踪中间件"""

    async def dispatch(self, request: Request, call_next: RequestResponseEndpoint) -> Response:
        # 生成或复用请求追踪 ID
        request_id = request.headers.get("x-request-id", str(uuid.uuid4())[:8])
        start_time = time.perf_counter()

        # 注入到请求 state 中，供下游 handler 使用
        request.state.request_id = request_id

        try:
            response = await call_next(request)
            duration_ms = (time.perf_counter() - start_time) * 1000

            # 状态码决定日志级别
            log_method = logger.warning if response.status_code >= 400 else logger.info
            log_method(
                "[%s] %s %s → %d (%.1fms)",
                request_id,
                request.method,
                request.url.path,
                response.status_code,
                duration_ms,
            )

            # 将追踪 ID 回写到响应头中
            response.headers["X-Request-ID"] = request_id
            return response

        except Exception as exc:
            duration_ms = (time.perf_counter() - start_time) * 1000
            logger.error(
                "[%s] %s %s → EXCEPTION (%.1fms): %s",
                request_id,
                request.method,
                request.url.path,
                duration_ms,
                str(exc),
                exc_info=True,
            )
            raise
