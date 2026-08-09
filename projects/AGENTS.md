# CellForge - 线上电芯设计平台

## 项目概览
专业电芯设计与仿真平台，支持多项目管理、四级层级化结构（项目→阶段→组别→方案）、设计方案推送试制、检测数据采集与报告生成、方案对比与智能分析。

## 技术栈
- **Framework**: Next.js 16 (App Router)
- **Core**: React 19
- **Language**: TypeScript 5
- **UI 组件**: shadcn/ui (基于 Radix UI)
- **Styling**: Tailwind CSS 4
- **图表**: Recharts
- **主题**: 深色工业风格

## 文件结构
```
src/
├── app/
│   ├── layout.tsx              # 根布局，含 StoreProvider + Sidebar
│   ├── page.tsx                # 工作台首页
│   ├── globals.css             # 全局样式（深色主题 + CSS 变量）
│   ├── designer/page.tsx       # 电芯设计器页面
│   ├── library/page.tsx        # 设计库页面
│   ├── compare/page.tsx        # 对比分析页面
│   ├── projects/page.tsx       # 项目管理页面（四级层级）
│   ├── trial/page.tsx          # 推送试制页面
│   ├── reports/page.tsx        # 检测报告页面
│   ├── analysis/page.tsx       # 智能分析页面
│   ├── agent/page.tsx          # AI 助手页面
│   └── api/agent/route.ts      # AI Agent 后端 API（SSE 流式）
├── components/
│   ├── layout/sidebar.tsx      # 侧边栏导航（分组）
│   ├── cell-viewer.tsx         # 3D 电芯可视化组件
│   ├── parameter-panel.tsx     # 参数配置面板
│   ├── performance-panel.tsx   # 性能指标与图表面板
│   ├── dashboard.tsx           # 工作台仪表盘
│   ├── designer.tsx            # 电芯设计器主界面
│   ├── library.tsx             # 设计库列表/网格
│   └── compare-view.tsx        # 对比分析视图
│   └── agent-chat.tsx          # AI 助手聊天组件
│   └── floating-ai.tsx         # 悬浮 AI 图标与全局聊天面板
├── lib/
│   ├── types.ts                # 类型定义与常量（含项目/阶段/组别/工单/报告）
│   ├── store.tsx               # 全局状态管理（React Context + localStorage）
│   ├── agent-skills.ts         # AI Agent 技能定义与数据查询
│   ├── cell-calculations.ts    # 电芯性能计算引擎
│   └── utils.ts                # 工具函数
```

## 核心模块说明

### 1. 多维度项目与方案管理 (projects)
- 四级层级结构：项目 → 阶段 → 组别 → 方案
- 项目层：研发项目立项信息（目标、时间、预算、团队）
- 阶段层：项目批准 → 方案批准 → 设计冻结 → 工艺冻结 → 量产批准
- 组别层：按化学体系划分（LFP/NMC/NCA/LCO/LTO/Na-ion）
- 方案层：含 BOM 信息、工艺参数、设计版本

### 2. 设计方案推送试制 (trial)
- 一键推送方案至 PTO/MES 系统
- 试制工单管理（工单号、数量、状态跟踪）
- BOM 物料清单与投料防错规则
- 关键工艺参数阈值（供设备端自动加载）
- 检测计划（PCC/TVC 测试项）

### 3. 检测数据自动采集与报告 (reports)
- 检测数据表（电芯码、批次码、测试类型、状态）
- 数据治理统计（良率、合格率）
- 报告生成（容量衰减、dQ/dV、DCIR vs 循环、综合报告）
- 可视化图表（容量保持率曲线、DCIR 趋势图）

### 4. 方案对比与智能分析 (analysis)
- 多方案选择与横向对比
- 多维性能雷达图
- 性能预测（容量保持率趋势）
- 成本对比分析
- ROI 评估（年度节省、效率提升、研发周期缩短、良率提升）

