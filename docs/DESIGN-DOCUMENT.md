# 智镜 3D — 在线影视分镜与机位预演平台 · 系统设计文档

> **所属类别**：互动程序开发类 —— 交互式网站 / Web 应用开发  
> **技术架构**：React 19 + TypeScript + Vite 5 + Three.js + Zustand（前端） / Node.js 24 + Express 4 + SQLite（后端）  
> **适用对象**：《2027 届数字媒体技术专业（本科）毕业设计标准》设计文档交付物

---

## 一、需求分析

### 1.1 项目背景与业务痛点

在传统影视前期筹备与数字媒体短片创作流程中，创作者长期面临三类核心痛点：

1. **二维分镜难以校验真实空间透视与焦距关系**：手绘或 2D 分镜往往无法准确反映不同摄影机画幅（如全画幅 36×24mm、Super 35）与焦距（24mm 广角、50mm 标准、85mm 特写）在真实三维空间中的视场角（FOV）和景深（DOF）边界，导致实拍阶段频繁穿帮或机位返工。
2. **传统桌面三维软件门槛高、环境配置重**：Maya、Blender 等专业三维软件安装体积大、快捷键复杂，普通导演或编剧难以在浏览器内零配置快速完成“摆场景—放机位—排走位”的轻量级预演。
3. **单机本地工具缺乏云端管理与协作闭环**：传统纯前端 3D 工具仅依赖浏览器 `localStorage` 存储，缺乏账号体系、云端工程持久化、结构化镜头明细检索以及导出归档记录管理。

针对上述问题，**智镜 3D** 构建了一套集“多页面交互式 Web 平台 + 五面板 WebGL 三维分镜工作台 + 后端关系型数据库持久化”于一体的全栈应用，实现开箱即用的在线三维分镜预演与数据管理。

### 1.2 目标用户画像

| 用户角色 | 核心诉求 | 高频使用模块 |
| :--- | :--- | :--- |
| **学生导演 / 独立短片创作者** | 无需复杂建模即可快速验证机位构图、角色走位与分镜表节奏 | 模板广场、3D 分镜工作台、分镜表 |
| **摄影指导（DP）/ 数字媒体学习者** | 直观对比不同焦距、传感器尺寸和光圈对 FOV 与景深范围的实时影响 | 光学参数面板、画中画取景器、光学指南页 |
| **AIGC 视频内容创作者** | 将空间机位、运镜方式与角色轨迹导出为结构化 JSON Prompt 或视口参考图 | 导出弹窗、导出归档记录中心 |

### 1.3 功能性需求（5 大模块 18 项用例）

| 模块编号 | 功能模块 | 具体功能需求 |
| :--- | :--- | :--- |
| **F1** | **用户系统与安全鉴权** | ① 邮箱注册（自动初始化入门示例项目）；② 邮箱密码登录及一键演示账号体验；③ 个人昵称与简介编辑；④ 基于 JWT 的多用户会话与数据隔离 |
| **F2** | **场景与运镜模板广场** | ⑤ 按对话/商业/街景/悬疑/基础分类筛选；⑥ 关键词模糊搜索；⑦ 模板机位/角色/时长元数据预览；⑧ 一键基于模板实例化云端新工程并累计使用次数 |
| **F3** | **云端项目与归档管理** | ⑨ 项目多条件检索（关键词、场景类型、排序）；⑩ 新建空白/预设工程；⑪ 重命名与备注修改；⑫ 一键复制副本；⑬ 安全确认删除（级联清理明细）；⑭ 导出记录查询与清理 |
| **F4** | **Web3D 五面板分镜工作台** | ⑮ 三轴 Gizmo 变换（`W/E/R` 移动/旋转/缩放）与射线拾取；⑯ 真实相机光学解算（焦距、7 种传感器、光圈、蓝色对焦手柄拖拽、FOV/DOF）；⑰ 多机位视锥体与画中画（PiP）实时监视；⑱ 角色/机位关键帧 K 帧、幽灵虚影拾取、时间轴播放与 3×3 / 5×5 分镜表 |
| **F5** | **导出与光学科普指南** | ⑲ 导出工程 JSON、AI 结构化 JSON Prompt 与高清视口 PNG 截图并自动归档；⑳ 光学公式科普与快捷键速查页 |

### 1.4 非功能性需求

