# 程序执行流程文档

## 1. 系统启动流程

### 1.1 前端启动流程

```mermaid
flowchart TD
    Start([用户打开网页]) --> LoadHTML[加载 index.html]
    LoadHTML --> LoadCSS[加载 styles.css]
    LoadCSS --> LoadJS[加载 script.js]
    LoadJS --> InitApp[执行 init 函数]
    InitApp --> LoadHistory[从 localStorage 加载聊天历史]
    LoadHistory --> SetupListeners[设置事件监听器]
    SetupListeners --> Ready([前端就绪])
    
    style Start fill:#e1f5e1
    style Ready fill:#e1f5e1
```

### 1.2 Node.js 后端启动流程

```mermaid
flowchart TD
    Start([启动命令: npm start]) --> LoadEnv[加载 .env 配置]
    LoadEnv --> InitExpress[初始化 Express 应用]
    InitExpress --> SetupCORS[配置 CORS 中间件]
    SetupCORS --> InitMongo{连接 MongoDB}
    InitMongo -->|成功| MongoReady[MongoDB 就绪]
    InitMongo -->|失败| MongoWarn[警告：无持久化]
    MongoReady --> CreateOutputDir[创建 outputs 目录]
    MongoWarn --> CreateOutputDir
    CreateOutputDir --> InitLangChain[初始化 LangChain]
    InitLangChain --> SetupRoutes[注册路由]
    SetupRoutes --> StartServer[启动服务器监听]
    StartServer --> Ready([后端就绪<br/>监听端口 3000])
    
    style Start fill:#e1f5e1
    style Ready fill:#e1f5e1
    style MongoWarn fill:#fff3cd
```

### 1.3 Python 后端启动流程

```mermaid
flowchart TD
    Start([启动命令: uvicorn main:app]) --> LoadEnv[加载 .env 配置]
    LoadEnv --> InitFastAPI[初始化 FastAPI 应用]
    InitFastAPI --> SetupCORS[配置 CORS 中间件]
    SetupCORS --> InitMongo{连接 MongoDB}
    InitMongo -->|成功| MongoReady[MongoDB 就绪]
    InitMongo -->|失败| MongoWarn[警告：无持久化]
    MongoReady --> CreateOutputDir[创建 outputs 目录]
    MongoWarn --> CreateOutputDir
    CreateOutputDir --> InitLangChain[初始化 LangChain Agent]
    InitLangChain --> RegisterRoutes[注册 API 路由]
    RegisterRoutes --> StartUvicorn[Uvicorn 启动]
    StartUvicorn --> Ready([后端就绪<br/>监听端口 3000])
    
    style Start fill:#e1f5e1
    style Ready fill:#e1f5e1
    style MongoWarn fill:#fff3cd
```

## 2. 用户交互流程

### 2.1 聊天对话流程

```mermaid
flowchart TD
    Start([用户输入消息]) --> CheckEmpty{消息是否为空}
    CheckEmpty -->|是| End1([结束])
    CheckEmpty -->|否| HideWelcome[隐藏欢迎消息]
    HideWelcome --> AddUserMsg[添加用户消息到界面]
    AddUserMsg --> ClearInput[清空输入框]
    ClearInput --> ShowTyping[显示 AI 正在输入...]
    ShowTyping --> DisableBtn[禁用发送按钮]
    DisableBtn --> CallAPI[调用 API]
    
    CallAPI --> CheckAPIType{API 类型}
    CheckAPIType -->|OpenAI| CallOpenAI[调用 OpenAI API]
    CheckAPIType -->|Custom| CallCustom[调用自定义 API]
    CheckAPIType -->|Mock| MockResponse[返回模拟响应]
    
    CallOpenAI --> APIResult
    CallCustom --> APIResult
    MockResponse --> APIResult
    
    APIResult{请求成功?}
    APIResult -->|是| RemoveTyping[移除输入提示]
    APIResult -->|否| ShowError[显示错误消息]
    
    RemoveTyping --> AddAIMsg[添加 AI 响应到界面]
    ShowError --> AddErrorMsg[添加错误消息]
    
    AddAIMsg --> SaveHistory[保存到 localStorage]
    AddErrorMsg --> SaveHistory
    SaveHistory --> EnableBtn[启用发送按钮]
    EnableBtn --> ScrollBottom[滚动到底部]
    ScrollBottom --> End2([流程结束])
    
    style Start fill:#e1f5e1
    style End1 fill:#ffe1e1
    style End2 fill:#e1f5e1
    style ShowError fill:#ffe1e1
```

