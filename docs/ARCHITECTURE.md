# 项目架构文档

## 1. 系统架构图

### 整体架构

```mermaid
graph TB
    subgraph "前端层"
        A[浏览器 Browser]
        B[index.html - 聊天界面]
        C[script.js - 前端逻辑]
        D[styles.css - 样式]
    end
    
    subgraph "后端服务层"
        E[Node.js 服务<br/>server.js]
        F[Python 服务<br/>backend/main.py]
    end
    
    subgraph "AI服务层"
        G[LangChain Agent]
        H[OpenAI GPT API<br/>或兼容服务<br/>DeepSeek等]
    end
    
    subgraph "数据层"
        I[MongoDB<br/>excel_jobs集合]
        J[本地存储<br/>localStorage]
        K[文件系统<br/>outputs/]
    end
    
    A -->|HTTP请求| B
    B --> C
    C -->|聊天API| E
    C -->|Excel生成API| E
    C -->|Excel生成API| F
    C -->|聊天历史| J
    
    E --> G
    F --> G
    G -->|LLM调用| H
    
    E -->|记录元数据| I
    F -->|记录元数据| I
    E -->|生成Excel| K
    F -->|生成Excel| K
    
    E -->|返回下载链接| C
    F -->|返回下载链接| C
```

### 技术栈

```mermaid
graph LR
    subgraph "前端技术"
        A1[HTML5]
        A2[CSS3]
        A3[JavaScript ES6+]
        A4[LocalStorage API]
    end
    
    subgraph "后端技术 - Node版"
        B1[Node.js]
        B2[Express]
        B3[LangChain.js]
        B4[ExcelJS]
    end
    
    subgraph "后端技术 - Python版"
        C1[Python 3]
        C2[FastAPI]
        C3[LangChain]
        C4[OpenPyXL]
    end
    
    subgraph "数据存储"
        D1[MongoDB]
        D2[文件系统]
    end
    
    subgraph "AI服务"
        E1[OpenAI API]
        E2[DeepSeek]
        E3[其他兼容服务]
    end
```

## 2. 核心模块设计

### 2.1 前端模块

```mermaid
classDiagram
    class ChatInterface {
        +messagesContainer
        +messageInput
        +sendBtn
        +chatHistory
        +handleSendMessage()
        +addMessage()
        +formatMessage()
    }
    
    class StateManager {
        +messages[]
        +currentChatId
        +chatHistory[]
        +isWaiting
        +loadChatHistory()
        +saveChatHistory()
    }
    
    class APIClient {
        +CONFIG
        +sendToAPI()
        +callOpenAI()
        +callCustomAPI()
        +mockResponse()
    }
    
    ChatInterface --> StateManager
    ChatInterface --> APIClient
```

### 2.2 后端模块（Node.js版）

```mermaid
classDiagram
    class ExpressServer {
        +app
        +PORT
        +routes
        +middleware
        +startServer()
    }
    
    class LangChainPipeline {
        +transformChain
        +outputParser
        +buildModel()
        +parseClipboardTable()
    }
    
    class ExcelGenerator {
        +writeExcel()
        +formatCell()
        +OUTPUT_DIR
    }
    
    class MongoDBClient {
        +mongoClient
        +mongoCollection
        +initMongo()
        +saveJob()
    }
    
    ExpressServer --> LangChainPipeline
    ExpressServer --> ExcelGenerator
    ExpressServer --> MongoDBClient
```

### 2.3 后端模块（Python版）

```mermaid
classDiagram
    class FastAPIApp {
        +app
        +routes
        +middleware
        +startup_event()
    }
    
    class LangChainAgent {
        +build_llm()
        +run_agent()
        +parse_clipboard_table()
        +transform_prompt
    }
    
    class ExcelService {
        +write_excel()
        +_to_number()
        +_build_management_center_summary()
    }
    
    class MongoService {
        +mongo_client
        +mongo_db
        +insert_job()
    }
    
    FastAPIApp --> LangChainAgent
    FastAPIApp --> ExcelService
    FastAPIApp --> MongoService
```

## 3. 数据流架构

### 3.1 聊天功能数据流

```mermaid
sequenceDiagram
    actor User
    participant Frontend
    participant LocalStorage
    participant Backend
    participant LLM
    
    User->>Frontend: 输入消息
    Frontend->>Frontend: 验证输入
    Frontend->>LocalStorage: 保存消息历史
    Frontend->>Backend: POST /api/chat
    Backend->>LLM: 调用AI模型
    LLM-->>Backend: 返回响应
    Backend-->>Frontend: 返回AI回答
    Frontend->>LocalStorage: 保存AI响应
    Frontend->>User: 显示AI回答
```

