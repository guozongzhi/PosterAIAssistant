#!/usr/bin/env bash

# 获取脚本所在目录的绝对路径
PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "${PROJECT_DIR}" || exit 1

MODE="docker"

for arg in "$@"; do
    if [ "$arg" == "--local" ]; then
        MODE="local"
    fi
done

echo "======================================"
if [ "$MODE" == "docker" ]; then
    echo "🚀 开始启动 Poster AI 服务 (✨ 当前模式: Docker 容器集群 ✨)"
    echo "💡 提示: 如果想在本地裸机（非 Docker）环境中运行，请执行 ./start.sh --local"
    echo "======================================"

    if ! command -v docker &> /dev/null; then
        echo -e "❌ 错误：检测到您当前环境未安装 Docker 或 Docker 命令行不可用。"
        echo -e "💡 请先启动 Docker Desktop，或者直接使用本地原生模式启动: ./start.sh --local"
        exit 1
    fi

    echo -e "🐳 正在构建镜像并启动包含前后端、Redis、Celery和MCP的完整集群..."
    echo -e "⏳ (首次构建可能需要几分钟，请耐心等待)\n"

    # 构建并后台启动服务
    docker-compose up --build -d

    if [ $? -ne 0 ]; then
        echo -e "\n❌ Docker 容器拉起失败，请检查相关报错信息。"
        exit 1
    fi

    echo -e "\n✅ Docker 集群已成功拉起运行！"
    echo "--------------------------------------"
    echo "🌐 前端页面：http://localhost:3000"
    echo "⚙️ 后端服务：http://localhost:8000"
    echo "🔧 API 文档：http://localhost:8000/docs"
    echo "--------------------------------------"
    echo -e "📜 正在追踪容器运行日志..."
    echo "💡 提示：按 [Ctrl+C] 可结束查看日志，并自动安全关闭容器生态。"
    echo "======================================"

    trap 'echo -e "\n🛑 接收到退出信号，正在安全关闭并移除容器..."; cd "${PROJECT_DIR}" && docker-compose down; echo -e "👋 Docker 容器已安全清理！"; exit 0' INT TERM

    # 阻塞并追踪日志
    docker-compose logs -f
else
    echo "🚀 开始启动 Poster AI 服务 (✨ 当前模式: 非 Docker 原生本地运行 ✨)"
    echo "💡 提示: 如果想在 Docker 容器编排环境中运行，请直接执行 ./start.sh"
    echo "======================================"
    
    # 检查并激活虚拟环境
    if [ -d ".venv" ]; then
        echo "🐍 激活虚拟环境 .venv"
        source .venv/bin/activate
    else
        echo "⚠️ 未发现 .venv 虚拟环境，将使用全局 Python 环境。"
    fi

    # 强制注入 Localhost 环境变量覆盖 .env 设定的容器环境
    export XHS_MCP_URL="http://127.0.0.1:18060/mcp"
    export REDIS_URL="redis://127.0.0.1:6379/0"
    export CELERY_BROKER_URL="redis://127.0.0.1:6379/1"
    export CELERY_RESULT_BACKEND="redis://127.0.0.1:6379/2"

    # Chrome CDP 可达性预检
    if ! curl -s --connect-timeout 2 http://127.0.0.1:9222/json/version > /dev/null 2>&1; then
        echo ""
        echo "⚠️ 警告: 未检测到运行中的 Chrome 调试实例 (端口 9222)。"
        echo "💡 灵感发现、搜索、发布等功能需要 Chrome 以远程调试模式运行。"
        echo "   请执行以下命令启动 Chrome："
        echo ""
        echo '   /Applications/Google\ Chrome.app/Contents/MacOS/Google\ Chrome \'
        echo '     --remote-debugging-port=9222 \'
        echo '     --remote-debugging-address=0.0.0.0 \'
        echo '     --user-data-dir="$HOME/.config/chrome-debug-profile"'
        echo ""
        echo "   ⚠️ Docker 模式下必须使用 --remote-debugging-address=0.0.0.0"
        echo ""
    else
        echo "✅ Chrome CDP 端口 9222 可达"
    fi

    echo -e "🔨 启动各服务...\n"

    # Redis 检测并启动
    if ! command -v redis-server &> /dev/null; then
        echo "⚠️ 警告: 未检测到本地 redis-server。Celery 任务和后端部分功能可能异常。"
        echo "💡 建议使用: brew install redis 进行安装。"
    else
        echo "🗄️ 启动 Redis 守护进程..."
        redis-server --daemonize yes
    fi

    # 确保依赖已安装
    if [ -f "backend/requirements.txt" ]; then
        echo "📦 安装 Python 依赖..."
        pip install -r backend/requirements.txt > /dev/null 2>&1
    fi

    # 后端
    echo "⚙️ 启动后端 FastAPI (8000端口)..."
    (cd backend && uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload) &
    BACK_PID=$!

    sleep 1

    # Celery (如有)
    echo "⚙️ 启动 Celery Worker..."
    (cd backend && celery -A app.tasks.celery_app worker --loglevel=info) &
    CELERY_PID=$!

    # 前端 (跳过冗长的 npm install 输出，直接后台跑)
    echo "🌐 启动前端 Next.js (3000端口)..."
    (cd frontend && npm install > /dev/null 2>&1 && npm run dev) &
    FRONT_PID=$!

    # MCP服务
    echo "🔧 启动 MCP 微服务..."
    # 根据 docker-compose.yml, mcp 服务启动目前需要挂载 skills
    if [ -d "tmp_xiaohongshu_mcp" ]; then
        (cd tmp_xiaohongshu_mcp && ./xiaohongshu-mcp-darwin-arm64) &
    elif [ -f "skills/mcp_server.py" ]; then
        (cd skills && uvicorn mcp_server:app --host 0.0.0.0 --port 18060) &
    fi
    MCP_PID=$!

    echo -e "\n✅ 本地集群各个子进程已成功拉起运行！"
    echo "--------------------------------------"
    echo "🌐 前端页面：http://localhost:3000"
    echo "⚙️ 后端服务：http://localhost:8000"
    echo "🔧 API 文档：http://localhost:8000/docs"
    echo "--------------------------------------"
    echo "💡 提示：按 [Ctrl+C] 结束运行并自动退出所有启动的子进程及服务。"
    echo "======================================"

    trap 'echo -e "\n🛑 接收到退出信号，正在安全关闭本地服务..."; kill $FRONT_PID $BACK_PID $MCP_PID $CELERY_PID 2>/dev/null; if command -v redis-cli &> /dev/null; then redis-cli shutdown 2>/dev/null; fi; echo "👋 本地服务已退出！"; exit 0' INT TERM

    wait
fi