### 2.2 新建对话流程

```mermaid
flowchart TD
    Start([点击新对话按钮]) --> CheckUnsaved{当前对话<br/>是否已保存}
    CheckUnsaved -->|否| SaveCurrent[保存当前对话]
    CheckUnsaved -->|是| ResetState[重置对话状态]
    SaveCurrent --> ResetState
    ResetState --> ClearMessages[清空消息列表]
    ClearMessages --> ShowWelcome[显示欢迎消息]
    ShowWelcome --> GenNewID[生成新对话 ID]
    GenNewID --> UpdateHistory[更新对话历史列表]
    UpdateHistory --> End([新对话就绪])
    
    style Start fill:#e1f5e1
    style End fill:#e1f5e1
```

## 3. Excel 生成核心流程

### 3.1 完整 Excel 生成流程

```mermaid
flowchart TD
    Start([用户提交表格请求]) --> ValidateInput{验证输入}
    ValidateInput -->|失败| ReturnError1[返回 400 错误]
    ValidateInput -->|成功| ParseTable[解析表格文本]
    
    ParseTable --> SplitLines[按行分割文本]
    SplitLines --> SplitColumns[按制表符分割列]
    SplitColumns --> DetectHeader{检测表头}
    DetectHeader -->|有表头| UseHeader[使用第一行作为表头]
    DetectHeader -->|无表头| GenHeader[生成默认表头 col_1, col_2...]
    
    UseHeader --> BuildRows
    GenHeader --> BuildRows
    BuildRows[构建行对象数组] --> PreparePrompt[准备 LangChain Prompt]
    
    PreparePrompt --> FormatData[格式化源数据为 JSON]
    FormatData --> AddInstructions[添加用户指令]
    AddInstructions --> AddColumns[添加目标列定义]
    AddColumns --> CallLLM[调用 LLM API]
    
    CallLLM --> LLMProcess{LLM 处理}
    LLMProcess -->|失败| ReturnError2[返回 500 错误]
    LLMProcess -->|成功| ParseOutput[解析结构化输出]
    
    ParseOutput --> ValidateOutput{验证输出格式}
    ValidateOutput -->|失败| ReturnError3[返回格式错误]
    ValidateOutput -->|成功| CreateExcel[创建 Excel 工作簿]
    
    CreateExcel --> WriteHeaders[写入表头]
    WriteHeaders --> WriteRows[写入数据行]
    WriteRows --> FormatCells[格式化单元格]
    FormatCells --> AdjustWidth[调整列宽]
    AdjustWidth --> GenFileID[生成唯一文件 ID]
    GenFileID --> SaveFile[保存 Excel 文件]
    
    SaveFile --> SaveMongo{MongoDB 可用?}
    SaveMongo -->|是| InsertDB[插入元数据]
    SaveMongo -->|否| SkipDB[跳过持久化]
    
    InsertDB --> BuildResponse
    SkipDB --> BuildResponse
    BuildResponse[构建响应对象] --> GenPreview[生成数据预览]
    GenPreview --> ReturnSuccess[返回成功响应]
    ReturnSuccess --> End([流程结束])
    
    ReturnError1 --> End
    ReturnError2 --> End
    ReturnError3 --> End
    
    style Start fill:#e1f5e1
    style End fill:#e1f5e1
    style ReturnError1 fill:#ffe1e1
    style ReturnError2 fill:#ffe1e1
    style ReturnError3 fill:#ffe1e1
    style ReturnSuccess fill:#e1ffe1
```

