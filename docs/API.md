# API 接口文档

## 概述

本系统提供两种后端实现：Node.js 版本和 Python 版本，两者提供相同的 API 接口，可根据需要选择使用。

- **Node.js 版本**：基于 Express + LangChain.js
- **Python 版本**：基于 FastAPI + LangChain

默认端口：`3000`

## 目录

- [1. 通用说明](#1-通用说明)
- [2. Excel 生成接口](#2-excel-生成接口)
- [3. 管理中心填充接口](#3-管理中心填充接口)
- [4. 文件下载接口](#4-文件下载接口)
- [5. 健康检查接口](#5-健康检查接口)
- [6. 错误码说明](#6-错误码说明)

---

## 1. 通用说明

### 1.1 基础信息

- **协议**：HTTP/HTTPS
- **请求格式**：JSON
- **响应格式**：JSON
- **字符编码**：UTF-8
- **时间格式**：ISO 8601

### 1.2 通用请求头

```http
Content-Type: application/json
Accept: application/json
```

### 1.3 通用响应格式

成功响应（2xx）：
```json
{
  "downloadUrl": "/download/fileId",
  "fileId": "unique-file-id",
  "metadata": {},
  "preview": []
}
```

错误响应（4xx/5xx）：
```json
{
  "error": "错误描述信息",
  "code": "ERROR_CODE",
  "details": {}
}
```

### 1.4 CORS 配置

系统默认允许所有来源的跨域请求：
- `Access-Control-Allow-Origin: *`
- `Access-Control-Allow-Methods: GET, POST, OPTIONS`
- `Access-Control-Allow-Headers: Content-Type`

---

## 2. Excel 生成接口

### 2.1 基础信息

生成自定义 Excel 文件的通用接口。

**接口地址**：`POST /api/generate-excel`

**功能描述**：根据用户提供的表格文本和业务指令，使用 LangChain Agent 进行数据转换，生成符合要求的 Excel 文件。

### 2.2 请求参数

#### Body 参数（JSON）

| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| tableText | string | 是 | 从 WPS/Office 复制的表格文本，制表符分隔 |
| instructions | string | 是 | 业务转换指令，描述如何处理数据 |
| targetColumns | array | 否 | 目标列定义，增强可控性 |

#### targetColumns 对象结构

| 字段名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| key | string | 是 | 列的键名（英文） |
| header | string | 是 | 列的表头（中文） |
| description | string | 否 | 列的描述或格式要求 |

### 2.3 请求示例

```bash
curl -X POST http://localhost:3000/api/generate-excel \
  -H "Content-Type: application/json" \
  -d '{
    "tableText": "姓名\t部门\t得分\n张三\t销售\t89\n李四\t技术\t95\n王五\t销售\t78\n赵六\t技术\t92",
    "instructions": "计算每个部门的平均分，输出部门和平均分两列，平均分保留1位小数",
    "targetColumns": [
      {
        "key": "department",
        "header": "部门",
        "description": "部门名称"
      },
      {
        "key": "avg_score",
        "header": "平均分",
        "description": "保留1位小数"
      }
    ]
  }'
```

### 2.4 响应示例

#### 成功响应（200 OK）

```json
{
  "downloadUrl": "/download/V1AbCdEf12",
  "fileId": "V1AbCdEf12",
  "metadata": {
    "fileId": "V1AbCdEf12",
    "columns": [
      {
        "key": "department",
        "header": "部门"
      },
      {
        "key": "avg_score",
        "header": "平均分"
      }
    ],
    "rowCount": 2,
    "createdAt": "2026-02-10T10:30:00.000Z"
  },
  "preview": [
    {
      "department": "销售",
      "avg_score": 83.5
    },
    {
      "department": "技术",
      "avg_score": 93.5
    }
  ]
}
```

#### 错误响应（400 Bad Request）

```json
{
  "error": "tableText 和 instructions 是必填字段",
  "code": "MISSING_REQUIRED_FIELDS"
}
```

#### 错误响应（500 Internal Server Error）

```json
{
  "error": "LLM 处理失败: Connection timeout",
  "code": "LLM_ERROR",
  "details": {
    "provider": "openai",
    "model": "gpt-4o-mini"
  }
}
```

### 2.5 使用说明

#### tableText 格式

从 WPS 或 Microsoft Office 复制表格时，自动使用制表符（`\t`）分隔列，换行符分隔行：

```
列1	列2	列3
值A1	值B1	值C1
值A2	值B2	值C2
```

#### instructions 编写建议

清晰描述数据处理需求：
- **过滤**："只保留销售额大于10000的记录"
- **聚合**："按部门统计人数和平均工资"
- **计算**："计算同比增长率，公式为 (本月-上月)/上月"
- **格式**："日期格式转为 YYYY-MM-DD，金额保留2位小数"

#### targetColumns 使用场景

当需要精确控制输出格式时使用：
- 指定列的顺序
- 提供列的详细说明
- 确保列名的一致性

---

## 3. 管理中心填充接口

### 3.1 基础信息

专门用于管理中心汇总报表的接口，自动填充缺失校区并计算合计。

**接口地址**：`POST /api/fill-management-table`

**功能描述**：
1. 解析包含各校区数据的表格
2. 按预定义校区顺序填充数据（缺失校区补零）
3. 计算合计/平均行
4. 生成标准化的 Excel 文件

### 3.2 请求参数

#### Body 参数（JSON）

| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| tableText | string | 是 | 包含各校区数据的表格文本 |
| campuses | array | 否 | 自定义校区顺序，默认使用预设7个校区 |

### 3.3 默认校区顺序

```javascript
["盛邦", "冀美", "石美", "晋美", "原美", "太美", "桂美"]
```

### 3.4 预定义列配置

| 列名 | 键名 | 聚合方式 | 说明 |
|------|------|----------|------|
| 序号 | index | - | 行号 |
| 校区 | campus | - | 校区名称 |
| 在校生人数 | students | sum | 总和 |
| 班级数量 | classes | sum | 总和 |
| 学术部人数 | academic_staff | sum | 总和 |
| 干部人数 | cadres | sum | 总和 |
| 员工人数 | employees | sum | 总和 |
| 就业班级数量 | employment_classes | sum | 总和 |
| 毕业生人数 | graduates | sum | 总和 |
| 就业率 | employment_rate | avg_percent | 平均百分比 |
| 就业薪资 | employment_salary | avg | 平均值 |
| 薪资过万人数 | salary_over_10k | sum | 总和 |
| 口碑招生人数 | referral_students | sum | 总和 |
| 口碑招生收入 | referral_revenue | sum | 总和 |
| 新生入学人数 | new_students | sum | 总和 |
| 新生流失人数 | lost_students | sum | 总和 |

### 3.5 请求示例

```bash
curl -X POST http://localhost:3000/api/fill-management-table \
  -H "Content-Type: application/json" \
  -d '{
    "tableText": "校区\t在校生人数\t班级数量\n盛邦\t1200\t24\n冀美\t980\t20"
  }'
```

### 3.6 响应示例

#### 成功响应（200 OK）

```json
{
  "downloadUrl": "/download/X2YzAbCd34",
  "fileId": "X2YzAbCd34",
  "metadata": {
    "fileId": "X2YzAbCd34",
    "columns": [
      {"key": "index", "header": "序号"},
      {"key": "campus", "header": "校区"},
      {"key": "students", "header": "在校生人数"},
      {"key": "classes", "header": "班级数量"}
    ],
    "rowCount": 8,
    "createdAt": "2026-02-10T10:35:00.000Z"
  },
  "preview": [
    {"index": 1, "campus": "盛邦", "students": 1200, "classes": 24},
    {"index": 2, "campus": "冀美", "students": 980, "classes": 20},
    {"index": 3, "campus": "石美", "students": 0, "classes": 0},
    {"index": 4, "campus": "晋美", "students": 0, "classes": 0},
    {"index": 5, "campus": "原美", "students": 0, "classes": 0},
    {"index": 6, "campus": "太美", "students": 0, "classes": 0},
    {"index": 7, "campus": "桂美", "students": 0, "classes": 0},
    {"index": "合计/平均", "campus": "", "students": 2180, "classes": 44}
  ]
}
```

### 3.7 业务规则

#### 数据填充规则
- 匹配校区名称（模糊匹配，忽略空格）
- 未找到数据的校区全部填充 0
- 保持预定义的校区顺序

#### 合计规则
- **sum**：直接求和
- **avg**：计算平均值（忽略0值）
- **avg_percent**：平均百分比（自动处理 % 符号）

---

## 4. 文件下载接口

### 4.1 基础信息

下载已生成的 Excel 文件。

**接口地址**：`GET /download/:fileId`

**功能描述**：通过文件 ID 下载对应的 Excel 文件。

### 4.2 URL 参数

| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| fileId | string | 是 | 文件唯一标识符 |

### 4.3 请求示例

```bash
curl -O -J http://localhost:3000/download/V1AbCdEf12
```

或在浏览器中直接访问：
```
http://localhost:3000/download/V1AbCdEf12
```

### 4.4 响应

#### 成功响应（200 OK）

**响应头**：
```http
Content-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet
Content-Disposition: attachment; filename="V1AbCdEf12.xlsx"
Content-Length: <file-size>
```

**响应体**：Excel 文件的二进制数据

#### 错误响应（404 Not Found）

```json
{
  "error": "文件不存在",
  "code": "FILE_NOT_FOUND"
}
```

#### 错误响应（410 Gone）

```json
{
  "error": "文件已过期或被删除",
  "code": "FILE_EXPIRED"
}
```

---

## 5. 健康检查接口

### 5.1 基础信息

检查服务运行状态。

**接口地址**：`GET /health` 或 `GET /`

**功能描述**：返回服务健康状态和基本信息。

### 5.2 请求示例

```bash
curl http://localhost:3000/health
```

### 5.3 响应示例

#### 成功响应（200 OK）

**Node.js 版本**：
```json
{
  "status": "ok",
  "service": "Excel Agent API (Node.js)",
  "version": "0.1.0",
  "timestamp": "2026-02-10T10:40:00.000Z",
  "mongodb": "connected",
  "uptime": 3600
}
```

**Python 版本**：
```json
{
  "status": "healthy",
  "service": "LangChain Excel Agent",
  "version": "1.0.0",
  "timestamp": "2026-02-10T10:40:00.000Z"
}
```

---

## 6. 错误码说明

### 6.1 客户端错误（4xx）

| 错误码 | HTTP 状态 | 说明 |
|--------|-----------|------|
| MISSING_REQUIRED_FIELDS | 400 | 缺少必填字段 |
| INVALID_FORMAT | 400 | 请求格式错误 |
| INVALID_TABLE_TEXT | 400 | 表格文本格式无效 |
| FILE_NOT_FOUND | 404 | 文件不存在 |
| FILE_EXPIRED | 410 | 文件已过期 |

### 6.2 服务器错误（5xx）

| 错误码 | HTTP 状态 | 说明 |
|--------|-----------|------|
| INTERNAL_ERROR | 500 | 服务器内部错误 |
| LLM_ERROR | 500 | LLM 调用失败 |
| PARSE_ERROR | 500 | 数据解析失败 |
| DATABASE_ERROR | 500 | 数据库操作失败 |
| FILE_WRITE_ERROR | 500 | 文件写入失败 |

### 6.3 错误处理建议

#### 客户端错误（4xx）
- 检查请求参数是否完整
- 验证数据格式是否正确
- 确认文件 ID 是否有效

#### 服务器错误（5xx）
- 重试请求（建议指数退避）
- 检查服务日志
- 联系系统管理员

---

## 7. 使用示例

### 7.1 JavaScript / Fetch API

```javascript
// 生成 Excel
async function generateExcel(tableText, instructions) {
  try {
    const response = await fetch('http://localhost:3000/api/generate-excel', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        tableText,
        instructions,
        targetColumns: [
          { key: 'name', header: '姓名' },
          { key: 'score', header: '分数' }
        ]
      })
    });
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    
    const result = await response.json();
    console.log('文件 ID:', result.fileId);
    console.log('下载链接:', result.downloadUrl);
    console.log('预览数据:', result.preview);
    
    return result;
  } catch (error) {
    console.error('生成失败:', error);
    throw error;
  }
}

// 下载文件
function downloadExcel(fileId) {
  const url = `http://localhost:3000/download/${fileId}`;
  window.location.href = url;
}

// 使用示例
generateExcel(
  '姓名\t分数\n张三\t89\n李四\t95',
  '按分数降序排列'
).then(result => {
  downloadExcel(result.fileId);
});
```

### 7.2 Python / Requests

```python
import requests
import json

def generate_excel(table_text: str, instructions: str) -> dict:
    """生成 Excel 文件"""
    url = 'http://localhost:3000/api/generate-excel'
    
    payload = {
        'tableText': table_text,
        'instructions': instructions,
        'targetColumns': [
            {'key': 'name', 'header': '姓名'},
            {'key': 'score', 'header': '分数'}
        ]
    }
    
    response = requests.post(url, json=payload)
    response.raise_for_status()
    
    return response.json()

def download_excel(file_id: str, save_path: str):
    """下载 Excel 文件"""
    url = f'http://localhost:3000/download/{file_id}'
    
    response = requests.get(url, stream=True)
    response.raise_for_status()
    
    with open(save_path, 'wb') as f:
        for chunk in response.iter_content(chunk_size=8192):
            f.write(chunk)
    
    print(f'文件已保存到: {save_path}')

# 使用示例
if __name__ == '__main__':
    # 生成文件
    result = generate_excel(
        table_text='姓名\t分数\n张三\t89\n李四\t95',
        instructions='按分数降序排列'
    )
    
    print('文件 ID:', result['fileId'])
    print('预览:', json.dumps(result['preview'], ensure_ascii=False))
    
    # 下载文件
    download_excel(result['fileId'], f"{result['fileId']}.xlsx")
```

### 7.3 cURL

```bash
# 生成 Excel
curl -X POST http://localhost:3000/api/generate-excel \
  -H "Content-Type: application/json" \
  -d @request.json \
  > response.json

# 下载 Excel
FILE_ID=$(jq -r '.fileId' response.json)
curl -O -J http://localhost:3000/download/$FILE_ID
```

---

## 8. 性能与限制

### 8.1 接口限制

| 项目 | 限制值 | 说明 |
|------|--------|------|
| 请求体大小 | 2MB | JSON 请求最大大小 |
| 表格行数 | 150行 | LLM 处理时自动截断 |
| 文件保留期 | 24小时 | 建议及时下载 |
| 并发请求 | 无硬限制 | 取决于服务器配置 |

### 8.2 性能指标（参考）

| 操作 | 平均耗时 | 说明 |
|------|----------|------|
| 简单转换 | 2-5秒 | 少量数据，简单指令 |
| 复杂转换 | 5-15秒 | 大量数据，复杂计算 |
| 文件下载 | < 1秒 | 取决于文件大小和网络 |

### 8.3 优化建议

1. **减少数据量**：只传递必要的列和行
2. **明确指令**：清晰的指令可以减少 LLM 处理时间
3. **批量处理**：避免频繁的小请求
4. **异步处理**：对于耗时操作，考虑异步模式

---

## 9. 环境配置

### 9.1 必需的环境变量

```bash
# OpenAI API 配置
OPENAI_API_KEY=sk-...                    # OpenAI API 密钥
OPENAI_BASE_URL=https://api.openai.com   # 可选，用于 DeepSeek 等兼容服务
OPENAI_MODEL=gpt-4o-mini                 # 模型名称

# MongoDB 配置
MONGODB_URI=mongodb://localhost:27017    # MongoDB 连接字符串
MONGODB_DB=excel_agent                   # 数据库名称

# 服务配置
PORT=3000                                # 服务端口
NODE_ENV=production                      # 运行环境（Node.js）
```

### 9.2 配置示例（.env）

```bash
# .env 文件示例
OPENAI_API_KEY=sk-proj-xxxxxxxxxxxxx
OPENAI_MODEL=gpt-4o-mini
MONGODB_URI=mongodb://localhost:27017
MONGODB_DB=excel_agent
PORT=3000
```

### 9.3 使用 DeepSeek

```bash
# DeepSeek 配置
OPENAI_API_KEY=sk-deepseek-xxxxxxxxxxxxx
OPENAI_BASE_URL=https://api.deepseek.com
OPENAI_MODEL=deepseek-chat
```

---

## 10. 常见问题

### 10.1 API 调用失败

**问题**：返回 500 错误，提示 LLM_ERROR

**解决方案**：
1. 检查 `OPENAI_API_KEY` 是否正确
2. 验证 `OPENAI_BASE_URL` 是否可访问
3. 确认账户余额是否充足

### 10.2 MongoDB 连接失败

**问题**：服务启动时提示 MongoDB 连接失败

**解决方案**：
1. 确认 MongoDB 服务已启动
2. 检查 `MONGODB_URI` 配置是否正确
3. 验证网络连接和防火墙设置
4. **注意**：系统可在无 MongoDB 的情况下运行，只是不会保存元数据

### 10.3 文件下载 404

**问题**：下载文件时返回 404 错误

**解决方案**：
1. 确认文件 ID 是否正确
2. 检查文件是否已过期被清理
3. 验证 `outputs` 目录权限

### 10.4 数据解析错误

**问题**：上传表格后提示解析错误

**解决方案**：
1. 确保使用制表符（Tab）分隔列
2. 检查是否有空行或特殊字符
3. 尝试重新从 Office 软件复制

---

## 11. 版本历史

### v0.1.0（当前版本）

- 实现基础 Excel 生成功能
- 支持 LangChain Agent 数据转换
- 提供管理中心汇总专用接口
- MongoDB 元数据存储
- 文件下载功能

---

## 12. 技术支持

如有问题，请：
1. 查看服务器日志
2. 检查环境配置
3. 参考本文档的常见问题部分
4. 提交 Issue 到项目仓库

---

**文档最后更新时间**：2026-02-10
