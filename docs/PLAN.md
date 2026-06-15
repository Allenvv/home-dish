# 家庭点菜系统 — 项目规划文档

## 一、项目概述

一个本地化的家庭点菜系统，核心解决"每天吃什么"的问题。支持按分类浏览菜品、查看制作步骤、根据人数自动规划食材用量。

**后端判定：不需要后端。** 菜谱数据为静态 JSON（预处理后打包进前端），用户偏好/收藏/历史用 localStorage 持久化。纯本地运行，无服务端依赖。

## 二、技术选型

| 层面 | 技术 | 理由 |
|------|------|------|
| 前端框架 | Vue 3 (Composition API) + Vite + TypeScript | 用户指定，生态成熟 |
| UI 框架 | Element Plus | 中文友好，Vue 3 首选，组件丰富 |
| 路由 | Vue Router 4 | 官方路由方案 |
| 状态管理 | Pinia | Vue 3 官方推荐，API 简洁 |
| 样式 | Vue SFC Scoped + Element Plus 主题 | 组件库覆盖大部分 UI，Scoped 补充自定义 |
| 数据来源 | Anduin2017/HowToCook | GitHub 27K Star 开源中文菜谱，200+ 道菜，分类完整 |
| 数据存储 | localStorage | 本地使用，无后端 |
| 构建工具 | Vite | Vue 团队出品，天然适配 |

## 三、数据层设计

### 3.1 菜谱数据源

