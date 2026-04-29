# AGENTS.md — MemoLoop

> **Agent Context**: 本文件面向完全不了解本项目背景的 AI 编程助手。MemoLoop 是一个纯前端、无构建步骤的间隔重复（Spaced Repetition）学习应用，所有代码与 UI 文本均为中文。修改代码时，请保持中文注释和中文用户界面不变。

---

## 项目概览

| 属性 | 值 |
|-----------|-------|
| **名称** | MemoLoop |
| **用途** | 基于遗忘曲线的间隔重复记忆卡片应用 |
| **类型** | 纯前端静态单页应用（SPA） |
| **语言** | 中文（UI、注释、文档） |
| **构建工具** | 无 — 直接以原生 HTML/JS/CSS 运行 |
| **包管理器** | 无 — 无 package.json，无 npm 依赖 |
| **运行时目标** | 现代浏览器（ES2020+） |

应用核心功能包括：创建学习卡片、按 SM-2 算法安排复习、日历/统计可视化、数据导入导出。所有数据保存在浏览器 IndexedDB 中。

---

## 技术栈

| 层级 | 技术 | 来源 |
|------|------|------|
| 样式框架 | Tailwind CSS | CDN (cdn.tailwindcss.com) |
| 图表库 | Chart.js | CDN (cdn.jsdelivr.net/npm/chart.js) |
| 存储 | IndexedDB + 内存缓存 | 原生 API，封装在 js/storage.js |
| 路由 | Hash 路由 | 原生 API，封装在 js/router.js |
| 模块系统 | 全局对象命名空间 | 所有 script 标签按顺序在 index.html 中引入 |

### 关键配置文件

- **index.html** — 唯一入口文件。加载 Tailwind/Chart.js CDN 以及所有本地脚本。包含桌面侧边栏与移动端底部导航的静态 DOM 骨架。
- **css/style.css** — 自定义样式：卡片翻转动画、页面淡入、按钮反馈、热力图格子、进度环、自定义滚动条、content-visibility 渲染优化等。
- **demo-data.json** — 5 条演示卡片数据，用于首次使用体验。

---

## 项目结构

```
memo-loop/
├── index.html                 # 入口 HTML（含导航骨架与脚本加载顺序）
├── demo-data.json             # 演示数据（卡片 + 统计）
├── css/
│   └── style.css              # 自定义样式与动画
├── js/
│   ├── algorithm.js           # SM-2 间隔重复算法 + 日期工具
│   ├── storage.js             # IndexedDB 数据层 + 内存缓存 + 导入导出
│   ├── router.js              # Hash 路由注册、解析、切换
│   ├── app.js                 # 应用初始化、日期变化检测、导航计数更新
│   ├── components/            # （预留目录，当前无文件）
│   └── views/
│       ├── dashboard.js       # 仪表盘视图（统计卡片、今日任务、热力图）
│       ├── cards.js           # 学习内容管理（增删改查、搜索、标签筛选、分页）
│       ├── review.js          # 复习视图（卡片队列、翻转、评分 1-4、快捷键）
│       ├── calendar.js        # 学习日历（全年热力图、未来复习计划）
│       ├── stats.js           # 统计详情（Chart.js 图表、掌握度分布、标签分布）
│       └── settings.js        # 设置（每日目标、数据导入导出、重置、演示数据）
└── screenshot-*.png           # 产品截图/调试截图（可忽略）
```

---

## 构建与运行

本项目**没有构建步骤**。直接在浏览器中打开 index.html 即可运行。

### 开发调试

```bash
# 方式一：直接用浏览器打开文件
# 方式二：使用任意静态文件服务器（推荐，避免 file:// 协议下的部分限制）
npx serve .
# 或
python -m http.server 8080
```

### 部署

将整个目录作为静态站点部署即可（GitHub Pages、Vercel、Netlify、Nginx 等）。无环境变量、无服务端 API、无编译产物。

---

## 代码组织与模块划分

应用采用**全局命名空间模式**，所有模块暴露为全局对象，通过 index.html 中的 script 加载顺序保证依赖可用：

