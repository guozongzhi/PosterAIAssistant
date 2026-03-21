FROM golang:1.24-alpine AS builder

WORKDIR /app

# 优化依赖镜像下载
ENV GOPROXY=https://goproxy.cn,direct

COPY go.mod go.sum ./
RUN go mod download

COPY . .

# 构建无头二进制文件以适应 Alpine 小镜像
RUN CGO_ENABLED=0 GOOS=linux go build -ldflags="-w -s" -o mcp_server main.go

FROM alpine:latest

WORKDIR /app
COPY --from=builder /app/mcp_server .

# 挂载数据卷和日志卷
VOLUME ["/app/data"]

EXPOSE 18060

# 启动 MCP 服务
CMD ["./mcp_server"]