使用 [Anduin2017/HowToCook](https://github.com/Anduin2017/HowToCook)：
- **200+ 道菜**，10 个分类：素菜/荤菜/水产/早餐/主食/汤粥/饮料/酱料/甜品/半成品
- 每道菜包含：原料清单（精确到 g/ml）、烹饪步骤、注意事项
- 原数据为 Markdown 格式 → 编写解析脚本转为结构化 JSON

### 3.2 数据流程

```
HowToCook (GitHub 原始 Markdown)
    ↓ [解析脚本: scripts/parse-recipes.ts]
Wikimedia Commons 开放许可图片检索与本地下载
    ↓
结构化 recipes.json + 本地菜品图片 (预处理，放入 public/data/)
    ↓ [运行时 fetch]
Vue 组件渲染
    ↓ [用户操作 → Pinia store → localStorage]
用户数据持久化 (收藏、点菜记录、人数设置)
```

### 3.3 核心数据模型

```typescript
// 菜谱
interface Recipe {
  id: string;
  name: string;
  category: CategoryId;
  coverImage: string;       // 本地静态图片路径
  sourceUrl: string;        // HowToCook 原菜谱地址
  imageSourceUrl: string;   // Wikimedia Commons 图片原页
  imageLicense: string;     // 图片开放许可证
  imageAuthor?: string;
  ingredients: Ingredient[];
  steps: Step[];
  tips?: string[];
}

// 食材
interface Ingredient {
  name: string;
  baseAmount: number;     // 基准量(g/ml)，基于 2 人份
  unit: string;           // g, ml, 个, 勺, 根
  type: 'main' | 'auxiliary' | 'seasoning';
}

// 制作步骤
interface Step {
  order: number;
  description: string;
  image?: string;
  duration?: number;      // 预估耗时(分钟)
}

// 分类
type CategoryId = 'vegetable' | 'meat' | 'aquatic' | 'breakfast' 
  | 'staple' | 'soup' | 'drink' | 'condiment' | 'dessert' | 'semi-finished';

// 用户点菜条目
interface PlannerItem {
  recipeId: string;
  servings: number;
}

// 收藏
interface FavoriteItem {
  recipeId: string;
  addedAt: string;
}
```

## 四、页面结构与路由

```
/                → 首页（今日推荐、搜索入口、快捷入口）
/categories      → 分类浏览（10 个分类网格）
/category/:id    → 分类下菜品列表
/recipe/:id      → 菜品详情（食材+步骤+人数调节）
/planner         → 点菜区（已选菜品+食材汇总）
/profile         → 个人中心（收藏+历史+设置）
```

底部 TabBar 导航：首页 | 分类 | 点菜区 | 我的

## 五、功能模块

### 模块 1：数据预处理
- [ ] 克隆 HowToCook 仓库，分析 Markdown 格式
- [ ] 编写解析脚本，提取菜名、原料、步骤
- [ ] 生成 recipes.json
- [ ] 从 Wikimedia Commons 匹配并下载开放许可图片
- [ ] 输出缺图报告，不使用 mock 菜品或占位菜图

### 模块 2：项目脚手架
- [ ] Vite + Vue 3 + TypeScript 初始化
- [ ] Element Plus 安装与按需导入
- [ ] Vue Router 4 路由配置
- [ ] Pinia 状态管理配置
- [ ] 项目目录结构搭建
- [ ] 全局样式变量与移动端适配

### 模块 3：首页
- [ ] 搜索框（按菜名模糊搜索）
- [ ] 今日推荐（随机 3-5 道菜）
- [ ] 快捷入口卡片（分类、点菜区、个人中心）
- [ ] 最近浏览记录

### 模块 4：分类浏览
- [ ] 分类网格页（10 个分类图标+名称）
- [ ] 分类下菜品列表页（卡片列表）
- [ ] RecipeCard 组件（菜名、分类标签、封面图占位）

### 模块 5：菜品详情
- [ ] 菜品基本信息（名称、分类、封面）
- [ ] 食材清单（基准量 + 按人数动态换算）
- [ ] ServingSelector 人数选择器（1-10 人，默认 2）
- [ ] 制作步骤展示（步骤序号、描述、图片占位）
- [ ] 步骤进度跟踪（点击标记完成/未完成）
- [ ] 加入点菜清单 / 收藏按钮

### 模块 6：点菜区
- [ ] 已选菜品列表（增删、改人数）
- [ ] 每道菜独立人数设置
- [ ] 食材合并汇总清单（买菜清单）
- [ ] 清空/复制文案功能

### 模块 7：个人中心
- [ ] 收藏菜品列表
- [ ] 历史点菜记录（按日期分组）
- [ ] 默认人数设置
- [ ] 数据清除

### 模块 8：部署
- [ ] Vite 生产构建
- [ ] 本地运行说明

## 六、目录结构

```
meal-planner/
├── docs/
│   ├── PLAN.md               # 本规划文档
│   └── TASKS.md              # 任务待办清单
├── public/
│   └── data/
│       └── recipes.json      # 预处理后的菜谱数据
├── scripts/
│   └── parse-recipes.ts      # Markdown → JSON 解析脚本
├── src/
│   ├── main.ts
│   ├── App.vue
│   ├── router/
│   │   └── index.ts
│   ├── types/
│   │   └── index.ts
│   ├── stores/
│   │   ├── planner.ts        # 点菜区状态
│   │   └── user.ts           # 用户设置/收藏状态
│   ├── composables/
│   │   ├── useRecipes.ts     # 菜谱数据加载
│   │   ├── usePlanner.ts     # 点菜逻辑
│   │   └── useFavorites.ts   # 收藏逻辑
│   ├── utils/
│   │   ├── scale.ts          # 食材用量换算
│   │   └── storage.ts        # localStorage 封装
│   ├── pages/
│   │   ├── HomePage.vue
│   │   ├── CategoriesPage.vue
│   │   ├── CategoryDetailPage.vue
│   │   ├── RecipeDetailPage.vue
│   │   ├── PlannerPage.vue
│   │   └── ProfilePage.vue
│   ├── components/
│   │   ├── AppLayout.vue     # 主布局 + 底部 TabBar
│   │   ├── RecipeCard.vue    # 菜品卡片
│   │   ├── IngredientList.vue # 食材清单
│   │   ├── StepList.vue      # 制作步骤列表
│   │   ├── ServingSelector.vue # 人数选择器
│   │   ├── SearchBar.vue     # 搜索栏
│   │   └── EmptyState.vue    # 空状态
│   └── styles/
│       └── variables.css     # CSS 变量
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```

## 七、实施计划

### P0 — 核心链路（数据 + 浏览 + 详情）
1. 数据预处理脚本 → 产出 recipes.json
2. 项目脚手架 → Vue 3 项目跑起来
3. 分类浏览 + 菜品列表 → 看全所有菜
4. 菜品详情（含人数折算+步骤展示）→ 核心体验闭环

### P1 — 点菜功能
5. 底部 TabBar 导航 + 页面路由串联
6. 点菜区 → 选菜 + 食材汇总
7. 首页 → 搜索 + 今日推荐

### P2 — 辅助功能
8. 个人中心 → 收藏 + 历史记录
9. UI 打磨 → 空状态、加载态、响应式适配

## 八、验收标准

- [ ] Chrome 最新版正常运行，移动端适配 375px~768px
- [ ] 200+ 道菜完整加载，分类筛选正确
- [ ] 每道菜显示真实菜品图片，并可追溯图片许可和来源
- [ ] 搜索关键词可模糊匹配菜品名称
- [ ] 人数变化时食材用量换算正确（线性比例）
- [ ] 点菜区多道菜食材合并去重汇总
- [ ] 收藏与历史记录 localStorage 持久化
- [ ] 无需后端服务，纯静态文件可直接打开使用