加载顺序：algorithm.js -> storage.js -> router.js -> views/*.js -> app.js

### 各模块职责

| 对象 | 文件 | 职责 |
|------|------|------|
| Algorithm | js/algorithm.js | SM-2 算法实现：review(card, quality) 计算下次复习间隔、today() 等日期工具、掌握度标签/颜色、间隔预览 |
| Storage | js/storage.js | 打开 IndexedDB -> 加载到内存 -> 提供同步读写接口；含 LocalStorage 自动迁移、防抖持久化（300ms）、JSON 导入导出、清空 |
| Router | js/router.js | register(path, handler) / resolve() / navigate(path)；支持查询参数 getQuery()；路由切换前回调 onBeforeResolve |
| App | js/app.js | init() 串联所有模块：等待 Storage -> 注册路由 -> 启动路由 -> 启动日期监听器（每分钟 + visibilitychange）；提供 escapeHtml() XSS 防护 |
| *View | js/views/*.js | 每个视图是一个对象，必须实现 render(container)。视图内部通过 innerHTML 模板字符串生成 DOM，直接操作全局对象 Storage / Router / Algorithm / App |

### 数据模型

**卡片（Card）**：
- id: string
- title: string
- content: string
- tags: string[]
- createdAt: 'YYYY-MM-DD'
- nextReviewAt: 'YYYY-MM-DD'
- interval: number（下次间隔天数）
- repetition: number（连续成功次数）
- efactor: number（简易度因子，默认 2.5，最低 1.3）
- reviewHistory: [{ date: 'YYYY-MM-DD', quality: 1|2|3|4 }]

**统计（Stats）**：
- streakDays: number
- lastStudyDate: 'YYYY-MM-DD' | null
- dailyGoal: number

---

## 开发约定

### 代码风格
- **无 linter / formatter 配置**：保持与现有代码一致的手写风格。
- **缩进**：2 个空格。
- **引号**：模板字符串为主，HTML 属性使用双引号。
- **注释**：使用 `/** 中文注释 */` JSDoc 风格，关键逻辑必须注释。

### 视图开发规范
1. **渲染入口**：每个视图对象必须有 `render(container)` 方法，container 是 `document.getElementById('app-content')`。
2. **动画类**：根元素添加 `page-fade-in` 以实现页面切换淡入。
3. **事件绑定**：优先使用内联 `onclick="ViewName.method()"`（因无框架，便于模板字符串内联）。
4. **副作用清理**：若视图注册了全局事件（如键盘监听 keydown），必须在 `Router.onBeforeResolve()` 中清理，否则切页后事件仍残留。
5. **XSS 防护**：所有动态插入的用户内容（卡片标题、内容、标签）必须通过 `App.escapeHtml()` 转义，或在 textContent 中赋值。

### 存储层规范
- 对外接口设计为**同步**（读内存），写操作通过 `_schedulePersist()` 后台防抖写入 IndexedDB。
- `reviewHistory` 自动截断保留最近 50 条，防止无限增长。
- 日期统一使用 `YYYY-MM-DD` 字符串格式，由 `Algorithm.formatDate()` / `Algorithm.today()` 生成。

### 路由约定
- 路径以 `/` 开头，不带 `#`，如 `/dashboard`。
- 导航使用 `Router.navigate('#/path')` 或 `window.location.hash`。
- 404 处理已在 `Router.resolve()` 中实现。

---

## 复习算法细节

本项目实现了**简化版 SM-2** 算法：

- 评分 `quality` 为 1~4：1 生疏 / 2 一般 / 3 熟练 / 4 完美。
- 成功（>=3）：间隔按 `1 -> 3 -> round(interval * efactor)` 增长；完美时 `efactor += 0.1`。
- 失败（<3）：间隔重置为 1，`repetition` 重置为 0，`efactor -= 0.2`。
- `efactor` 下限为 `1.3`。
- 熟练但非完美（quality === 3 且 repetition > 1）：间隔打 0.8 折。

若需调整算法参数，只修改 `js/algorithm.js`，保持 `review()` 与 `previewNextInterval()` 逻辑一致。

---

## 测试策略

**本项目无测试框架。** 因是无构建的原生 JS 项目，若需要添加测试，建议：
- 使用浏览器原生测试（如直接在 console 中调用 `Algorithm.review()` 验证）。
- 如需自动化，可引入轻量的 Vitest + jsdom，但需增加 package.json 与构建流程，改变项目性质。修改前请先与使用者确认。

---

## 安全注意事项

- **数据完全本地存储**：卡片内容、复习记录均保存在用户浏览器 IndexedDB 中，不经过任何网络传输。
- **XSS 风险点**：cards.js / review.js / dashboard.js 等视图大量使用模板字符串拼接 HTML。必须确保所有用户可控文本经过 `App.escapeHtml()`。目前项目已统一使用该函数。
- **无依赖供应链风险**：除 Tailwind CSS 与 Chart.js CDN 外，无第三方 npm 依赖。
- **导入校验**：`Storage.importFromFile()` 仅校验 `cards` 数组存在性，不校验字段完整性。恶意 JSON 可能导致页面报错，建议增强校验。

---

## AI 助手注意事项

1. **保持中文**：所有新增注释、UI 文本、提示信息必须使用中文。
2. **保持无构建**：不要引入 Webpack、Vite、Rollup 等构建工具；不要添加 package.json。
3. **保持全局命名空间**：新增模块继续使用 `const MyModule = { ... }` 形式，并在 index.html 中按依赖顺序添加 script 标签。
4. **不要破坏现有数据结构**：卡片字段、`reviewHistory` 结构、`Storage` 的默认数据结构改动需考虑 IndexedDB 旧数据兼容性。
5. **视图副作用**：新增视图若监听键盘/滚动/定时器，务必在 `Router.onBeforeResolve` 中清理。
6. **演示数据**：`demo-data.json` 是面向新用户的首次体验数据，修改时保持其教育性与可读性。
7. **日期处理**：所有日期比较、计算必须使用 `Algorithm` 中的工具方法，禁止直接 `new Date()` 做跨天判断。
