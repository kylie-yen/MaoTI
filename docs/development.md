# 前端架构与开发

面向要改这个项目的人。关于题库字段本身，看 [data-format.md](data-format.md)；关于部署，看 [deployment.md](deployment.md)。

## 技术选型

| 用途 | 选型 | 为什么 |
| --- | --- | --- |
| 框架 | Vue 3 + `<script setup>` | 只有三个视图、一份共享状态，组件化够用 |
| 状态 | `composables/useQuiz.ts` 里的几个 `ref` | 状态只有一个消费者（`App.vue`），引 Pinia 是过度设计 |
| 路由 | 无 | 三个视图在同一个 `/` 上靠 `ref` 切换，不需要 URL 参与 |
| 校验 | zod | `data.json` 是手改的，需要在运行时挡住字段写错 |
| 样式 | 单个全局 `main.css` | 全部组件都没有 `<style>` 块，样式集中一处 |

没有 UI 框架、没有 Tailwind、没有测试框架。

## 数据流

整个应用只有一条主链路，所有状态都在 `useQuiz()` 内部：

```text
                  public/data.json
                        │  fetch("./data.json", { cache: "no-store" })
                        ▼
   useQuiz.load() ──► parseQuizData()  ← src/lib/schema.ts
                        │  zod 校验，失败抛错 → loadError
                        ▼
              data: QuizData | null
                        │
        ┌───────────────┼────────────────┐
        ▼               ▼                ▼
   dimensions       questions        archetypes
        │               │                │
        │        currentQuestion         │
        │        (按 index 取)           │
        │               │                │
        │      用户点选 option            │
        │               ▼                │
        └──────► totals: Totals ◄────────┘
                  (六维得分表)            │
                        │                │
                        ▼                ▼
              computeMatches() ← 曼哈顿距离，升序
                        │
                        ▼
              matches[0] 主类型 / matches[1] 次类型
```

关键点：

- **`data` 用 `shallowRef`**，因为 `QuizData` 是只读的整块数据，不需要深层响应式。
- **`totals` 用 `ref`**，因为 `applyOption` 每次都返回新对象整体替换。
- `dimensions` / `questions` / `archetypes` 都是 `computed`，从 `data` 里取，空数据时返回 `[]`。
- 匹配结果是 `computed`：`totals` 一变，`matches` 自动重算。

## 视图状态机

`view` 是一个 `ref<ViewName>`，取值 `"home" | "question" | "result"`：

```text
        ┌────────────────────────────────┐
        │                                │
     [home] ──start──► [question] ──choose(最后一题)──► [result]
        ▲                  │                            │  │
        │                  │                            │  └─restart─┐
        └──────quit────────┘                            │            │
        │                                               │            │
        └──────────────────home─────────────────────────┘            │
                                                                     │
        [question] ◄───────────────────────────────────────────────┘
```

对应 `useQuiz.ts` 里的四个动作：

| 动作 | 做的事 |
| --- | --- |
| `load()` | 拉取并校验题库。`onMounted` 时调一次（在 `App.vue` 里） |
| `start()` | `index = 0`、`totals` 重置为零分表、`view = "question"`。首页的「开始测试」和结果页的「再测一次」都调它 |
| `choose(option)` | 把选项分数累进 `totals`；最后一题则 `hasResult = true` 且 `view = "result"`，否则 `index += 1` |
| `goHome()` | `view = "home"` |

每次切换视图都会调 `scrollToTop()`（`window.scrollTo` 平滑滚回顶部）。

### 几个现状要知道

- **没有持久化**：刷新页面进度全丢，直接回到首页。没有 localStorage，也没有结果分享链接。
- **没有 URL 路由**：三个视图都在 `/` 下，所以刷新一定会回到首页。
- **`hasResult` 只置 `true` 从不复位**：一旦出过一次结果，之后每次回首页都会多出一个「再测一次」按钮，直到刷新页面。
- **答题不能回退**：`choose()` 只往前走，没有「上一题」。想重来只能退出或答完。

## 组件职责

```text
App.vue                        页头、页脚、skip-link、三视图切换
├─ HomeView.vue                :data :loading :load-error :status-text :has-result   @start
├─ QuestionView.vue            :question :index :total :dimensions :totals           @choose @quit
│  └─ ScoreList.vue            :dimensions :totals
└─ ResultView.vue              :primary :secondary :dimensions :totals
   │                           :disclaimer :secondary-label                         @restart @home
   └─ ScoreList.vue
```