### 3.2 Excel生成数据流

```mermaid
sequenceDiagram
    actor User
    participant Frontend
    participant Backend
    participant LangChain
    participant LLM
    participant MongoDB
    participant FileSystem
    
    User->>Frontend: 粘贴表格+指令
    Frontend->>Backend: POST /api/generate-excel
    Backend->>Backend: 解析表格文本
    Backend->>LangChain: 构建prompt
    LangChain->>LLM: 请求数据转换
    LLM-->>LangChain: 返回结构化数据
    LangChain-->>Backend: 返回TableResult
    Backend->>FileSystem: 生成Excel文件
    Backend->>MongoDB: 保存元数据
    Backend-->>Frontend: 返回下载链接
    Frontend->>User: 显示预览+下载按钮
    User->>Backend: GET /download/:fileId
    Backend-->>User: 下载Excel文件
```

## 4. 部署架构

### 单机部署

```mermaid
graph TB
    subgraph "服务器"
        A[Nginx 反向代理]
        B[Node.js/Python 后端服务]
        C[MongoDB]
        D[文件存储 /outputs]
    end
    
    E[用户浏览器] -->|HTTPS| A
    A -->|静态文件| E
    A -->|API请求| B
    B --> C
    B --> D
    B -->|外部API| F[OpenAI/DeepSeek]
```

### 分布式部署

```mermaid
graph TB
    subgraph "负载均衡层"
        LB[负载均衡器]
    end
    
    subgraph "Web服务层"
        W1[Web服务器1]
        W2[Web服务器2]
    end
    
    subgraph "应用服务层"
        A1[后端服务1]
        A2[后端服务2]
        A3[后端服务3]
    end
    
    subgraph "数据层"
        DB[(MongoDB集群)]
        FS[共享文件存储<br/>NFS/OSS]
    end
    
    Users[用户] --> LB
    LB --> W1
    LB --> W2
    W1 --> A1
    W1 --> A2
    W2 --> A2
    W2 --> A3
    A1 --> DB
    A2 --> DB
    A3 --> DB
    A1 --> FS
    A2 --> FS
    A3 --> FS
```

## 5. 安全架构

```mermaid
graph TB
    subgraph "安全层"
        A[HTTPS/TLS]
        B[API密钥验证]
        C[CORS策略]
        D[输入验证]
        E[环境变量隔离]
    end
    
    subgraph "应用层"
        F[前端应用]
        G[后端服务]
    end
    
    subgraph "数据保护"
        H[MongoDB认证]
        I[文件访问控制]
        J[敏感信息加密]
    end
    
    F -.->|受] A
    F -.->|受限| C
    G -.->|使用| B
    G -.->|实施| D
    G -.->|使用| E
    G --> H
    G --> I
    G --> J
```

## 6. 扩展性设计

### 支持的扩展点

1. **AI模型扩展**
   - 支持多种OpenAI兼容API
   - 可切换不同模型（GPT-3.5/GPT-4/DeepSeek等）
   - 支持自定义API端点

2. **存储扩展**
   - MongoDB可替换为其他NoSQL数据库
   - 文件存储可迁移至云端（OSS/S3）
   - 支持添加Redis缓存层

3. **功能扩展**
   - 可添加更多表格处理规则
   - 支持自定义业务逻辑
   - 可集成更多文件格式（CSV, PDF等）

4. **部署扩展**
   - 支持Docker容器化
   - 支持Kubernetes编排
   - 支持微服务拆分

## 7. 性能优化架构

```mermaid
graph LR
    subgraph "前端优化"
        A1[资源压缩]
        A2[懒加载]
        A3[LocalStorage缓存]
    end
    
    subgraph "后端优化"
        B1[连接池]
        B2[异步处理]
        B3[流式响应]
    end
    
    subgraph "数据库优化"
        C1[索引优化]
        C2[查询优化]
        C3[连接复用]
    end
    
    subgraph "缓存层"
        D1[Redis缓存]
        D2[CDN加速]
    end
```

## 8. 监控与日志

```mermaid
graph TB
    subgraph "应用监控"
        A[性能监控]
        B[错误追踪]
        C[API调用统计]
    end
    
    subgraph "基础监控"
        D[服务器监控]
        E[数据库监控]
        F[网络监控]
    end
    
    subgraph "日志系统"
        G[应用日志]
        H[访问日志]
        I[错误日志]
    end
    
    subgraph "告警系统"
        J[实时告警]
        K[日报/周报]
    end
    
    A --> J
    B --> J
    D --> J
    E --> J
    G --> K
    H --> K
    I --> K
```
