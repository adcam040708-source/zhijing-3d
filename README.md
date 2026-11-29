# 智镜 3D — 在线影视分镜与机位预演平台

《智镜 3D》是一个面向影视创作者与数字媒体创作的**前后端一体化 Web3D 分镜与机位预演平台**。系统基于 `React + TypeScript + Three.js` 构建交互式前端与三维工作台，采用 `Node.js + Express + SQLite` 实现用户认证、云端工程持久化、模板广场与导出归档管理。

> 📘 **完整毕业设计系统文档**：[系统设计文档（含需求分析、技术选型、架构图、5 表 ER 图与 UI/UX 设计稿）](./docs/DESIGN-DOCUMENT.md) ｜ [Word 版设计文档](./docs/智镜3D-系统设计文档.docx)

![智镜 3D 五面板工作台实景预览](./docs/screenshots/04-studio-3d.png)

---

## 一、核心功能

1. **用户系统与安全鉴权**：支持邮箱注册、登录、修改个人资料、基于 `scrypt` 加盐密码存储与 HS256 JWT 会话隔离，提供一键体验演示账号。
2. **三维分镜工作台（五面板布局）**：
   - 支持自由轨道观察、射线拾取与三轴空间变换操纵器（`W/E/R` 切换移动/旋转/缩放）
   - 真实光学参数模拟：焦距 `8–300mm`、7 种摄影机传感器画幅、光圈与对焦距离拖拽，实时计算 `FOV`（视场角）与 `DOF`（景深范围）
   - 多机位视锥体可视化与右上角实时画中画（PiP）取景器监看
   - 摄影机关键帧（K 帧）路径与幽灵虚影拾取、人物走位关键帧与时间轴实时播放、3×3 / 5×5 分镜表编排
3. **云端项目与模板广场**：支持分类筛选场景模板一键生成项目，支持云端项目搜索、按场景筛选、重命名、复制、删除、缩略图保存。
4. **结构化导出与归档记录**：支持导出工程 JSON、AI 视频生成结构化 JSON Prompt 与 3D 视口 PNG 截图，所有导出行为自动归档至数据库。

---

## 二、技术栈与系统架构

- **前端层**：React 19、TypeScript 5.8、Vite 5、Zustand 状态管理、Three.js（WebGL 实时渲染）
- **后端层**：Node.js 24、Express 4 RESTful API、`node:crypto`（scrypt + HS256 JWT）
- **数据层**：SQLite（Node.js 原生 `node:sqlite`，开启 WAL 与外键级联约束）

### 数据库表结构（5 张核心关系表）

| 表名 | 说明 | 核心字段 |
| :--- | :--- | :--- |
| `users` | 用户表 | `id` (PK), `email` (UNIQUE), `password_hash`, `nickname`, `bio`, `created_at` |
| `templates` | 场景与运镜模板表 | `id` (PK), `slug`, `name`, `category`, `scene_template`, `highlights_json`, `project_data_json`, `use_count` |
| `projects` | 云端分镜项目表 | `id` (PK), `user_id` (FK), `template_id` (FK), `title`, `scene_template`, `camera_count`, `actor_count`, `thumbnail`, `project_data_json` |
| `project_shots` | 项目镜头明细表 | `id` (PK), `project_id` (FK), `cam_uid`, `name`, `focal_mm`, `fstop`, `focus_dist`, `fov_deg`, `pos_x/y/z`, `movement_type` |
| `export_records` | 导出归档记录表 | `id` (PK), `project_id` (FK), `user_id` (FK), `export_type`, `file_name`, `camera_count`, `payload_preview`, `created_at` |

---

## 三、本地运行与验证命令

要求：**Node.js >= 22.5**（推荐 Node 24）。

### 1. 安装依赖

```bash
npm install
```

### 2. 开发模式启动（同时启动后端 `3001` 与前端 `5173`）

- **macOS 一键启动**：在访达（Finder）中直接双击项目根目录或工作区根目录的 `启动智镜3D.command`，服务就绪后会自动在默认浏览器中打开。
- **命令行启动**：

```bash
npm run dev
```

启动后浏览器访问：`http://127.0.0.1:5173/`

### 3. 生产环境构建与运行

```bash
npm run build
npm start
```

构建后单端口访问：`http://127.0.0.1:3001/`

### 4. 运行自动化测试

```bash
npm test
```

---

## 四、默认演示账号

系统首次启动时会自动初始化演示数据（6 套影视预设模板 + 2 个示范三维工程）：

- **演示邮箱**：`demo@zhijing3d.com`
- **演示密码**：`123456`（也可直接在登录弹窗点击“一键填入演示账号”）

---

## 五、目录结构

```text
zhijing-3d/
├── index.html                  # 单页应用入口 HTML
├── package.json                # 前后端脚本与依赖声明
├── vite.config.ts              # Vite 配置与 /api 开发代理
├── scripts/
│   └── dev.mjs                 # 前后端并行开发启动脚本
├── server/
│   ├── index.mjs               # Express 应用入口与静态托管
│   ├── db.mjs                  # SQLite 5 表建模与种子数据初始化
│   ├── auth.mjs                # scrypt 密码哈希与 JWT 鉴权中间件
│   ├── seedData.mjs            # 6 套预设场景与运镜模板数据
│   └── routes/
│       ├── authRoutes.mjs      # 注册/登录/资料接口
│       ├── templateRoutes.mjs  # 模板广场与实例化接口
│       ├── projectRoutes.mjs   # 项目 CRUD 与镜头同步接口
│       └── exportRoutes.mjs    # 导出归档记录接口
└── src/
    ├── App.tsx                 # 多页面路由与全局登录态调度
    ├── main.tsx                # React 挂载入口
    ├── styles/site.css         # 网站全局设计系统与原生弹窗样式
    ├── services/api.ts         # 前端 REST API 请求封装
    ├── components/             # Navbar, AuthDialog, ModalDialog
    ├── pages/                  # HomePage, TemplatesPage, ProjectsPage, StudioPage, GuidePage
    ├── __tests__/              # 光学计算与后端 API 集成测试
    └── planner/                # 3D 分镜引擎与五面板工作台核心组件
```