### 3.2 LangChain Agent 处理流程

```mermaid
flowchart TD
    Start([接收处理请求]) --> BuildLLM[构建 ChatOpenAI 实例]
    BuildLLM --> CheckBaseURL{配置 Base URL?}
    CheckBaseURL -->|是| UseCustomURL[使用自定义端点<br/>DeepSeek等]
    CheckBaseURL -->|否| UseOpenAI[使用 OpenAI 默认端点]
    
    UseCustomURL --> CreateChain
    UseOpenAI --> CreateChain
    CreateChain[创建处理链] --> PrepareInput[准备输入数据]
    
    PrepareInput --> LimitRows{行数限制}
    LimitRows -->|超过150行| TruncateRows[截取前150行]
    LimitRows -->|未超过| ConvertJSON
    TruncateRows --> ConvertJSON[转换为 JSON 字符串]
    
    ConvertJSON --> BuildPayload[构建 Payload]
    BuildPayload --> AddRawTable[添加源表格数据]
    AddRawTable --> AddHeaders[添加检测到的表头]
    AddHeaders --> AddInstructions[添加用户指令]
    AddInstructions --> AddTargetCols[添加目标列定义]
    AddTargetCols --> AddFormatInst[添加格式化指令]
    
    AddFormatInst --> InvokeChain[调用 Chain.invoke]
    InvokeChain --> SendToLLM[发送到 LLM]
    SendToLLM --> WaitResponse[等待响应]
    
    WaitResponse --> ParseResponse{解析响应}
    ParseResponse -->|失败| ThrowError[抛出解析错误]
    ParseResponse -->|成功| ValidateSchema{验证 Schema}
    
    ValidateSchema -->|失败| ThrowSchemaError[抛出 Schema 错误]
    ValidateSchema -->|成功| ExtractResult[提取结构化结果]
    
    ExtractResult --> ReturnResult[返回 TableResult]
    ReturnResult --> End([处理完成])
    
    ThrowError --> End
    ThrowSchemaError --> End
    
    style Start fill:#e1f5e1
    style End fill:#e1f5e1
    style ThrowError fill:#ffe1e1
    style ThrowSchemaError fill:#ffe1e1
```

### 3.3 特殊功能：管理中心汇总流程

```mermaid
flowchart TD
    Start([接收汇总请求]) --> ParseInput[解析输入表格]
    ParseInput --> GetCampuses{指定校区列表?}
    GetCampuses -->|是| UseCustom[使用用户指定校区]
    GetCampuses -->|否| UseDefault[使用默认7个校区]
    
    UseCustom --> ExtractData
    UseDefault --> ExtractData
    ExtractData[从源表格提取数据] --> CreateMap[创建校区->数据映射]
    
    CreateMap --> LoopCampuses[遍历校区列表]
    LoopCampuses --> CheckExists{校区数据存在?}
    CheckExists -->|是| FillData[填充实际数据]
    CheckExists -->|否| FillZero[填充零值]
    
    FillData --> NextCampus
    FillZero --> NextCampus
    NextCampus{还有校区?}
    NextCampus -->|是| LoopCampuses
    NextCampus -->|否| CalcSummary[计算合计/平均行]
    
    CalcSummary --> LoopColumns[遍历列定义]
    LoopColumns --> CheckAgg{聚合类型}
    CheckAgg -->|sum| CalcSum[计算总和]
    CheckAgg -->|avg| CalcAvg[计算平均值]
    CheckAgg -->|avg_percent| CalcAvgPercent[计算平均百分比]
    CheckAgg -->|null| SkipCalc[跳过计算]
    
    CalcSum --> NextColumn
    CalcAvg --> NextColumn
    CalcAvgPercent --> NextColumn
    SkipCalc --> NextColumn
    NextColumn{还有列?}
    NextColumn -->|是| LoopColumns
    NextColumn -->|否| AddSummaryRow[添加合计行]
    
    AddSummaryRow --> FormatOutput[格式化输出]
    FormatOutput --> End([返回完整表格])
    
    style Start fill:#e1f5e1
    style End fill:#e1f5e1
```