### 5. AI 智能助手 (agent)
- 基于大语言模型的电芯设计专业助手
- **Function Calling 意图分类**：LLM 自动识别用户意图并路由到对应技能
- **LLM 推理推荐**：设计推荐技能由 LLM 基于平台全部方案数据做专业推理，而非规则打分
- SSE 流式输出（打字机效果）
- 7 大技能：设计推荐（LLM推理）、性能分析、成本估算、工艺优化、数据查询、体系对比、衰减分析
- 技能结果可视化（表格/卡片/列表）
- 悬浮 AI 图标（全局可访问）
- 快捷问题模板（方案推荐、体系对比、衰减分析、工艺优化）
- 多轮对话上下文管理
- 后端 API：/api/agent（POST，SSE 流式响应）
- 使用 coze-coding-dev-sdk 的 LLMClient 调用 doubao-seed-2-0-lite 模型

### types.ts
- 电芯设计数据模型：化学体系、结构形式、尺寸、电气参数、材料参数
- 项目管理数据模型：Project、Phase、CellGroup
- 试制工单：TrialWorkOrder、TestPlanItem
- 检测数据：TestRecord、TestReport
- BOM 与工艺参数：BomItem、ProcessParam

### store.tsx
- React Context 全局状态管理
- 设计方案 CRUD + 项目管理 + 工单管理 + 检测数据
- localStorage 持久化
- 预设数据：3 个项目、4 个组别、6 个方案、3 个工单、20 条检测记录

### cell-calculations.ts
- `calculatePerformance()`: 根据设计参数计算能量、能量密度、体积、重量、循环寿命
- `generateDischargeCurve()`: 生成放电曲线数据
- `generateCycleLifeData()`: 生成循环衰减数据
- `generateRateCapabilityData()`: 生成倍率性能数据
- `getChemistryColor()`: 获取化学体系颜色

## 页面功能

### 工作台 (/)
- 统计卡片：项目数、方案数、工单数、平均能量密度
- 化学体系分布
- 设计方案列表（搜索、编辑、复制、删除）

### 项目管理 (/projects)
- 项目列表（状态、进度条）
- 项目详情（目标、时间、预算、团队）
- 开发阶段流水线（5 个阶段可视化）
- 研发组别管理

### 电芯设计器 (/designer)
- 三栏布局：参数面板 | 3D 可视化 | 性能面板
- 参数配置：化学体系、结构形式、尺寸、电气参数、材料参数
- 3D 可视化：拖拽旋转、缩放、分解视图
- 性能面板：核心指标、放电曲线、循环衰减、倍率性能
- BOM 管理、工艺参数配置

### 推送试制 (/trial)
- 工单列表与详情
- 推送对话框（选择方案、数量、目标系统）
- BOM 物料清单展示
- 工艺参数阈值展示
- 检测计划跟踪

### 检测报告 (/reports)
- 检测数据表格（搜索、统计）
- 报告生成（选择方案与报告类型）
- 报告详情（容量衰减曲线、DCIR 趋势图）

### 设计库 (/library)
- 网格/列表双视图
- 搜索与化学体系筛选

### 对比分析 (/compare)
- 多选方案对比
- 核心指标对比表格
- 放电曲线叠加对比

### 智能分析 (/analysis)
- 方案选择器
- ROI 评估卡片
- 多维性能雷达图
- 性能预测趋势图
- 成本对比柱状图

### AI 助手 (/agent)
- 聊天式交互界面（流式输出）
- 快捷问题模板（方案推荐、体系对比、衰减分析、工艺优化）
- 多轮对话上下文
- 清空对话功能
- 专业电芯设计领域知识（化学体系、结构设计、性能分析、工艺优化）

## 开发命令
- `pnpm dev` - 启动开发服务器
- `pnpm build` - 构建生产版本
- `pnpm ts-check` - TypeScript 类型检查
- `pnpm lint` - ESLint 检查
