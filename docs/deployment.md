# 部署

这个项目构建出来是一坨纯静态文件（`dist/`），所以部署本身很简单。真正需要知道的是**题库怎么热更新**，以及**什么时候必须重建镜像**。

## 需要什么

- Node 20+（本地构建用）
- Docker + Docker Compose（服务器上）
- 一个能被访问到的端口。仓库里默认用 **8080**——因为宿主机的 80 已经被另一个容器（`front-demo`）占了

## 一、本地构建

```bash
npm ci
npm run build     # 先 vue-tsc --noEmit 类型检查，再 vite build
npm run preview   # 本地起个静态服务器验证产物
```

产物在 `dist/`：`index.html`、`assets/`（JS/CSS/12 张插画）、`data.json`。

> `vite.config.ts` 里 `base: "./"`，所以产物内的引用都是相对路径，**放在任意子路径下都能跑**，不用改配置。

## 二、Docker 部署

`deploy/Dockerfile` 是多阶段构建：

```text
阶段 1  node:20-alpine
        COPY package.json package-lock.json → npm ci     ← 单独一层，依赖没变就命中缓存
        COPY . . → npm run build                         ← 产出 /app/dist

阶段 2  nginx:1.27-alpine
        COPY deploy/nginx.conf → /etc/nginx/conf.d/default.conf
        COPY --from=build /app/dist → /usr/share/nginx/html
        EXPOSE 80
```

**构建上下文是仓库根目录**（`dockerfile: deploy/Dockerfile`、`context: ..`），所以 `deploy/` 下的 compose 文件必须**在 `deploy/` 目录里执行**：

```bash
cd deploy
docker compose up -d --build      # 构建并后台启动
docker compose ps                 # 看健康状态
docker compose logs -f maoti      # 跟日志
docker compose down               # 停掉
```

访问：`http://<服务器公网IP>:8080`

`docker-compose.yml` 里两个值得注意的配置：

```yaml
ports:
  - "8080:80"                     # 宿主机 8080 → 容器 80

volumes:
  - ../public:/usr/share/nginx/html/mnt:ro    # 题库热更新，见下
```

### 验证部署

```bash
# 容器健康（healthcheck 每 30s 打一次 /data.json）
docker compose ps

# 直接问 nginx 要题库，应该返回 JSON
curl -s http://127.0.0.1:8080/data.json | head -c 200

# 确认响应头里的缓存策略生效
curl -sI http://127.0.0.1:8080/data.json | grep -i cache-control   # no-store
curl -sI http://127.0.0.1:8080/index.html | grep -i cache-control  # no-cache
```

## 三、nginx 的缓存策略

`deploy/nginx.conf` 里针对三类资源做了不同处理，改的时候别弄混：

| 路径 | 策略 | 原因 |
| --- | --- | --- |
| `/assets/*` | `expires 1y` + 关访问日志 | 文件名带内容 hash，内容变了文件名就变，可以放心长缓存 |
| `/index.html` | `Cache-Control: no-cache` | 发版后用户必须拿到新的 asset 引用，否则会一直加载旧 JS |
| `/data.json` | `Cache-Control: no-store` | 题库要能改完立刻生效 |
| `/`（其它） | `try_files $uri $uri/ /index.html` | SPA 兜底 |

另外开了 gzip（level 5、最小 1024 字节），覆盖 `text/plain`、`text/css`、`application/javascript`、`application/json`、`image/svg+xml`。

> 注意 gzip 列表里**没有 `image/png`**，插画是不压缩直接发的——PNG 本来也已经压过了，压不动。

## 四、题库热更新（重点）

服务器上想改题库又不想重建镜像，靠的是这个卷挂载：

```yaml
- ../public:/usr/share/nginx/html/mnt:ro
```

配合 nginx 里的这段：

```nginx
location = /data.json {
    try_files /mnt/data.json /data.json =404;   # 优先读挂载进来的，没有就回退到镜像自带的
    add_header Cache-Control "no-store";
}
```

于是：

```bash
# 服务器上
git pull          # 改的是 public/data.json
# 完事，刷新浏览器就生效，不用 docker compose restart
```

