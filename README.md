# 家宴 · 家庭点菜系统

基于 Vue 3、Vite、TypeScript、Element Plus 和 Pinia 的纯前端家庭点菜应用。用户状态保存在浏览器本地，不需要后端服务。

## 本地运行

```bash
npm install
npm run data:sync
npm run dev
```

生产构建：

```bash
npm run build
```

构建产物位于 `dist/`。项目使用 Hash 路由和相对资源路径，可部署到静态目录。

## 开源菜谱数据

`npm run data:sync` 从 [HowToCook Viewer](https://howtocook.aiursoft.com/Recipes/Index) 读取官方 HowToCook 菜谱，只保留带真实成品图且详情完整的条目，并生成 `public/data/recipes.json`。

当前已生成 162 道菜谱和对应的本地真实图片，覆盖 10 个分类。每条记录均包含：

- HowToCook 菜谱详情地址；
- HowToCook 官方图片地址；
- 食材、用量、步骤和分类；
- `Unlicense · HowToCook` 来源标记。

应用不包含内置 mock 菜品，也不会生成占位菜图。它优先加载 IndexedDB 缓存和 `public/data/recipes.json`；两者都不存在时，开发环境会通过 Vite 代理在线同步官方 Viewer 数据并缓存到 IndexedDB。

仓库 Markdown + Wikimedia Commons 的离线导入器仍保留为备用方案：

```bash
npm run data:parse -- ../HowToCook public/data/recipes.json
```

## 开源来源

- 菜谱及图片：[Anduin2017/HowToCook](https://github.com/Anduin2017/HowToCook)，Unlicense。
- 数据浏览服务：[HowToCook Viewer](https://github.com/AiursoftWeb/HowToCookViewer)。