- **实时渲染流畅度**：主 3D 视口与画中画取景器在常规场景下保持 60 FPS 流畅交互，拖拽 Gizmo 与对焦手柄期间合并撤销历史，避免高频状态污染。
- **数据一致性与安全性**：用户密码采用 `scrypt` 随机 16 字节盐值哈希；所有项目与导出接口严格校验 `user_id` 归属；项目保存采用 SQLite 事务同步主表与 `project_shots` 镜头明细表。
- **现代 Web 可用性与无障碍**：遵循标准 HTML5 `<dialog>` 原生模态规范、表单 `autocomplete` 自动填充规范以及 `:user-invalid` 交互后校验反馈。

---

## 二、技术选型论证

| 技术层面 | 最终选型 | 备选方案对比 | 选型核心依据 |
| :--- | :--- | :--- | :--- |
| **前端框架** | **React 19 + TypeScript 5.8 + Vite 5** | Vue 3 / 原生 DOM | React 组件生态成熟，TypeScript 强类型可严格约束三维坐标、光学参数与 API 契约；Vite 秒级热更新与 `/api` 代理配置简洁。 |
| **Web3D 引擎** | **Three.js 0.170（模块化封装）** | React Three Fiber / Babylon.js | 采用纯 TypeScript 封装 `SceneEngine`、`CameraRig`、`GizmoSystem` 等独立引擎类，与 React UI 解耦，避免高频率 WebGL 渲染触发 React 虚拟 DOM 重绘瓶颈。 |
| **状态管理** | **Zustand 4.5** | Redux Toolkit / Context | 轻量无样板代码，支持在 Three.js 非 React 渲染循环与 `RayPicker` 回调中通过 `usePlannerStore.getState()` 直接同步读写状态，并内置 50 步 Snapshot 撤销/重做栈。 |
| **后端框架** | **Node.js 24 + Express 4** | Python Flask / Django | 与前端共享 JavaScript/TypeScript 语言体系与 JSON 数据模型，Express 中间件架构清晰，单进程即可在生产环境同时托管前端静态产物与 REST API。 |
| **数据库** | **SQLite（Node.js 原生 `node:sqlite`）** | MySQL 8 / PostgreSQL | Node 24 原生内置 `DatabaseSync`，零外部数据库安装与 C++ 编译依赖，单文件持久化（WAL 模式）支持完整外键与事务，最利于跨机部署与毕设答辩演示。 |

---

## 三、系统总体架构设计

### 3.1 分层架构图

系统采用标准 **B/S（浏览器/服务器）前后端分离架构**，自上而下划分为表现层、三维渲染引擎层、状态通信层、后端服务层与数据持久化层：

![系统总体架构图](./diagrams/system-architecture.svg)

### 3.2 核心业务数据流

```mermaid
flowchart LR
    U["创作者浏览器"] -->|"1. 登录获取 JWT"| Auth["/api/auth/* (scrypt + HS256)"]
    U -->|"2. 选用模板实例化"| Tpl["/api/templates/:id/use"]
    Tpl -->|"事务写入主表与镜头表"| DB[("SQLite 5表数据库")]
    U -->|"3. 进入 3D 工作台编辑"| Store["Zustand Store + Three.js 引擎"]
    Store -->|"4. Ctrl+S 保存 (JSON + 缩略图)"| Proj["PUT /api/projects/:id"]
    Proj -->|"事务更新并重同步 project_shots"| DB
    Store -->|"5. 导出 JSON / Prompt / PNG"| Exp["POST /api/exports"]
    Exp -->|"归档导出记录"| DB
```

### 3.3 RESTful API 接口清单（14 个核心端点）

| 分类 | 方法与路径 | 鉴权 | 功能说明 |
| :--- | :--- | :---: | :--- |
| **系统状态** | `GET /api/health` | 公开 | 服务健康检查 |
| **平台统计** | `GET /api/stats` | 公开 | 统计模板数、项目数、已入库机位镜头数与用户数 |
| **用户系统** | `POST /api/auth/register` | 公开 | 邮箱注册并自动初始化 1 个示例分镜工程 |
| **用户系统** | `POST /api/auth/login` | 公开 | 邮箱密码验证并签发有效期 7 天的 Bearer JWT |
| **用户系统** | `GET /api/auth/me` | JWT | 获取当前用户资料及个人项目/导出统计 |
| **用户系统** | `PUT /api/auth/profile` | JWT | 更新创作者昵称与个人简介 |
| **模板广场** | `GET /api/templates` | 公开 | 支持 `category` 与 `q` 参数检索模板列表 |
| **模板广场** | `POST /api/templates/:id/use` | JWT | 递增模板使用计数并实例化为当前用户的云端工程 |
| **项目管理** | `GET /api/projects` | JWT | 按关键词、场景类型与排序方式查询当前用户项目列表（附镜头焦距标签） |
| **项目管理** | `POST /api/projects` | JWT | 新建空白或预设场景工程并同步写入 `project_shots` |
| **项目管理** | `GET /api/projects/:id` | JWT | 获取完整工程 JSON 数据与镜头明细 |
| **项目管理** | `PUT /api/projects/:id` | JWT | 保存工程标题、备注、缩略图与三维场景 JSON，并事务重同步 `project_shots` |
| **项目管理** | `POST /api/projects/:id/duplicate` | JWT | 一键深拷贝现有工程及镜头明细 |
| **项目管理** | `DELETE /api/projects/:id` | JWT | 删除工程并级联清理 `project_shots` 与 `export_records` |
| **导出归档** | `GET /api/exports` | JWT | 查询当前用户的历史导出归档记录 |
| **导出归档** | `POST /api/exports` | JWT | 记录并归档 JSON / AI Prompt / PNG 导出事件 |
| **导出归档** | `DELETE /api/exports/:id` | JWT | 删除单条导出归档记录 |

