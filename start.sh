#!/usr/bin/env bash

# 获取脚本所在目录的绝对路径
PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "${PROJECT_DIR}" || exit 1

echo "======================================"
echo "🚀 开始启动 Poster AI 服务 (✨ 当前模式: 非 Docker 原生本地运行 ✨)"
echo "💡 提示: 系统已完全剥离所有 Docker 依赖，直接由本地承载引擎底层交互。"
echo "======================================"

# 检查并激活虚拟环境
if [ -d ".venv" ]; then
    echo "🐍 激活虚拟环境 .venv"
    source .venv/bin/activate
else
    echo "⚠️ 未发现 .venv 虚拟环境，将使用全局 Python 环境。"
fi

# 完全解除 Docker 控制绑定，使用本机 127.0.0.1 通信链路
export XHS_MCP_URL="http://127.0.0.1:18060/mcp"
export REDIS_URL="redis://127.0.0.1:6379/0"
export CELERY_BROKER_URL="redis://127.0.0.1:6379/1"
export CELERY_RESULT_BACKEND="redis://127.0.0.1:6379/2"

# Chrome CDP 可达性探针
if ! curl -s --connect-timeout 2 http://127.0.0.1:9222/json/version > /dev/null 2>&1; then
    echo ""
    echo "⚠️ 警告: 未检测到运行中的 Chrome 调试实例 (端口 9222)。"
    echo "💡 灵感提取、搜索、发布等 CDP 引擎可能需要先执行以下命令唤起 Chrome："
    echo ""
    echo '   /Applications/Google\ Chrome.app/Contents/MacOS/Google\ Chrome \'
    echo '     --remote-debugging-port=9222 \'
    echo '     --remote-debugging-address=0.0.0.0 \'
    echo '     --user-data-dir="$HOME/.config/chrome-debug-profile"'
    echo ""
else
    echo "✅ Chrome CDP 端口 9222 已成功挂载通信"
fi

echo -e "🔨 启动本地微服务群...\n"

# Redis 托管
if ! command -v redis-server &> /dev/null; then
    echo "⚠️ 警告: 未检测到本地 redis-server。Celery 任务体系将无法正常拉起。"
    echo "💡 建议使用: brew install redis 进行安装。"
else
    echo "🗄️ 启动 Redis 数据持久化守护进程..."
    redis-server --daemonize yes
fi

# Python 依赖基线对齐
if [ -f "backend/requirements.txt" ]; then
    echo "📦 校验 Python 后端环境库依赖..."
    pip install -r backend/requirements.txt > /dev/null 2>&1
fi

# 后端 FastAPI 控制层
echo "⚙️ 启动后端 FastAPI (8000端口) 开发版..."
(cd backend && python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload) &
BACK_PID=$!

sleep 1

# Celery 任务列队
if [ -f "backend/app/tasks/celery_app.py" ]; then
    if nc -z localhost 6379 2>/dev/null; then
        echo "⚙️ 启动 Celery Worker 异步消费流..."
        (cd backend && python -m celery -A app.tasks.celery_app worker -l info --pool=solo) &
        CELERY_PID=$!
    else
        echo "⚠️ 本地 Redis 未启动，Celery Worker 已主动隔离以避免由于连接池持续重试造成的日志阻塞。"
        CELERY_PID=""
    fi
else
    echo "⚠️ 系统核心架构未扫描到 Celery 配置，已跳过异步队列挂载。"
    CELERY_PID=""
fi

# 前端展现层
echo "🌐 启动前端 Next.js 面板 (3000端口)..."
(cd frontend && npm install > /dev/null 2>&1 && npm run dev) &
FRONT_PID=$!

# MCP 隔离中间件
echo "🔧 启动专属 MCP 执行组件架构 (18060端口)..."
if [ -f "skills/mcp_server.py" ]; then
    (cd skills && python -m uvicorn mcp_server:app --host 127.0.0.1 --port 18060) &
fi
MCP_PID=$!

echo -e "\n✅ 本地集群各个子进程已成功拉起并在后台运行监控中！"
echo "--------------------------------------"
echo "🌐 前端管控页：http://localhost:3000"
echo "⚙️ 后端 API  ：http://localhost:8000/docs"
echo "⚠️ 后续一切 Chrome 网页弹窗/接管都会直接使用您的 Mac 宿主机渲染展示！"
echo "--------------------------------------"
echo "💡 按下 [Ctrl+C] 将截断所有异步管线，并平滑关闭后端系统栈。"
echo "======================================"

trap 'echo -e "\n🛑 系统接收到终止中断（SIGINT），正在安全关闭下放微服务..."; kill $FRONT_PID $BACK_PID $MCP_PID $CELERY_PID 2>/dev/null; if command -v redis-cli &> /dev/null; then redis-cli shutdown 2>/dev/null; fi; echo "👋 服务退出清理完毕。"; exit 0' INT TERM

wait