想改回「只读镜像里自带的题库」，把 compose 里那两行 volumes 删掉重建即可。

### 为什么挂目录而不是挂单个文件

不是随意选择——**单文件 bind mount 会把 inode 绑死**。`git pull` 换掉 `public/data.json` 时，新内容写进的是一个新 inode，而容器里那个挂载点仍指向旧 inode，结果就是你以为更新了、刷新却是旧题库，而且没有任何报错。

挂整个目录就没这个问题：目录内的文件可以被自由替换，容器每次读到的都是当前文件。

## 五、什么时候必须重建

| 改了什么 | 要做什么 |
| --- | --- |
| `public/data.json`（题库、原型、文案） | 服务器 `git pull`，刷新浏览器。**不用重建** |
| `src/`（组件、逻辑、样式） | `cd deploy && docker compose up -d --build` |
| `index.html`、`vite.config.ts` | 同上，重建 |
| `deploy/nginx.conf` | 重建（配置文件是 `COPY` 进镜像的，不是挂载的） |
| `package.json` 依赖 | 重建（`npm ci` 只有在重建时才会跑） |

## 六、不用 Docker 的部署方式

产物是纯静态的，丢哪都能跑——Nginx、Caddy、GitHub Pages、对象存储都行。要满足两条：

1. 用 **HTTP(S) 访问**，不能是 `file://`。页面会 `fetch("./data.json")`，`file://` 下会被同源策略拦掉，首页直接显示「题库加载失败」。
2. `dist/` 里的 `data.json` 和 `index.html` 放在**同一层**（`index.html` 里取的是相对路径 `./data.json`）。

## 七、排障

| 现象 | 原因 / 处理 |
| --- | --- |
| `docker compose up` 报错找不到 Dockerfile | 没在 `deploy/` 目录下执行。构建上下文写的是 `..`，必须从 `deploy/` 里跑 |
| 端口被占用 / 起不来 | 改 `docker-compose.yml` 里的 `"8080:80"` 左边那个数字（比如 `"8090:80"`） |
| 页面报「题库加载失败」+ HTTP 404 | 卷挂载路径不对，或宿主机上 `public/` 目录不存在。检查 `../public` 是相对于 `deploy/` 解析的 |
| 页面报「题库加载失败」+ 提到 `file://` | 直接双击打开了 `index.html`，用 `npm run dev` 或部署后的地址访问 |
| 改了 `data.json` 但页面还是旧的 | 确认卷挂载在生效；`curl -sI .../data.json` 看 `Cache-Control` 是不是 `no-store` |
| 结果页没有插画 | `design/` 里的文件名没有以 `<原型id>_` 开头，详见 [data-format.md](data-format.md#插画怎么对应) |
| 容器 `unhealthy` | healthcheck 打的是 `http://127.0.0.1/data.json`，进容器 `wget -qO- http://127.0.0.1/data.json` 看实际返回什么 |

## 八、两个已知的构建体积问题

都不是 bug，但值得知道：

### 1. 38MB 的插画全量进包

`design/` 下有 12 张 PNG，每张约 3MB，**合计约 38MB**。`ResultView.vue` 用的是 eager glob：

```ts
import.meta.glob("../../design/*.png", { eager: true, import: "default", query: "?url" })
```

因为 `eager: true`，**12 张图全都会进 `dist/assets/`**，哪怕一次只显示一张。于是构建上下文、镜像层、用户下载量都是按 38MB 算的。

`.dockerignore` 里排掉了 `node_modules`、`dist`、`.git`、`designing`、`README.md` 等，但**没有排掉 `design/`**——因为构建确实需要它。

想优化的话有两个方向：

- **压图**：PNG 换成 WebP/AVIF，或者跑一遍压缩（`design/` 里的图是 3MB 级别的线稿，压缩空间通常很大）。
- **改懒加载**：把 `eager: true` 去掉改成动态 `import()`，结果页按需加载那一张。代价是结果页会多一次网络往返，需要加个 loading 态。

### 2. `docs/` 会进构建上下文

`.dockerignore` 里排了 `README.md`，但没排 `docs/`。文档是纯文本、体积可以忽略，不影响产物；在意的话往 `.dockerignore` 里加一行 `docs` 即可。