---

## 四、数据库设计与 ER 图

### 4.1 数据库实体关系（ER）图

系统开启 `PRAGMA foreign_keys = ON;` 与 `PRAGMA journal_mode = WAL;`，设计了 **5 张规范化关系数据表**：

![数据库 ER 关系图](./diagrams/database-er.svg)

```mermaid
erDiagram
    users ||--o{ projects : "拥有 (1:N, CASCADE)"
    templates ||--o{ projects : "实例化 (1:N, SET NULL)"
    projects ||--o{ project_shots : "包含机位 (1:N, CASCADE)"
    projects ||--o{ export_records : "产生归档 (1:N, CASCADE)"
    users ||--o{ export_records : "触发导出 (1:N, CASCADE)"
```

### 4.2 数据表结构字典

#### 1. `users`（用户表）
| 字段名 | 数据类型 | 约束 | 说明 |
| :--- | :--- | :--- | :--- |
| `id` | `TEXT` | `PRIMARY KEY` | 用户唯一标识（`usr_*`） |
| `email` | `TEXT` | `NOT NULL UNIQUE` | 登录邮箱 |
| `password_hash` | `TEXT` | `NOT NULL` | `scrypt` 随机盐值密码哈希 |
| `nickname` | `TEXT` | `NOT NULL` | 创作者昵称 |
| `bio` | `TEXT` | `NOT NULL DEFAULT ''` | 个人简介 |
| `created_at` / `updated_at` | `TEXT` | `NOT NULL` | ISO8601 创建与更新时间 |

#### 2. `templates`（场景与运镜模板表）
| 字段名 | 数据类型 | 约束 | 说明 |
| :--- | :--- | :--- | :--- |
| `id` | `TEXT` | `PRIMARY KEY` | 模板唯一标识（`tpl_*`） |
| `slug` | `TEXT` | `NOT NULL UNIQUE` | 模板语义标识 |
| `name` | `TEXT` | `NOT NULL` | 模板中文名称 |
| `category` | `TEXT` | `NOT NULL` | 分类（`dialogue` / `commercial` / `street` / `suspense` / `basic`） |
| `scene_template` | `TEXT` | `NOT NULL` | 三维布景类型（`cafe` / `studio` / `street` / `living_room` / `empty`） |
| `description` | `TEXT` | `NOT NULL` | 模板运镜说明 |
| `highlights_json` | `TEXT` | `NOT NULL` | 亮点标签数组 JSON |
| `project_data_json` | `TEXT` | `NOT NULL` | 预置完整三维工程 JSON |
| `use_count` | `INTEGER` | `NOT NULL DEFAULT 0` | 累计被实例化次数 |
| `created_at` | `TEXT` | `NOT NULL` | ISO8601 创建时间 |

#### 3. `projects`（云端分镜项目表）
| 字段名 | 数据类型 | 约束 | 说明 |
| :--- | :--- | :--- | :--- |
| `id` | `TEXT` | `PRIMARY KEY` | 项目唯一标识（`prj_*`） |
| `user_id` | `TEXT` | `FK -> users.id (CASCADE)` | 所属用户 ID |
| `template_id` | `TEXT` | `FK -> templates.id (SET NULL)` | 来源模板 ID |
| `title` / `description` | `TEXT` | `NOT NULL` | 项目标题与场次备注 |
| `scene_template` | `TEXT` | `NOT NULL DEFAULT 'empty'` | 当前布景类型 |
| `camera_count` / `actor_count` | `INTEGER` | `NOT NULL DEFAULT 0` | 机位数与角色数摘要 |
| `duration` | `REAL` | `NOT NULL DEFAULT 20` | 时间轴总时长（秒） |
| `thumbnail` | `TEXT` | `NOT NULL DEFAULT ''` | 视口压缩缩略图 DataURL |
| `project_data_json` | `TEXT` | `NOT NULL` | 完整三维场景、机位、关键帧与分镜表 JSON |
| `created_at` / `updated_at` | `TEXT` | `NOT NULL` | 创建与更新时间（索引 `idx_projects_user_updated`） |

