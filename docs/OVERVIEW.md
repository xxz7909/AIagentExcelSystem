# 项目概览

本文档提供项目的快速概览，帮助开发者快速了解项目的组织结构。

## 文档导航

### 📘 核心文档
- [README.md](../README.md) - 项目主文档，包含快速开始指南
- [API.md](API.md) - 完整的 API 接口文档
- [ARCHITECTURE.md](ARCHITECTURE.md) - 系统架构和设计文档
- [WORKFLOW.md](WORKFLOW.md) - 程序执行流程和业务流程

### 📁 项目结构

```
AIagentExcelSystem/
├── docs/                    # 文档目录
│   ├── API.md              # API 接口文档
│   ├── ARCHITECTURE.md     # 架构文档
│   ├── WORKFLOW.md         # 流程文档
│   └── OVERVIEW.md         # 本文件
├── backend/                 # Python 后端
│   ├── main.py             # FastAPI 主程序
│   ├── requirements.txt    # Python 依赖
│   └── outputs/            # 生成的 Excel 文件
├── outputs/                 # Node.js 后端生成的文件
├── index.html              # 前端主页面
├── script.js               # 前端逻辑
├── styles.css              # 样式文件
├── server.js               # Node.js 后端主程序
├── package.json            # Node.js 依赖配置
├── config.example.js       # 配置文件示例
├── .gitignore              # Git 忽略规则
├── .env.example            # 环境变量示例（需创建）
└── README.md               # 项目说明文档
```

## 快速链接

### 🚀 快速开始

1. **前端开发**：直接打开 [index.html](../index.html)
2. **Node.js 后端**：运行 `npm install && npm start`
3. **Python 后端**：`cd backend && pip install -r requirements.txt && uvicorn main:app`

### 📖 阅读顺序建议

1. **新用户**：README.md → API.md
2. **开发者**：README.md → ARCHITECTURE.md → WORKFLOW.md → API.md
3. **运维人员**：README.md → ARCHITECTURE.md（部署架构部分）

### 🎯 按需查找

- **想了解功能**：[README.md - 功能特性](../README.md#-功能特性)
- **想快速部署**：[README.md - 快速开始](../README.md#-快速开始)
- **想调用 API**：[API.md](API.md)
- **想理解架构**：[ARCHITECTURE.md](ARCHITECTURE.md)
- **想看执行流程**：[WORKFLOW.md](WORKFLOW.md)
- **遇到问题**：[README.md - 常见问题](../README.md#-常见问题)

## 核心概念

### 系统组成

```
前端 (index.html + script.js)
    ↓ HTTP API
后端 (Node.js / Python)
    ↓ LangChain
LLM (OpenAI / DeepSeek)
    ↓ 处理结果
存储 (MongoDB + 文件系统)
```

### 主要功能流程

1. **聊天对话**：用户输入 → API 调用 → LLM 响应 → 显示结果
2. **Excel 生成**：表格文本 → LangChain 处理 → 生成 Excel → 返回下载链接
3. **管理汇总**：源数据 → 自动填充 → 计算合计 → 生成报表

## 技术栈速览

| 层次 | 技术 | 用途 |
|------|------|------|
| 前端 | HTML/CSS/JS | 用户界面 |
| 后端 | Node.js + Express | Web 服务器（备选） |
| 后端 | Python + FastAPI | Web 服务器（备选） |
| AI | LangChain | Agent 框架 |
| AI | OpenAI/DeepSeek | 大语言模型 |
| 存储 | MongoDB | 元数据存储 |
| 存储 | 文件系统 | Excel 文件存储 |
| 文件 | ExcelJS / OpenPyXL | Excel 生成 |

## 开发指南

### 本地开发环境

1. 克隆项目
2. 安装依赖（Node.js 或 Python）
3. 配置 `.env` 文件
4. 启动服务
5. 浏览器访问 `http://localhost:3000`

### 代码结构

#### 前端 (script.js)
- `CONFIG` - 配置对象
- `state` - 状态管理
- `init()` - 初始化函数
- `handleSendMessage()` - 发送消息处理
- `sendToAPI()` - API 调用

#### 后端 (Node.js - server.js)
- Express 应用配置
- MongoDB 连接
- LangChain 管道
- API 路由处理

#### 后端 (Python - main.py)
- FastAPI 应用
- MongoDB 连接
- LangChain Agent
- API 端点实现

## API 端点速览

| 端点 | 方法 | 功能 |
|------|------|------|
| `/health` | GET | 健康检查 |
| `/api/generate-excel` | POST | 生成自定义 Excel |
| `/api/fill-management-table` | POST | 管理中心汇总 |
| `/download/:fileId` | GET | 下载 Excel 文件 |

详细说明见 [API.md](API.md)

## 配置说明

### 必需配置

```bash
OPENAI_API_KEY=your-api-key    # AI 服务密钥
```

### 可选配置

```bash
OPENAI_BASE_URL=https://...    # 自定义 API 端点
OPENAI_MODEL=gpt-4o-mini       # 模型名称
MONGODB_URI=mongodb://...      # MongoDB 连接
PORT=3000                      # 服务端口
```

## 故障排查

### 常见问题检查清单

- [ ] 环境变量是否正确配置
- [ ] API 密钥是否有效
- [ ] MongoDB 是否正常运行（如使用）
- [ ] 依赖是否完整安装
- [ ] 端口是否被占用
- [ ] 防火墙是否允许访问

### 日志位置

- **Node.js**：控制台输出
- **Python**：控制台输出 + uvicorn 日志
- **前端**：浏览器控制台（F12）

## 扩展开发

### 添加新功能

1. **前端**：在 `script.js` 中添加函数
2. **后端**：在 `server.js` 或 `main.py` 中添加路由
3. **API**：更新 [API.md](API.md) 文档

### 自定义列处理

编辑 `backend/main.py` 中的 `COLUMN_SPECS` 或 `server.js` 中的对应配置。

### 添加新模型

在 `.env` 中配置：
```bash
OPENAI_BASE_URL=your-provider-url
OPENAI_MODEL=your-model-name
```

## 测试

### 手动测试

```bash
# 测试健康检查
curl http://localhost:3000/health

# 测试 Excel 生成
curl -X POST http://localhost:3000/api/generate-excel \
  -H "Content-Type: application/json" \
  -d '{"tableText":"姓名\t得分\n张三\t89","instructions":"排序"}'
```

### 前端测试

1. 打开浏览器开发者工具（F12）
2. 查看 Console 和 Network 标签
3. 测试发送消息和表格生成功能

## 部署检查清单

- [ ] 环境变量已配置
- [ ] 依赖已安装
- [ ] MongoDB 已配置（如使用）
- [ ] 防火墙规则已设置
- [ ] SSL 证书已配置（生产环境）
- [ ] 日志系统已配置
- [ ] 监控系统已配置
- [ ] 备份策略已确定

## 参与贡献

欢迎提交 Issue 和 Pull Request！

1. Fork 项目
2. 创建特性分支
3. 提交变更
4. 推送到分支
5. 创建 Pull Request

详见 [README.md - 贡献指南](../README.md#-贡献指南)

## 获取帮助

- 查看 [常见问题](../README.md#-常见问题)
- 阅读 [API 文档](API.md)
- 检查 [架构文档](ARCHITECTURE.md)
- 提交 GitHub Issue

## 版本信息

- **当前版本**：0.1.0
- **更新日期**：2026-02-10
- **兼容性**：
  - Node.js 18+
  - Python 3.8+
  - MongoDB 6.0+

---

**文档最后更新**：2026-02-10
