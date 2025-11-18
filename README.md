# 宠爱时刻 · 宠物AI写真馆 - 后台管理系统

## 📖 项目介绍

这是「宠爱时刻 · 宠物AI写真馆」小程序的后台管理系统，用于管理用户、订单、套系、景区、优惠券、价格配置等业务数据。

## 🚀 技术栈

- **框架**: Vue 3 (Composition API)
- **UI 组件库**: Element Plus
- **路由管理**: Vue Router 4
- **状态管理**: Pinia
- **HTTP 客户端**: Axios
- **图表库**: ECharts
- **构建工具**: Vite
- **日期处理**: dayjs

## 📦 功能模块

### 核心功能
- 🏠 **数据概览** - 业务数据统计与可视化
- 👥 **用户管理** - 用户信息、余额管理、VIP管理
- 📦 **订单管理** - 订单查询、状态管理、退款处理
- 🎨 **套系管理** - 套系增删改查、图片管理
- 🏛️ **景区管理** - 景区信息管理、坐标配置
- 🎟️ **优惠券管理** - 优惠券创建、发放、使用统计
- 💰 **价格配置** - 动态价格策略设置
- 💳 **财务统计** - 充值记录、消费统计、收入分析

### 系统功能
- 🔐 **权限管理** - 管理员登录验证
- 📊 **数据可视化** - 图表展示业务数据
- 📄 **数据导出** - 支持导出 Excel/CSV

## 🛠️ 开发指南

### 环境要求

- Node.js >= 16.0.0
- npm >= 8.0.0

### 安装依赖

\`\`\`bash
npm install
\`\`\`

### 开发运行

\`\`\`bash
npm run dev
\`\`\`

访问 http://localhost:3000

### 构建部署

\`\`\`bash
npm run build
\`\`\`

构建产物在 `dist` 目录

## 📁 项目结构

\`\`\`
lvpai-admin/
├── public/                 # 静态资源
├── src/
│   ├── api/                # API 接口
│   │   ├── cloudFunction.js   # 云函数调用封装
│   │   ├── user.js            # 用户相关 API
│   │   ├── order.js           # 订单相关 API
│   │   ├── package.js         # 套系相关 API
│   │   └── ...
│   ├── assets/             # 资源文件
│   ├── components/         # 公共组件
│   ├── layout/             # 布局组件
│   ├── router/             # 路由配置
│   ├── store/              # 状态管理
│   ├── utils/              # 工具函数
│   ├── views/              # 页面组件
│   │   ├── Dashboard/      # 数据概览
│   │   ├── Users/          # 用户管理
│   │   ├── Orders/         # 订单管理
│   │   ├── Packages/       # 套系管理
│   │   ├── ScenicAreas/    # 景区管理
│   │   ├── Coupons/        # 优惠券管理
│   │   ├── PriceConfig/    # 价格配置
│   │   └── Finance/        # 财务统计
│   ├── App.vue             # 根组件
│   └── main.js             # 入口文件
├── index.html
├── package.json
├── vite.config.js
└── README.md
\`\`\`

## 🔗 云函数对接

本项目通过微信云开发 SDK 调用小程序的云函数：

\`\`\`javascript
// 示例：调用云函数
import { callCloudFunction } from '@/api/cloudFunction'

const result = await callCloudFunction('adminTools', {
  action: 'getAllUsers',
  page: 1,
  pageSize: 20
})
\`\`\`

## ⚙️ 配置说明

### 云开发环境配置

在 `src/config/index.js` 中配置云开发环境 ID：

\`\`\`javascript
export const CLOUD_ENV_ID = 'your-cloud-env-id'
\`\`\`

### 管理员配置

管理员 openid 在云函数 `adminTools/index.js` 中配置。

## 📝 开发规范

- 使用 Composition API
- 统一使用 `<script setup>` 语法
- 组件命名采用 PascalCase
- 文件命名采用 kebab-case
- API 调用统一使用封装的方法
- 使用 Pinia 管理全局状态

## 🚀 部署方案

### 方案一：Vercel（推荐，免费）

\`\`\`bash
npm install -g vercel
vercel deploy
\`\`\`

### 方案二：阿里云 OSS + CDN

1. 构建项目：`npm run build`
2. 上传 dist 目录到 OSS
3. 配置 CDN 加速

### 方案三：自己的服务器

1. 构建项目：`npm run build`
2. 使用 Nginx 部署静态文件

## 📄 License

MIT

---

**开发时间**: 2025-10
**版本**: v1.0.0

