# 题库格式与计分规则

`public/data.json` 是整个测试的唯一数据源。它不进 JS 打包，而是在页面启动时被 `fetch("./data.json")` 拉下来，经 [zod](https://zod.dev) 校验后直接驱动页面。

```text
public/data.json
   │  fetch (cache: "no-store")
   ▼
src/composables/useQuiz.ts  load()
   │  parseQuizData()       ← src/lib/schema.ts，校验失败直接抛错
   ▼
QuizData  ← dimensions / questions / archetypes / project / result_logic
```

所以**改题库不需要重新构建前端**：本地改完刷新浏览器即可，部署环境改完 `git pull` 也直接生效（见 [deployment.md](deployment.md)）。

## 顶层结构

```json
{
  "project":     { "...": "站名、简介、免责声明" },
  "dimensions":  [ "六个维度的定义" ],
  "archetypes":  [ "十二个猫格原型" ],
  "questions":   [ "二十四道题" ],
  "result_logic": { "...": "结果计算方式的说明" }
}
```

其中 `dimensions`、`archetypes`、`questions` 各自至少一项，少了会在校验阶段直接报错。

## `project`

站点级文案。除 `name` 外都可选。

| 字段 | 类型 | 用在哪 |
| --- | --- | --- |
| `name` | string，**必填** | 页头左侧的品牌名（`App.vue`） |
| `version` | string | 目前只作记录，未显示 |
| `language` | string | 目前只作记录，未显示 |
| `description` | string | 首页副标题；缺失时回退到「不是你像猫，是你本来就是猫。」 |
| `disclaimer` | string | 首页和结果页页脚的免责声明 |

## `dimensions`

每个维度是计分表的一列。

```json
{ "id": "TRU", "name": "信任建立速度", "high_label": "慢热观察", "low_label": "快速信任" }
```

| 字段 | 类型 | 用在哪 |
| --- | --- | --- |
| `id` | string，**必填** | **计分的键**。`questions[].options[].scores` 和 `archetypes[].scores` 都用它做键，`Totals` 表也用它。必须全局唯一。 |
| `name` | string，**必填** | 六维得分列表里显示的中文名（`ScoreList.vue`） |
| `high_label` / `low_label` | string | 正向/负向的中文描述。**前端目前不读**——见下方「已知的不一致」。 |

当前六个维度：`AFF` 亲近方式、`BND` 边界感、`TER` 领地意识、`RHY` 活动节律、`EMO` 情绪表达、`TRU` 信任建立速度。

新增维度时，`id` 会立刻参与距离计算，所以所有 `archetypes[].scores` 都得补上这个维度——缺了按 0 计（不是报错），会让新维度悄悄失效。

## `questions`

```json
{
  "id": "q01",
  "text": "当陌生的人类想摸你，你会：",
  "dimension_primary": "TRU",
  "dimension_secondary": "AFF",
  "options": [
    {
      "id": "A",
      "text": "先让他摸一下，觉得手法还行再决定要不要继续",
      "scores": { "TRU": 0, "AFF": 0, "BND": 0 }
    }
  ]
}
```

| 字段 | 类型 | 用在哪 |
| --- | --- | --- |
| `id` | string，**必填** | 目前只作记录（没有 URL/存档引用它） |
| `text` | string，**必填** | 题面，答题页的大标题 |
| `dimension_primary` | string，**必填** | ⚠️ **不参与计分**，只是给维护者看的标注 |
| `dimension_secondary` | string，**必填** | ⚠️ 同上 |
| `options` | array，**至少 2 项** | 选项列表，按书写顺序从上到下渲染 |

`options[]` 里每一项：

| 字段 | 类型 | 用在哪 |
| --- | --- | --- |
| `id` | string，**必填** | 选项左侧的字母标记（`A`/`B`/`C`/`D`） |
| `text` | string，**必填** | 选项正文 |
| `scores` | `{维度id: number}`，**必填** | 选中后加到总分上的增减值。**没出现的维度按 0 计**，所以可以只写关心的那几维 |

当前题库固定 4 个选项（A/B/C/D），但代码没有这个限制——2 个也行，5 个也行，样式会自动适配。

## `archetypes`

一个原型就是「六维得分表」上的一个目标点。

```json
{
  "id": "mao_01",
  "name": "喜欢深夜巡逻的狸花猫",
  "cat_type": "狸花猫",
  "tags": ["领地意识强", "慢热", "夜间活跃"],
  "share_text": "表面上你只是路过，实际上你已经巡逻三圈了。",
  "short_description": "你不急着靠近世界，但会把一切都看在眼里。",
  "full_description": "你白天看起来不太爱动，实际只是把精力留到了晚上。……",
  "scores": { "AFF": -1, "BND": 2, "TER": 2, "RHY": 2, "EMO": -1, "TRU": 2 }
}
```

| 字段 | 类型 | 用在哪 |
| --- | --- | --- |
| `id` | string，**必填** | **同时决定插画文件名**，见下方「插画怎么对应」 |
| `name` | string，**必填** | 结果页大标题：「你是 {{name}}」 |
| `cat_type` | string | 插画的 `alt` 文本；`short_description` 缺失时的兜底文案 |
| `tags` | string[] | 结果页标签，**最多显示前 3 个**（`tags.slice(0, 3)`），多写的不会显示 |
| `share_text` | string | 结果页底部引号里的那句分享文案；空则整块不渲染 |
| `short_description` | string | 结果页标题下的加粗一句；**次类型那块也优先用它** |
| `full_description` | string | 结果页正文段落 |
| `scores` | `{维度id: number}`，**必填** | 该原型在六维上的目标分。当前题库全部落在 -2 ~ 2 |

### 插画怎么对应

结果页的配图由 [ResultView.vue](../src/components/ResultView.vue) 用 Vite 的 glob 导入 `design/` 下所有 PNG，再用**文件名前缀**去匹配原型 id：

```ts
const resultImages = import.meta.glob("../../design/*.png", {
  eager: true, import: "default", query: "?url",
});

// 匹配规则：路径里包含 `/${id}_`
const key = Object.keys(resultImages).find((path) => path.includes(`/${id}_`));
```

也就是 `id` 为 `mao_01` 时，文件名必须以 **`mao_01_`** 开头——`mao_01_tabby_night_patrol.png` 能匹配，`mao1_tabby.png` 或 `tabby_mao_01.png` 都匹配不上。

匹配不到时不会报错，只是不渲染插画（`v-if="resultImage"`），结果页会变成纯文字版。

## `result_logic`

```json
{
  "method": "distance_match",
  "description": "先累加用户在六个维度上的总分，再与每个 archetype 的目标分布计算距离，距离最小者为主类型，第二小者为次类型。",
  "distance_formula_suggestion": "sum(abs(user_score[dim] - archetype_score[dim]))",
  "show_secondary_type": true,
  "secondary_type_label": "你也有一点像"
}
```

| 字段 | 类型 | 用在哪 |
| --- | --- | --- |
| `method` / `description` / `distance_formula_suggestion` | string | 纯说明文字，前端不读 |
| `show_secondary_type` | boolean，默认 `true` | ⚠️ **目前没接进 UI**——结果页总是显示次类型那块 |
| `secondary_type_label` | string，默认 `"你也有一点像"` | 结果页次类型面板的标题，这个是真在用的 |

## 计分与匹配算法

实现只有两个文件、三个函数，全部在 [src/lib/scoring.ts](../src/lib/scoring.ts)。

### 1. 初始化

```ts
createTotals(dimensions)   // → { AFF: 0, BND: 0, TER: 0, RHY: 0, EMO: 0, TRU: 0 }
```

每个维度从 0 分起。

### 2. 每题累加

用户点选一个选项，就把该选项的 `scores` 累加进总分表：

```ts
applyOption(totals, option, dimensions)
```

- **只加不减地重写整个表**，返回新对象，不改原表（Vue 的响应式靠这个）。
- 某个维度在 `option.scores` 里缺失、或者是 `NaN`/`Infinity`，一律按 **0** 计入。所以漏写维度不会崩，只是那一维不涨。

注意：选项是**单向累加**的，代码没有「撤销上一题」的逻辑——用户只能一路选到底，或者退出重来。

### 3. 曼哈顿距离匹配

```ts
computeMatches(totals, dimensions, archetypes) → Match[]   // 已按距离升序
```

对每个原型算六维绝对差之和：

```text
distance(用户, 原型) = Σ |totals[维度] - 原型.scores[维度]|
```

- 距离**越小越像**，升序排列。
- 距离相同时按 `data.json` 里 `archetypes` 的书写顺序决定先后（稳定排序）——所以**想给某个原型在平局时优先，就把它往前挪**。
- `matches[0]` 是主类型，`matches[1]` 是次类型。
- 结果页把 `matches[0].distance` 原样显示为「匹配距离 N」。**这是个绝对差值，不是百分比**，题量或分值一改，数字量级就会跟着变。

### 数值量级参考

当前题库每题 4 个选项，单个选项在单个维度上的取值在 `-2 ~ +2`，共 24 题。一个维度只会被其中一部分题覆盖，所以用户总分通常落在个位数到十几之间，和原型分（`-2 ~ 2`）做差后，距离一般在 10 上下。

**加题或加大分值会让所有距离整体变大**，结果页显示的数字也会变大——不影响排序，但如果在意那个数字的观感，改完题库最好整体看一眼分布。

## 改题库的实操

### 加一道题

1. 在 `questions` 里追加一项，`id` 取一个没被用过的（现有是 `q01`…`q24`）。
2. 每题**至少 2 个选项**，每项都要有 `id`、`text`、`scores`。
3. `scores` 只写相关的维度即可，其余按 0。
4. **符号方向要和现有题保持一致**：如果 `TRU` 的「+2」在别处表示「慢热、谨慎」，这里就不能反过来表示「热情」。方向一旦不一致，距离匹配会直接失准。
5. `dimension_primary` / `dimension_secondary` 是给人看的标注，填什么都跑得起来，但要填就填个有意义的值。

### 加一只新猫

1. 在 `archetypes` 里追加一项，`id` 用 `mao_XX` 格式（现有 `mao_01` ~ `mao_12`，新的是 `mao_13`）。
2. 六个维度**都要给分**——少写的那一维按 0，等于强行把它钉在「中性」上。
3. 在 `design/` 放一张以 `<id>_` 开头的 PNG，例如 `design/mao_13_some_cat.png`。
4. 校验一下这只新猫是不是**真的能被匹配到**（见下）。

### 校验新原型不被淹没

加完原型后，用这段脚本看一眼它和最近邻之间的距离——如果某只猫和另一只几乎重合，用户永远分不出它们：

```bash
node -e "
const d = require('./public/data.json');
const dims = d.dimensions.map(x => x.id);
const dist = (a, b) => dims.reduce((s, k) => s + Math.abs((a.scores[k] ?? 0) - (b.scores[k] ?? 0)), 0);
for (const a of d.archetypes) {
  const [near] = d.archetypes
    .filter(b => b.id !== a.id)
    .map(b => ({ id: b.id, name: b.name, d: dist(a, b) }))
    .sort((x, y) => x.d - y.d);
  console.log(a.id, a.name, '→ 最近邻', near.id, near.d);
}
"
```

当前 12 只猫的最近邻距离落在 **3 ~ 6** 之间（3 的有 `mao_03/04/05/08/09/12`，最宽松的是 `mao_11`，6）。新加的原型如果最近邻距离掉到 2 以下，基本等于和已有的某只猫重合，用户永远分不出它们，建议把差异拉开一点。

### 改完怎么用

- **本地**：`npm run dev` 下刷新浏览器就生效（`fetch` 带 `cache: "no-store"`，不用清缓存）。
- **部署环境**：提交后 `git pull`，再刷新浏览器（卷挂载让 nginx 直接读宿主机的 `public/`）。

## 校验失败会怎样

`parseQuizData()` 对整份 JSON 做一次 zod 校验，**任何一处不合格都会让整个页面变成错误态**，而不是局部降级。错误信息最多列前 5 条，格式是 `字段路径: 说明`：

```text
data.json 格式校验失败：
questions.3.options.1.scores.TRU: Expected number, received string
archetypes.7.scores: Required
```

首页会显示「题库加载失败」并附上 `fetch` 阶段的报错原因（HTTP 状态码、JSON 解析错等）。

常见的几种翻车方式：

| 现象 | 原因 |
| --- | --- |
| 提示 `HTTP 404` | 文件不在 `public/data.json`，或部署时卷挂载路径不对 |
| `Unexpected token` / `JSON.parse` 相关 | JSON 语法错：多半是多了个尾逗号，或中文字符没加引号 |
| 首页白屏无提示 | JS 抛错，开浏览器控制台看堆栈；通常是 `data.json` 里 `dimensions` / `archetypes` / `questions` 被清空了 |
| 结果页没有配图 | `design/` 里没有以 `<原型id>_` 开头的 PNG |

## 已知的不一致

这几处是当前代码和数据的实际状态，不是笔误：

1. **`dimensions[].high_label` / `low_label` 写了但用不上。** `src/lib/schema.ts` 的 `dimensionSchema` 里没有声明这两个字段，zod 默认会**静默丢弃**未声明的键，所以它们进不了前端。留着给将来做「维度倾向文案」用没问题。
2. **`questions[].dimension_primary` / `dimension_secondary` 完全不参与计算。** 计分只看 `options[].scores`。
3. **`q24` 的两个维度标注都是 `composite`**，而 `composite` 并不在 `dimensions` 里。因为 schema 只要求这里是个字符串，所以校验照样通过——这也正好说明了这两个字段确实只是标注。要做分维度统计或加权之前，得先把它清理掉。
4. **`result_logic.show_secondary_type` 没有接进 UI**，结果页无论真假都会渲染次类型面板。