## 4. 文件下载流程

```mermaid
flowchart TD
    Start([用户点击下载链接]) --> SendRequest[发送 GET 请求]
    SendRequest --> ParseFileID[解析文件 ID]
    ParseFileID --> BuildPath[构建文件路径]
    BuildPath --> CheckExists{文件存在?}
    
    CheckExists -->|否| Return404[返回 404 错误]
    CheckExists -->|是| CheckExpired{文件过期?}
    
    CheckExpired -->|是| Return410[返回 410 Gone]
    CheckExpired -->|否| SetHeaders[设置响应头]
    
    SetHeaders --> SetContentType[Content-Type:<br/>application/vnd.openxmlformats...]
    SetContentType --> SetDisposition[Content-Disposition:<br/>attachment; filename=...]
    SetDisposition --> StreamFile[流式发送文件]
    StreamFile --> End([下载完成])
    
    Return404 --> End
    Return410 --> End
    
    style Start fill:#e1f5e1
    style End fill:#e1f5e1
    style Return404 fill:#ffe1e1
    style Return410 fill:#ffe1e1
```

## 5. 数据持久化流程

### 5.1 MongoDB 记录保存流程

```mermaid
flowchart TD
    Start([准备保存数据]) --> CheckConnection{MongoDB<br/>已连接?}
    CheckConnection -->|否| LogWarning[记录警告日志]
    CheckConnection -->|是| PrepareDoc[准备文档对象]
    
    LogWarning --> End1([跳过持久化])
    
    PrepareDoc --> AddFileID[添加文件 ID]
    AddFileID --> AddColumns[添加列定义]
    AddColumns --> AddRowCount[添加行数]
    AddRowCount --> AddTimestamp[添加时间戳]
    AddTimestamp --> AddSource{包含源数据?}
    
    AddSource -->|是| AddTableText[添加 tableText]
    AddSource -->|否| SkipSource
    AddTableText --> AddInstructions
    SkipSource --> AddInstructions
    AddInstructions[添加 instructions] --> InsertOne[执行 insertOne]
    
    InsertOne --> CheckResult{插入成功?}
    CheckResult -->|是| End2([保存成功])
    CheckResult -->|否| LogError[记录错误]
    LogError --> End3([保存失败])
    
    style Start fill:#e1f5e1
    style End1 fill:#fff3cd
    style End2 fill:#e1ffe1
    style End3 fill:#ffe1e1
```

### 5.2 LocalStorage 保存流程（前端）

```mermaid
flowchart TD
    Start([触发保存事件]) --> CheckBrowser{浏览器支持<br/>localStorage?}
    CheckBrowser -->|否| End1([跳过保存])
    CheckBrowser -->|是| GetState[获取当前状态]
    
    GetState --> BuildChatObj[构建聊天对象]
    BuildChatObj --> AddID[添加聊天 ID]
    AddID --> AddTimestamp[添加时间戳]
    AddTimestamp --> AddMessages[添加消息数组]
    AddMessages --> FindExisting{查找已存在?}
    
    FindExisting -->|是| UpdateExisting[更新已存在记录]
    FindExisting -->|否| AddNew[添加新记录]
    
    UpdateExisting --> CheckLimit
    AddNew --> CheckLimit
    CheckLimit{超过数量限制?}
    CheckLimit -->|是| RemoveOldest[删除最旧记录]
    CheckLimit -->|否| Stringify
    
    RemoveOldest --> Stringify
    Stringify[序列化为 JSON] --> TryCatch{Try-Catch}
    TryCatch -->|成功| SaveStorage[保存到 localStorage]
    TryCatch -->|失败| LogError[记录错误]
    
    SaveStorage --> End2([保存成功])
    LogError --> End3([保存失败])
    
    style Start fill:#e1f5e1
    style End1 fill:#fff3cd
    style End2 fill:#e1ffe1
    style End3 fill:#ffe1e1
```

