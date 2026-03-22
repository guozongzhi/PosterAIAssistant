#!/usr/bin/env bash

# 获取脚本所在目录的绝对路径
PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "${PROJECT_DIR}" || exit 1

echo "======================================"
echo "🚀 开始一键启动 Poster AI 服务 (Docker 集群模式)"
echo "======================================"

if ! command -v docker &> /dev/null; then
    echo -e "❌ 错误：检测到您当前环境未安装 Docker 或 Docker 命令行不可用。"
    echo -e "💡 请先启动 Docker Desktop。"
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
