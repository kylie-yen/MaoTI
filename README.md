# MaoTI

miao~
一觉醒来，你真的变成了小猫咪！

猛猛吸自己两口之余，来看看你是哪种类型的小猫吧~

---

MaoTI 是一个纯前端的「猫格」娱乐测试：24 道题，6 个维度，12 个猫格原型。
用户按直觉选完，前端把每个选项的加减分累加成一张六维得分表，再与 12 个原型逐一比距离，最接近的那个就是结果。

**题库和原型全部来自运行时的 `public/data.json`，不打包进 JS。** 改题、加原型、调数值都不需要重新构建前端。

## 技术栈

| 用途 | 选型                                          |
| ---- | --------------------------------------------- |
| 框架 | Vue 3（`<script setup>` + Composition API） |
| 语言 | TypeScript（`strict`）                      |
| 构建 | Vite 6                                        |
| 校验 | zod 3（对`data.json` 做运行时校验）         |
| 部署 | Docker 多阶段构建 + nginx                     |

没有路由库、没有状态管理库、没有 UI 框架——三个视图由一个 `ref` 切换就够了。

## 快速开始

要求 Node 20+（Docker 镜像用的是 `node:20-alpine`）。

```bash
npm install
npm run dev        # http://localhost:5173，局域网内可用同一 WiFi 下的 IP 访问
```

其它脚本：

```bash
npm run typecheck  # vue-tsc --noEmit，只做类型检查
npm run build      # 先 typecheck，再产出 dist/
npm run preview    # 本地预览 dist/ 的构建结果
```

> **别直接双击 `index.html` 打开。** 页面启动时会 `fetch("./data.json")`，`file://` 协议下会被浏览器的同源策略拦掉，首页会显示「题库加载失败」。请用 `npm run dev` 或部署后的地址访问。

## 目录结构

```text
MaoTI/
├─ index.html                  # Vite 入口，<title> 和 meta description 在这里
├─ vite.config.ts              # base:"./"、@ → src 别名、dev server（host:true）
├─ tsconfig.json               # strict + noUnusedLocals，@/* → src/*
├─ public/
│  └─ data.json                # 题库 + 猫格原型，运行时 fetch，换题库不用重新构建
├─ src/
│  ├─ main.ts                  # createApp + 挂载 #app
│  ├─ App.vue                  # 页头/页脚 + 三个视图之间的切换
│  ├─ components/
│  │  ├─ HomeView.vue          # 首页：开始测试、题库加载状态
│  │  ├─ QuestionView.vue      # 答题页：进度条、选项、六维实时摘要
│  │  ├─ ResultView.vue        # 结果页：插画、描述、标签、次类型、分享句
│  │  └─ ScoreList.vue         # 六维得分列表（答题页和结果页共用）
│  ├─ composables/
│  │  └─ useQuiz.ts            # 全部流程状态：加载 → 答题 → 计分 → 匹配
│  ├─ lib/
│  │  ├─ schema.ts             # zod schema + 从 data.json 推导出的 TS 类型
│  │  └─ scoring.ts            # 累加选项分数、曼哈顿距离匹配
│  └─ styles/main.css          # 全站样式，单文件
├─ design/                     # 12 张猫格插画，结果页按原型 id 匹配文件名
├─ deploy/                     # Dockerfile / docker-compose.yml / nginx.conf
└─ dist/                       # 构建产物（已 gitignore）
```

## 文档

| 文档                                      | 内容                                                        |
| ----------------------------------------- | ----------------------------------------------------------- |
| [docs/data-format.md](docs/data-format.md) | `data.json` 字段逐个说明、计分与匹配算法、怎么加题/加猫格 |
| [docs/development.md](docs/development.md) | 前端架构、数据流、视图状态机、改样式和加组件                |
| [docs/deployment.md](docs/deployment.md)   | 本地构建、Docker 部署、nginx 缓存策略、题库热更新、排障     |

## 免责声明

本测试仅供娱乐，不具备专业心理测评效力。结果偏向猫格气质映射，请勿用于严肃判断自己或他人。
