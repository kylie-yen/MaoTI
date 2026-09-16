# ---------- 构建阶段 ----------
FROM node:20-alpine AS build

WORKDIR /app

# 先只拷贝依赖清单，利用 Docker 层缓存：依赖没变就不会重新 npm ci
COPY package.json package-lock.json ./
RUN npm ci

# 再拷贝源码并构建
COPY . .
RUN npm run build

# ---------- 运行阶段 ----------
FROM nginx:1.27-alpine

COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
