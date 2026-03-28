FROM python:3.12-slim-bookworm

# 配置时区
ENV TZ=Asia/Shanghai
RUN ln -snf /usr/share/zoneinfo/$TZ /etc/localtime && echo $TZ > /etc/timezone

# 设置环境变量，确保 Python 脚本日志实时打印并且支持 UTF-8
ENV PYTHONUNBUFFERED=1
ENV PYTHONUTF8=1
# 将 accounts.json 和 chrome-profile 持久化写到外挂配置目录（现已代码内独立，不强制依赖 HOME 变量）
ENV HOME=/root

WORKDIR /app

# 换国内源加速 apt-get (如果遇到网络问题可取消注释下面两行)
# RUN sed -i 's/deb.debian.org/mirrors.aliyun.com/g' /etc/apt/sources.list.d/debian.sources
# RUN sed -i 's/security.debian.org/mirrors.aliyun.com\/debian-security/g' /etc/apt/sources.list.d/debian.sources

# 安装必要的系统库、中文字体以及 Chromium
RUN apt-get update --fix-missing || apt-get update --fix-missing
RUN apt-get install -y --fix-missing --no-install-recommends \
    chromium \
    fonts-liberation \
    fonts-noto-cjk \
    libasound2 \
    libatk-bridge2.0-0 \
    libatk1.0-0 \
    libcups2 \
    libdbus-1-3 \
    libgbm1 \
    libgtk-3-0 \
    libnspr4 \
    libnss3 \
    libx11-xcb1 \
    libxcomposite1 \
    libxdamage1 \
    libxrandr2 \
    xdg-utils \
    && rm -rf /var/lib/apt/lists/*

# 安装轻量级包管理器 uv
RUN pip install uv

# 拷贝依赖配置
COPY pyproject.toml .

# 同步依赖 (排除开发包即可, 如果没有 lock 会自动 install)
RUN uv sync --no-dev

# FastAPI 及 web 库配置入环境
RUN uv add fastapi uvicorn pydantic

# 拷贝全量代码
COPY . /app

EXPOSE 18060

# 启动包裹的 mcp server
CMD ["uv", "run", "python", "mcp_server.py"]