#### 4. `project_shots`（项目镜头明细表）
| 字段名 | 数据类型 | 约束 | 说明 |
| :--- | :--- | :--- | :--- |
| `id` | `TEXT` | `PRIMARY KEY` | 镜头行主键（`shot_*`） |
| `project_id` | `TEXT` | `FK -> projects.id (CASCADE)` | 所属项目 ID（索引 `idx_shots_project`） |
| `cam_uid` / `name` | `TEXT` | `NOT NULL` | 机位内部 ID 与名称 |
| `focal_mm` / `fstop` | `REAL` | `NOT NULL` | 焦距（mm）与光圈值 |
| `focus_dist` / `fov_deg` | `REAL` | `NOT NULL` | 对焦距离（m）与垂直视场角（°） |
| `pos_x` / `pos_y` / `pos_z` | `REAL` | `NOT NULL` | 机位三维世界坐标 |
| `movement_type` | `TEXT` | `NOT NULL DEFAULT 'static'` | 绑定运镜预设类型 |
| `sort_order` | `INTEGER` | `NOT NULL DEFAULT 0` | 机位排序序号 |

#### 5. `export_records`（导出归档记录表）
| 字段名 | 数据类型 | 约束 | 说明 |
| :--- | :--- | :--- | :--- |
| `id` | `TEXT` | `PRIMARY KEY` | 导出记录主键（`exp_*`） |
| `project_id` | `TEXT` | `FK -> projects.id (CASCADE)` | 所属项目 ID |
| `user_id` | `TEXT` | `FK -> users.id (CASCADE)` | 触发导出的用户 ID（索引 `idx_exports_user_created`） |
| `export_type` | `TEXT` | `NOT NULL` | 导出类型（`json` / `prompt` / `png`） |
| `file_name` | `TEXT` | `NOT NULL` | 下载文件名 |
| `camera_count` / `actor_count` | `INTEGER` | `NOT NULL DEFAULT 0` | 导出时刻的机位与角色数快照 |
| `payload_preview` | `TEXT` | `NOT NULL DEFAULT ''` | 导出内容摘要预览 |
| `created_at` | `TEXT` | `NOT NULL` | 导出时间 |

---

## 五、UI/UX 界面与交互设计稿

### 5.1 视觉规范与工作台原型设计

为避免高亮白底对三维视口与构图判断的视觉干扰，平台采用**暗色电影工业风设计系统**（深邃蓝黑画布 `#090A12` + 分层面板 `#121422` + 电光靛主强调 `#7C83FF` + 同步状态青 `#35D0BA`），并引入降低三维空间认知负荷的交互机制：

- **画中画（PiP）实时取景监视器**：在全局透视编辑的同时实时预览选定机位的最终构图与景别标签。
- **K 帧幽灵虚影与三轴 Gizmo**：关键帧路径点可视化为半透明虚影，点击即可拾取并预览机位姿态。
- **原生无障碍弹窗与安全焦点**：危险删除确认弹窗默认聚焦“保留项目”安全按钮，防止用户误触。

![UI/UX 设计规范与五面板工作台原型图](./diagrams/ui-ux-design-spec.svg)

### 5.2 核心页面高保真实现截图

#### 1. 平台首页（HomePage）
展示品牌定位、实时数据库统计指标、五面板工作台结构预览与精选分镜模板入口：

![平台首页截图](./screenshots/01-home.png)

#### 2. 场景与运镜模板广场（TemplatesPage）
支持多维度分类筛选、关键词检索与“一键使用此模板”云端实例化：

![模板广场截图](./screenshots/02-templates.png)

#### 3. 我的项目与导出归档中心（ProjectsPage）
展示云端分镜工程缩略图、由 `project_shots` 关联查询得到的镜头焦距标签（如 `50mm` / `85mm`），并支持搜索、过滤、新建、重命名、复制、删除与导出记录查询：

![我的项目中心截图](./screenshots/03-projects.png)

#### 4. 全屏 3D 分镜工作台（StudioPage）
集成顶部云端同步栏、A 顶部工具栏、B 左侧资源栏、C 中央 Three.js 视口与画中画取景器、D 右侧光学参数面板及 E 底部时间轴与分镜表：

![3D 分镜工作台截图](./screenshots/04-studio-3d.png)