| 组件 | 说明 |
| --- | --- |
| `HomeView` | 首页。标题/副标题跟着题库加载状态变——`data` 为空时标题是「你本来就是猫。」，加载中按钮文案是「正在叼来题目…」，失败是「读取失败」 |
| `QuestionView` | 答题页。左边是题面和选项，右边是「作答方式」提示 + 六维实时摘要 |
| `ResultView` | 结果页。插画、标题、标签、正文、分享句，下面是六维落点和次类型两块面板 |
| `ScoreList` | 六维得分表。答题页和结果页共用；每行显示「偏高 / 偏低 / 平衡」加带符号的数值 |

**组件之间不通信**，全部通过 `App.vue` 中转：子组件 `emit` 事件，`App.vue` 调 `useQuiz()` 的动作。没有 provide/inject，也没有全局 store。

### 渲染守卫

`App.vue` 的三个分支都带条件，防止空数据时渲染崩掉：

```vue
<QuestionView v-else-if="view === 'question' && currentQuestion" ... />
<ResultView   v-else-if="view === 'result'   && primaryMatch"    ... />
```

所以 `currentQuestion` 为 `null`、或匹配结果为空时，对应视图不会渲染——`view` 已经是 `"question"` 但题库没加载完的话，页面会停在空白处，而不是报错。这类情况正常流程走不到（首页的按钮在 `data` 为空时是 `disabled` 的）。

## 加东西怎么加

### 加一个视图

1. 在 `src/composables/useQuiz.ts` 的 `ViewName` 里加一个名字。
2. 在 `useQuiz()` 里加一个切过去的动作和需要的 `computed`。
3. 在 `App.vue` 里加一个 `v-else-if` 分支，把状态和事件接上。
4. 组件本身放 `src/components/`。

### 改外观

样式**只有一处**：`src/styles/main.css`（约 166 行）。组件里没有任何 `<style>` 块，也没有 CSS Module——类名是 BEM 风格（`.result-view`、`.result-panel`、`.score-item`）。

改样式时注意组件模板里的类名是硬编码的，改 CSS 不会影响逻辑，但删类名会让对应的 DOM 失去样式。

### 改题库相关逻辑

计分和匹配在 `src/lib/scoring.ts`，只有三个纯函数，没有副作用，改动很安全：

- `createTotals()` — 零分表
- `applyOption()` — 累加单个选项
- `computeMatches()` — 曼哈顿距离排序

想换匹配算法（比如改成欧氏距离、或者给某些维度加权）只需要改 `computeMatches()` 里那个 `reduce`，其余代码不用动。

### 改字段校验

`src/lib/schema.ts` 里的 zod schema 是**单一事实来源**——TS 类型全部由它推导：

```ts
export type QuizData = z.infer<typeof quizDataSchema>;
```

所以加字段的姿势是：先改 schema，类型自动跟着变；`quizDataSchema` 里 `.default()` 的字段（如 `tags`、`show_secondary_type`）解析后一定有值，用的时候不用再判 `undefined`。

> 注意 zod 默认**丢弃** schema 里没声明的键。`data.json` 里写了但 schema 没写的字段（比如 `dimensions[].high_label`）前端是拿不到的，详见 [data-format.md](data-format.md#已知的不一致)。

## 无障碍与细节

现有实现里已经处理的部分，改模板时别破坏：

- `App.vue` 顶部的 `.skip-link` 跳到 `#main-content`，`<main>` 带 `tabindex="-1"`。
- 首页加载状态用 `aria-live="polite"`，错误用 `role="alert"`。
- 答题进度条带 `role="progressbar"` 和 `aria-valuenow/min/max`。
- 结果页和答题页用 `aria-labelledby` 指向各自的 `<h1>`/`<h2>`。
- 插画的 `alt` 是「{{cat_type}}原型插画：{{name}}」。
- 选项是原生 `<button>`，键盘可直接操作。

## 本地开发提示

- **别用 `file://` 打开 `index.html`**：`fetch("./data.json")` 会被拦，首页直接进错误态。用 `npm run dev`。
- `vite.config.ts` 里 `base: "./"` 是为了让构建产物能放在任意子路径下，改部署路径不用动配置。
- `server.host: true` 已开启，同一局域网可以用手机开 `http://<你的内网IP>:5173` 做真机检查。
- 改完跑一下 `npm run typecheck`（`build` 本来就会先跑它），项目开了 `strict` 和 `noUnusedLocals`，未使用的变量会直接报错。