## 6. 错误处理流程

```mermaid
flowchart TD
    Start([捕获错误]) --> CheckType{错误类型}
    
    CheckType -->|网络错误| HandleNetwork[处理网络错误]
    CheckType -->|API错误| HandleAPI[处理 API 错误]
    CheckType -->|解析错误| HandleParse[处理解析错误]
    CheckType -->|验证错误| HandleValidation[处理验证错误]
    CheckType -->|系统错误| HandleSystem[处理系统错误]
    
    HandleNetwork --> LogError[记录错误日志]
    HandleAPI --> LogError
    HandleParse --> LogError
    HandleValidation --> LogError
    HandleSystem --> LogError
    
    LogError --> CheckLevel{严重程度}
    CheckLevel -->|警告| SendWarning[发送警告消息]
    CheckLevel -->|错误| SendError[发送错误消息]
    CheckLevel -->|致命| SendFatal[发送致命错误]
    
    SendWarning --> UserNotify[通知用户]
    SendError --> UserNotify
    SendFatal --> UserNotify
    
    UserNotify --> CheckRecoverable{可恢复?}
    CheckRecoverable -->|是| Retry[提供重试选项]
    CheckRecoverable -->|否| ShowError[显示错误信息]
    
    Retry --> End([流程结束])
    ShowError --> End
    
    style Start fill:#ffe1e1
    style End fill:#fff3cd
```

## 7. 定时清理流程（可选）

```mermaid
flowchart TD
    Start([定时任务触发]) --> ScanOutputDir[扫描 outputs 目录]
    ScanOutputDir --> GetFiles[获取所有文件列表]
    GetFiles --> LoopFiles[遍历文件]
    
    LoopFiles --> GetFileTime[获取文件创建时间]
    GetFileTime --> CalcAge[计算文件年龄]
    CalcAge --> CheckAge{超过保留期?}
    
    CheckAge -->|否| NextFile{还有文件?}
    CheckAge -->|是| DeleteFile[删除文件]
    
    DeleteFile --> LogDeletion[记录删除日志]
    LogDeletion --> NextFile
    NextFile -->|是| LoopFiles
    NextFile -->|否| CleanDB[清理 MongoDB 过期记录]
    
    CleanDB --> LogCleanup[记录清理统计]
    LogCleanup --> End([清理完成])
    
    style Start fill:#e1f5e1
    style End fill:#e1f5e1
```

## 8. 系统监控流程

```mermaid
flowchart TD
    Start([监控服务启动]) --> CheckHealth[检查服务健康状态]
    CheckHealth --> CheckAPI{API 响应?}
    CheckAPI -->|否| AlertAPI[API 告警]
    CheckAPI -->|是| CheckMongo
    
    AlertAPI --> Notify
    
    CheckMongo{MongoDB 连接?}
    CheckMongo -->|否| AlertMongo[MongoDB 告警]
    CheckMongo -->|是| CheckDisk
    
    AlertMongo --> Notify
    
    CheckDisk{磁盘空间?}
    CheckDisk -->|不足| AlertDisk[磁盘告警]
    CheckDisk -->|充足| CheckMemory
    
    AlertDisk --> Notify
    
    CheckMemory{内存使用?}
    CheckMemory -->|过高| AlertMemory[内存告警]
    CheckMemory -->|正常| AllOK
    
    AlertMemory --> Notify
    AllOK[所有检查通过] --> Wait
    
    Notify[发送告警通知] --> Wait
    Wait[等待下次检查] --> CheckHealth
    
    style Start fill:#e1f5e1
    style AllOK fill:#e1ffe1
```
