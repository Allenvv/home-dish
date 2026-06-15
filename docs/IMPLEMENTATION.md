# 家庭点菜系统实现契约

- Objective: 将规划文档落成可运行的本地家庭点菜应用，贯通浏览、详情、点菜和买菜清单链路。
- Audience and use cases: 家庭成员快速决定吃什么，按人数查看用量，收藏菜谱并生成合并后的采购清单。
- Current constraints: Vue 3 + Vite + TypeScript；无后端；Hash 路由与相对资源路径支持静态部署；状态保存在浏览器本地；移动端优先并支持桌面浏览。
- Scope: 六个路由页面、10 个菜品分类、HowToCook 真实菜谱与真实成品图、人数换算、步骤勾选、收藏、点菜区、食材合并、点菜历史和默认人数设置。
- Data import: `npm run data:sync` 从官方 HowToCook Viewer 生成 162 道带真实图片且详情完整的菜谱，并将官方图片下载到本地静态资源目录。
- UX: 暖色家庭餐桌视觉；底部四栏导航；关键操作有明确反馈；空状态和移动端安全区域完整。
- Data flow: 优先读取 IndexedDB/静态 JSON；缺失时在开发环境通过 Vite 代理同步 HowToCook Viewer；应用不回退 mock 数据；Pinia store -> localStorage 持久化。
- Acceptance criteria: 所有路由可访问；搜索与分类筛选有效；人数调整线性换算；点菜区合并同名同单位食材；收藏、点菜历史和默认人数刷新后保留；生产构建通过。
- Verification: `npm run build`；浏览器按 375px 和桌面宽度检查首页、分类、详情、点菜区与个人中心。
