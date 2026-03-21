FROM node:20-alpine AS builder

WORKDIR /app
COPY package.json package-lock.json ./
# 安装依赖
RUN npm ci

COPY . .
# 禁用遥测
ENV NEXT_TELEMETRY_DISABLED 1

# 构建前端 (注意可能需要注入后端 baseUrl 到环境变量)
RUN npm run build

FROM node:20-alpine AS runner

WORKDIR /app
ENV NODE_ENV production
ENV NEXT_TELEMETRY_DISABLED 1

COPY --from=builder /app/next.config.mjs ./
COPY --from=builder /app/public ./public
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static

EXPOSE 3000

CMD ["node", "server.js"]
