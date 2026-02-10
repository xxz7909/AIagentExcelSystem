# AI Agent Excel System

<div align="center">

**一体化智能表格处理系统**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)
[![Node.js](https://img.shields.io/badge/Node.js-18+-green.svg)](https://nodejs.org/)
[![Python](https://img.shields.io/badge/Python-3.8+-blue.svg)](https://python.org/)
[![LangChain](https://img.shields.io/badge/LangChain-Latest-orange.svg)](https://langchain.com/)

</div>

## 📋 目录

- [项目简介](#-项目简介)
- [功能特性](#-功能特性)
- [系统架构](#-系统架构)
- [技术栈](#-技术栈)
- [快速开始](#-快速开始)
- [详细文档](#-详细文档)
- [使用示例](#-使用示例)
- [配置说明](#-配置说明)
- [部署指南](#-部署指南)
- [常见问题](#-常见问题)
- [贡献指南](#-贡献指南)
- [许可证](#-许可证)

## 💡 项目简介

AI Agent Excel System 是一个集成了 AI 对话和智能表格处理的现代化 Web 应用。系统通过 LangChain 框架和大语言模型（LLM），能够智能理解用户需求，自动处理、转换和生成 Excel 报表。

### 核心能力

- 🤖 **AI 对话助手**：提供流畅的聊天界面，支持多模型切换
- 📊 **智能表格转换**：从剪贴板读取表格，按需求自动重组生成 Excel
- 🎯 **专业汇总功能**：针对管理报表提供自动填充和计算功能
- 💾 **历史记录**：MongoDB 持久化存储，可追溯历史生成记录
- 🔄 **双后端支持**：Node.js 和 Python 两种实现，灵活选择

## ✨ 功能特性

### 聊天功能
- ✅ 现代化 UI 设计，响应式布局
- ✅ 支持多轮对话，保持上下文
- ✅ 历史记录管理（localStorage）
- ✅ 快捷键支持（Enter 发送，Shift+Enter 换行）
- ✅ 打字机效果显示
- ✅ Markdown 格式支持

### Excel 智能生成
- ✅ 剪贴板表格智能识别
- ✅ 自然语言指令驱动
- ✅ LangChain Agent 自动推理
- ✅ 结构化输出验证
- ✅ 实时预览生成结果
- ✅ 一键下载 Excel 文件

### 管理中心汇总
- ✅ 预定义校区顺序
- ✅ 自动填充缺失数据
- ✅ 智能计算合计/平均
- ✅ 支持多种聚合方式（sum/avg/avg_percent）

### 技术特性
- ✅ 前后端分离架构
- ✅ RESTful API 设计
- ✅ MongoDB 数据持久化
- ✅ 支持多种 AI 模型（OpenAI/DeepSeek/自定义）
- ✅ 完善的错误处理
- ✅ 详细的日志记录

## 🏗 系统架构

```
┌─────────────────┐
│   浏览器客户端   │
│  (HTML/CSS/JS)  │
└────────┬────────┘
         │ HTTP/HTTPS
         ▼
┌─────────────────┐
│  后端服务层      │
│ Node.js/Python  │
└────────┬────────┘
         │
    ┌────┴────┬─────────┐
    ▼         ▼         ▼
┌────────┐ ┌──────┐ ┌──────────┐
│LangChain│ │MongoDB│ │文件系统  │
│ Agent  │ │       │ │(outputs) │
└────────┘ └──────┘ └──────────┘
    │
    ▼
┌─────────┐
│OpenAI/  │
│DeepSeek │
└─────────┘
```

详细架构图请参见 [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)

## 🛠 技术栈

### 前端
- HTML5 / CSS3
- JavaScript (ES6+)
- LocalStorage API

### 后端（Node.js 版）
- Node.js 18+
- Express 4.x
- LangChain.js
- ExcelJS
- MongoDB Driver

### 后端（Python 版）
- Python 3.8+
- FastAPI
- LangChain
- OpenPyXL
- PyMongo
- Uvicorn

### AI 服务
- OpenAI GPT-4o-mini / GPT-3.5
- DeepSeek（兼容 OpenAI API）
- 其他兼容服务

### 数据存储
- MongoDB 6.x
- 文件系统（Excel 文件）

## 🚀 快速开始

### 前提条件

1. **前端**：现代浏览器（Chrome/Firefox/Edge）
2. **后端**：
   - Node.js 18+ （如使用 Node 版）
   - Python 3.8+ （如使用 Python 版）
   - MongoDB 6.0+（可选，无 MongoDB 也可运行）
3. **API 密钥**：OpenAI API Key 或兼容服务的密钥

### 方式一：仅使用前端（聊天功能）

```bash
# 1. 直接用浏览器打开 index.html
open index.html

# 或使用本地服务器
python -m http.server 8000
# 浏览器访问 http://localhost:8000
```

配置 `script.js` 中的 `CONFIG` 对象：
```javascript
const CONFIG = {
    apiType: 'openai',  // 'openai', 'custom', 'mock'
    apiEndpoint: 'https://api.openai.com/v1/chat/completions',
    apiKey: 'your-api-key',
    model: 'gpt-3.5-turbo',
};
```

### 方式二：使用 Node.js 后端

```bash
# 1. 安装依赖
npm install

# 2. 配置环境变量
cp .env.example .env
# 编辑 .env 文件，填入配置

# 3. 启动服务
npm start
# 或开发模式
npm run dev
```

### 方式三：使用 Python 后端

```bash
# 1. 进入后端目录
cd backend

# 2. 创建虚拟环境（推荐）
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate

# 3. 安装依赖
pip install -r requirements.txt

# 4. 配置环境变量（可使用项目根目录的 .env）
# 或在 backend 目录创建 .env

# 5. 启动服务
uvicorn main:app --host 0.0.0.0 --port 3000
# 或使用热重载
uvicorn main:app --reload
```

### 环境变量配置

创建 `.env` 文件：

```bash
# OpenAI API 配置
OPENAI_API_KEY=sk-your-api-key-here
OPENAI_MODEL=gpt-4o-mini
# 使用 DeepSeek 或其他兼容服务
# OPENAI_BASE_URL=https://api.deepseek.com

# MongoDB 配置（可选）
MONGODB_URI=mongodb://localhost:27017
MONGODB_DB=excel_agent

# 服务配置
PORT=3000
NODE_ENV=development
```

### 验证安装

访问健康检查端点：
```bash
curl http://localhost:3000/health
```

应返回：
```json
{
  "status": "ok",
  "service": "Excel Agent API",
  "timestamp": "2026-02-10T..."
}
```

## 📚 详细文档

项目提供了完整的文档：

- **[API 文档](docs/API.md)** - 详细的接口说明、请求/响应示例
- **[架构文档](docs/ARCHITECTURE.md)** - 系统架构、模块设计、部署方案
- **[流程文档](docs/WORKFLOW.md)** - 程序执行流程、业务流程图

## 💻 使用示例

### 示例 1：生成部门平均分表

**输入表格**（从 Excel 复制）：
```
姓名	部门	得分
张三	销售	89
李四	技术	95
王五	销售	78
赵六	技术	92
```

**指令**：
```
计算每个部门的平均分，输出部门和平均分两列，平均分保留1位小数
```

**API 调用**：
```bash
curl -X POST http://localhost:3000/api/generate-excel \
  -H "Content-Type: application/json" \
  -d '{
    "tableText": "姓名\t部门\t得分\n张三\t销售\t89\n李四\t技术\t95\n王五\t销售\t78\n赵六\t技术\t92",
    "instructions": "计算每个部门的平均分，输出部门和平均分两列，平均分保留1位小数"
  }'
```

**输出**：下载 Excel 文件，包含：
```
部门    平均分
销售    83.5
技术    93.5
```

### 示例 2：管理中心汇总

**输入**：
```
校区	在校生人数	班级数量
盛邦	1200	24
冀美	980	20
```

**API 调用**：
```bash
curl -X POST http://localhost:3000/api/fill-management-table \
  -H "Content-Type: application/json" \
  -d '{
    "tableText": "校区\t在校生人数\t班级数量\n盛邦\t1200\t24\n冀美\t980\t20"
  }'
```

**输出**：自动补全 7 个校区的数据并计算合计行

### 示例 3：前端调用

```javascript
async function generateReport() {
  const tableText = document.getElementById('tableInput').value;
  const instructions = document.getElementById('instructionsInput').value;
  
  try {
    const response = await fetch('http://localhost:3000/api/generate-excel', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tableText, instructions })
    });
    
    const result = await response.json();
    
    // 显示预览
    console.log('预览数据:', result.preview);
    
    // 下载文件
    window.location.href = `http://localhost:3000${result.downloadUrl}`;
  } catch (error) {
    console.error('生成失败:', error);
  }
}
```

## ⚙️ 配置说明

### API 类型配置

在 `script.js` 中配置：

```javascript
const CONFIG = {
    // OpenAI 官方
    apiType: 'openai',
    apiEndpoint: 'https://api.openai.com/v1/chat/completions',
    apiKey: 'sk-...',
    
    // 或使用自定义后端
    // apiType: 'custom',
    // apiEndpoint: 'http://localhost:3000/api/chat',
    
    // 或使用模拟模式（测试）
    // apiType: 'mock',
    
    model: 'gpt-3.5-turbo',
    maxTokens: 2000,
    temperature: 0.7,
};
```

### MongoDB 配置

**本地 MongoDB**：
```bash
MONGODB_URI=mongodb://localhost:27017
MONGODB_DB=excel_agent
```

**MongoDB Atlas（云端）**：
```bash
MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/?retryWrites=true&w=majority
MONGODB_DB=excel_agent
```

**无 MongoDB 模式**：
- 不配置 `MONGODB_URI` 或配置错误时，系统自动进入无持久化模式
- 功能正常，只是不会保存元数据

### 使用 DeepSeek

```bash
OPENAI_API_KEY=sk-deepseek-your-key
OPENAI_BASE_URL=https://api.deepseek.com
OPENAI_MODEL=deepseek-chat
```

## 🌐 部署指南

### Docker 部署（推荐）

```dockerfile
# Dockerfile 示例（Node.js 版）
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --production
COPY . .
EXPOSE 3000
CMD ["npm", "start"]
```

```bash
# 构建镜像
docker build -t ai-excel-system .

# 运行容器
docker run -d \
  --name ai-excel \
  -p 3000:3000 \
  -e OPENAI_API_KEY=sk-... \
  -e MONGODB_URI=mongodb://mongo:27017 \
  ai-excel-system
```

### Nginx 反向代理

```nginx
server {
    listen 80;
    server_name your-domain.com;
    
    # 前端静态文件
    location / {
        root /var/www/ai-excel;
        index index.html;
        try_files $uri $uri/ /index.html;
    }
    
    # 后端 API
    location /api/ {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
    
    # 文件下载
    location /download/ {
        proxy_pass http://localhost:3000;
    }
}
```

### PM2 进程管理

```bash
# 安装 PM2
npm install -g pm2

# 启动服务
pm2 start server.js --name ai-excel

# 查看状态
pm2 status

# 查看日志
pm2 logs ai-excel

# 开机自启
pm2 startup
pm2 save
```

### Systemd 服务（Python 版）

创建 `/etc/systemd/system/ai-excel.service`：

```ini
[Unit]
Description=AI Excel System
After=network.target

[Service]
Type=simple
User=www-data
WorkingDirectory=/opt/ai-excel/backend
Environment="PATH=/opt/ai-excel/venv/bin"
ExecStart=/opt/ai-excel/venv/bin/uvicorn main:app --host 0.0.0.0 --port 3000
Restart=always

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload
sudo systemctl enable ai-excel
sudo systemctl start ai-excel
```

## ❓ 常见问题

### Q1: LLM 调用失败，返回 401 错误

**A**: 检查 `OPENAI_API_KEY` 是否正确配置，确认密钥有效且有余额。

### Q2: MongoDB 连接失败

**A**: 
- 确认 MongoDB 服务是否启动：`sudo systemctl status mongod`
- 检查连接字符串格式是否正确
- 系统可在无 MongoDB 的情况下运行，只是不会保存元数据

### Q3: Excel 文件下载 404

**A**:
- 确认 `outputs` 目录存在且有写权限
- 检查文件是否已过期被清理
- 查看文件 ID 是否正确

### Q4: 表格解析错误

**A**:
- 确保从 Office/WPS 复制时使用制表符分隔
- 检查是否有空行或特殊字符
- 尝试手动删除前后空白行

### Q5: 前端无法连接后端

**A**:
- 检查 CORS 配置是否正确
- 确认后端服务是否启动
- 查看浏览器控制台的错误信息

### Q6: 生成的 Excel 格式不符合预期

**A**:
- 使用 `targetColumns` 参数明确指定列定义
- 在 `instructions` 中详细描述格式要求
- 查看 API 返回的 `preview` 数据验证结果

## 🤝 贡献指南

欢迎贡献代码、报告问题或提出建议！

### 贡献流程

1. Fork 本仓库
2. 创建特性分支：`git checkout -b feature/AmazingFeature`
3. 提交更改：`git commit -m 'Add some AmazingFeature'`
4. 推送到分支：`git push origin feature/AmazingFeature`
5. 提交 Pull Request

### 开发规范

- 代码风格：遵循项目现有代码风格
- 提交信息：使用清晰的提交信息
- 测试：确保新功能有适当的测试
- 文档：更新相关文档

### 报告问题

提交 Issue 时请包含：
- 问题描述
- 复现步骤
- 预期行为
- 实际行为
- 环境信息（操作系统、Node.js/Python 版本等）

## 📄 许可证

本项目采用 MIT 许可证。详见 LICENSE 文件。

```
MIT License

Copyright (c) 2026 AI Agent Excel System

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction...
```

## 🙏 致谢

- [LangChain](https://langchain.com/) - 强大的 LLM 应用框架
- [OpenAI](https://openai.com/) - 提供优秀的语言模型
- [DeepSeek](https://deepseek.com/) - 优质的国产大模型
- [FastAPI](https://fastapi.tiangolo.com/) - 现代化的 Python Web 框架
- [Express](https://expressjs.com/) - 简洁的 Node.js Web 框架
- [MongoDB](https://www.mongodb.com/) - 灵活的 NoSQL 数据库

---

<div align="center">

**如果这个项目对你有帮助，请给一个 ⭐️ Star！**

Made with ❤️ by AI Agent Excel System Team

</div>
