"""
全局日志配置模块

设计思路：
- 控制台：彩色格式化输出，开发时直观可读
- 文件：按天轮转 TimedRotatingFileHandler，保留 30 天，生产环境可追溯
- 第三方库降噪：httpx / uvicorn.access 等设为 WARNING 级别
- 日志级别通过 LOG_LEVEL 环境变量灵活控制
"""
import os
import sys
import logging
from logging.handlers import TimedRotatingFileHandler
from pathlib import Path


# ─── 自定义格式化器：带颜色的控制台输出 ───
class ColoredFormatter(logging.Formatter):
    """为不同日志级别添加 ANSI 颜色码"""

    COLORS = {
        logging.DEBUG:    "\033[36m",   # 青色
        logging.INFO:     "\033[32m",   # 绿色
        logging.WARNING:  "\033[33m",   # 黄色
        logging.ERROR:    "\033[31m",   # 红色
        logging.CRITICAL: "\033[1;31m", # 加粗红色
    }
    RESET = "\033[0m"

    def format(self, record: logging.LogRecord) -> str:
        color = self.COLORS.get(record.levelno, self.RESET)
        record.levelname = f"{color}{record.levelname:<8}{self.RESET}"
        return super().format(record)


def setup_logging() -> None:
    """初始化全局日志系统，应在应用启动时调用一次"""

    log_level_str = os.getenv("LOG_LEVEL", "INFO").upper()
    log_level = getattr(logging, log_level_str, logging.INFO)

    # ─── 日志目录 ───
    # 如果运行在容器内（存在 /app/debug），则存入该目录；否则存在项目根目录下的 debug/logs
    container_debug = Path("/app/debug")
    if container_debug.exists():
        log_dir = container_debug / "logs"
    else:
        # 假设当前文件在 backend/app 下，向上两层找到项目根目录
        log_dir = Path(__file__).resolve().parent.parent.parent / "debug" / "logs"

    log_dir.mkdir(parents=True, exist_ok=True)
    log_file = log_dir / "app.log"

    # ─── 根 Logger ───
    root_logger = logging.getLogger()
    root_logger.setLevel(log_level)

    # 清除已有 handlers（避免重复初始化）
    root_logger.handlers.clear()

    # ─── 控制台 Handler ───
    console_handler = logging.StreamHandler(sys.stdout)
    console_handler.setLevel(log_level)
    console_fmt = ColoredFormatter(
        fmt="%(asctime)s │ %(levelname)s │ %(name)-28s │ %(message)s",
        datefmt="%H:%M:%S",
    )
    console_handler.setFormatter(console_fmt)
    root_logger.addHandler(console_handler)

    # ─── 文件 Handler（按天轮转，保留 30 天）───
    file_handler = TimedRotatingFileHandler(
        filename=str(log_file),
        when="midnight",
        interval=1,
        backupCount=30,
        encoding="utf-8",
    )
    file_handler.setLevel(log_level)
    file_fmt = logging.Formatter(
        fmt="%(asctime)s | %(levelname)-8s | %(name)s | %(funcName)s:%(lineno)d | %(message)s",
        datefmt="%Y-%m-%d %H:%M:%S",
    )
    file_handler.setFormatter(file_fmt)
    root_logger.addHandler(file_handler)

    # ─── 第三方库降噪 ───
    for noisy_logger in ("httpx", "httpcore", "uvicorn.access", "watchfiles"):
        logging.getLogger(noisy_logger).setLevel(logging.WARNING)

    # ─── 启动确认 ───
    logger = logging.getLogger("app.logging_config")
    logger.info("日志系统已初始化 [级别=%s, 文件=%s, 轮转=每天/保留30天]", log_level_str, log_file)
