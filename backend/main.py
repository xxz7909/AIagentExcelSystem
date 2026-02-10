"""LangChain Excel Agent 后端（FastAPI + MongoDB + Excel 导出）。

工作流程概览：
1. 接收剪贴板表格文本与业务指令。
2. 解析制表符分隔的表格为 headers/rows。
3. LangChain Agent（LLM）根据指令重组数据，输出结构化 JSON。
4. 将结果写入 Excel 并返回下载链接，同时在 MongoDB 记录元数据。
"""

import json
import os
import uuid
from pathlib import Path
from typing import Any, Dict, List, Optional

import dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from langchain_core.output_parsers import PydanticOutputParser
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.tools import tool
from langchain_openai import ChatOpenAI
from openpyxl import Workbook
from pydantic import BaseModel, Field
from pymongo import MongoClient

dotenv.load_dotenv()

ROOT = Path(__file__).resolve().parent
OUTPUT_DIR = ROOT / "outputs"
OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

# 规定管理中心汇总的默认校区顺序，方便对齐和补零
DEFAULT_CAMPUSES = ["盛邦", "冀美", "石美", "晋美", "原美", "太美", "桂美"]
# 目标列定义 + 汇总规则（sum/avg/avg_percent）
COLUMN_SPECS = [
    {"key": "index", "header": "序号", "agg": None},
    {"key": "campus", "header": "校区", "agg": None},
    {"key": "students", "header": "在校生人数", "agg": "sum"},
    {"key": "classes", "header": "班级数量", "agg": "sum"},
    {"key": "academic_staff", "header": "学术部人数", "agg": "sum"},
    {"key": "cadres", "header": "干部人数", "agg": "sum"},
    {"key": "employees", "header": "员工人数", "agg": "sum"},
    {"key": "employment_classes", "header": "就业班级数量", "agg": "sum"},
    {"key": "graduates", "header": "毕业生人数", "agg": "sum"},
    {"key": "employment_rate", "header": "就业率", "agg": "avg_percent"},
    {"key": "employment_salary", "header": "就业薪资", "agg": "avg"},
    {"key": "salary_over_10k", "header": "薪资过万人数", "agg": "sum"},
    {"key": "referral_students", "header": "口碑招生人数", "agg": "sum"},
    {"key": "referral_revenue", "header": "口碑招生收入", "agg": "sum"},
    {"key": "new_students", "header": "新生入学人数", "agg": "sum"},
    {"key": "lost_students", "header": "新生流失人数", "agg": "sum"},
]


# ---------- Models ----------
class TargetColumn(BaseModel):
    key: str
    header: str
    description: Optional[str] = None


class TableResult(BaseModel):
    columns: List[TargetColumn]
    rows: List[Dict[str, Any]]


class GenerateRequest(BaseModel):
    tableText: str = Field(..., description="来自 WPS/Office 的复制文本，制表符分隔")
    instructions: str = Field(..., description="业务转化指令")
    targetColumns: Optional[List[TargetColumn]] = Field(
        default=None, description="可选：告诉模型目标列定义，增强可控性"
    )


class AutoFillRequest(BaseModel):
    tableText: str = Field(..., description="源表格，包含各校区数据")
    campuses: Optional[List[str]] = Field(
        default=None, description="可选：自定义校区顺序，缺省使用默认的 7 个校区"
    )


# ---------- LangChain tools ----------
@tool("parse_clipboard_table", return_direct=False)
def parse_clipboard_table(table_text: str) -> Dict[str, Any]:
    """解析制表符分隔的剪贴板文本，推断表头，输出 headers 与行对象列表。"""
    lines = [
        line.strip()
        for line in table_text.splitlines()
        if line.strip()
    ]
    if not lines:
        return {"headers": [], "rows": []}

    raw_rows = [line.split("\t") for line in lines]
    first_row = raw_rows[0]
    header_is_text = all(not cell.replace(".", "", 1).isdigit() for cell in first_row)
    headers = first_row if header_is_text else [f"col_{i+1}" for i in range(len(first_row))]
    data_rows = raw_rows[1:] if header_is_text else raw_rows

    rows = []
    for row in data_rows:
        obj = {}
        for idx, head in enumerate(headers):
            obj[head] = row[idx] if idx < len(row) else ""
        rows.append(obj)

    return {"headers": headers, "rows": rows}


parser = PydanticOutputParser(pydantic_object=TableResult)

transform_prompt = ChatPromptTemplate.from_template(
    """
You are 清美数据分析师，负责根据用户上传/复制的表格制作出新的目的表格，确保字段齐全、格式严格。
Raw rows (JSON): {raw_table}
Detected headers: {headers}
User instructions: {user_instructions}
Target columns (optional): {target_columns}

Return only JSON that matches this structure:
{format_instructions}
    """.strip()
)


def build_llm() -> ChatOpenAI:
    """构建 OpenAI 兼容的聊天模型（可指向 DeepSeek 等兼容服务）。"""
    base_url = os.getenv("OPENAI_BASE_URL")
    return ChatOpenAI(
        api_key=os.getenv("OPENAI_API_KEY"),
        model=os.getenv("OPENAI_MODEL", "gpt-4o-mini"),
        temperature=0,
        base_url=base_url,  # works for OpenAI-compatible providers (e.g., DeepSeek)
    )


def run_agent(parsed: Dict[str, Any], instructions: str, target_cols: Optional[List[TargetColumn]]) -> TableResult:
    """调用 LangChain Agent：将解析后的表格与指令送入 LLM，产出结构化结果。"""
    llm = build_llm()
    chain = transform_prompt | llm | parser

    payload = {
        "raw_table": json.dumps(parsed.get("rows", [])[:150], ensure_ascii=False),
        "headers": ", ".join(parsed.get("headers", [])),
        "user_instructions": instructions,
        "target_columns": json.dumps([c.dict() for c in target_cols] if target_cols else [], ensure_ascii=False),
        "format_instructions": parser.get_format_instructions(),
    }
    return chain.invoke(payload)


# ---------- Excel helper ----------
def write_excel(result: TableResult, file_id: str) -> Path:
    """将结构化结果写入 Excel 文件并返回文件路径。"""
    wb = Workbook()
    ws = wb.active
    ws.title = "Result"

    ws.append([c.header for c in result.columns])
    for row in result.rows:
        ws.append([row.get(c.key, "") for c in result.columns])

    for col_idx, col in enumerate(result.columns, start=1):
        ws.column_dimensions[chr(64 + col_idx)].width = max(12, min(60, len(col.header) + 6))

    file_path = OUTPUT_DIR / f"{file_id}.xlsx"
    wb.save(file_path)
    return file_path


def _to_number(value: Any, is_percent: bool = False) -> float:
    """将字符串/数字统一成 float，用于求和或平均。百分比字符串会转成 0-1 之间的小数。"""
    if value is None:
        return 0.0
    if isinstance(value, (int, float)):
        num = float(value)
        return num / 100 if is_percent and num > 1 else num
    text = str(value).strip()
    if not text:
        return 0.0
    if text.endswith("%"):
        is_percent = True
        text = text[:-1].strip()
    text = text.replace(",", "")
    try:
        num = float(text)
    except ValueError:
        return 0.0
    return num / 100 if is_percent and num > 1 else num


def _build_management_center_summary(rows: List[Dict[str, Any]]) -> Dict[str, Any]:
    """基于已填充的校区行，生成合计/平均行。"""
    summary: Dict[str, Any] = {"index": "合计/平均", "campus": ""}
    campus_count = len(rows) if rows else 1
    for spec in COLUMN_SPECS:
        agg = spec["agg"]
        key = spec["key"]
        if agg is None:
            continue
        values = [_to_number(row.get(key, 0)) for row in rows]
        if agg == "sum":
            summary[key] = sum(values)
        elif agg in ("avg", "avg_percent"):
            summary[key] = sum(values) / campus_count
    return summary


@tool("build_management_center_table", return_direct=False)
def build_management_center_table(parsed: Dict[str, Any], campuses: Optional[List[str]] = None) -> TableResult:
    """
    将七校区（或自定义校区）源表补全并汇总为管理中心表：
    - 按给定顺序补全校区，缺失数据补零
    - 百分比字段（就业率）自动转化为小数
    - 求和字段累加，均值字段（就业率、就业薪资）按校区数量求平均
    """
    campus_list = campuses or DEFAULT_CAMPUSES
    source_by_campus = {
        str((row.get("校区") or row.get("campus") or "")).strip(): row
        for row in parsed.get("rows", [])
    }

    result_rows: List[Dict[str, Any]] = []
    for idx, campus in enumerate(campus_list, start=1):
        source_row = source_by_campus.get(campus, {})
        row: Dict[str, Any] = {}
        for spec in COLUMN_SPECS:
            key = spec["key"]
            if key == "index":
                row[key] = idx
                continue
            if key == "campus":
                row[key] = campus
                continue
            raw_value = source_row.get(spec["header"]) or source_row.get(spec["key"])
            row[key] = _to_number(raw_value, is_percent=spec["agg"] == "avg_percent")
        result_rows.append(row)

    summary_row = _build_management_center_summary(result_rows)
    result_rows.append(summary_row)

    target_columns = [TargetColumn(key=spec["key"], header=spec["header"]) for spec in COLUMN_SPECS]
    return TableResult(columns=target_columns, rows=result_rows)


# ---------- Mongo ----------
mongo_uri = os.getenv("MONGODB_URI", "mongodb://127.0.0.1:27017")
mongo_db = os.getenv("MONGODB_DB", "excel_agent")
mongo_client = MongoClient(mongo_uri) if mongo_uri else None
mongo_collection = None
if mongo_client:
    try:
        mongo_collection = mongo_client[mongo_db]["excel_jobs"]
        mongo_collection.create_index("fileId", unique=True)
    except Exception as exc:  # noqa: BLE001
        print("Mongo init failed:", exc)
        mongo_collection = None


# ---------- FastAPI app ----------
app = FastAPI(title="LangChain Excel Agent", version="0.1.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health():
    return {"ok": True, "mongo": bool(mongo_collection)}


@app.post("/api/generate-excel")
def generate_excel(payload: GenerateRequest):
    """主接口：解析剪贴板表格 -> LangChain 转换 -> 写出 Excel -> 返回下载链接。"""
    if not os.getenv("OPENAI_API_KEY"):
        raise HTTPException(status_code=400, detail="缺少 OPENAI_API_KEY 环境变量")

    parsed = parse_clipboard_table.invoke(payload.tableText)
    if not parsed["rows"]:
        raise HTTPException(status_code=400, detail="未解析到表格数据，请检查输入")

    try:
        result = run_agent(parsed, payload.instructions, payload.targetColumns)
    except Exception as exc:  # noqa: BLE001
        raise HTTPException(status_code=500, detail=f"LLM 处理失败: {exc}") from exc

    file_id = uuid.uuid4().hex[:10]
    file_path = write_excel(result, file_id)

    record = {
        "fileId": file_id,
        "columns": [c.dict() for c in result.columns],
        "rowCount": len(result.rows),
        "instructions": payload.instructions,
        "targetColumns": [c.dict() for c in payload.targetColumns] if payload.targetColumns else None,
        "preview": result.rows[:5],
        "createdAt": os.path.getmtime(file_path),
    }

    if mongo_collection:
        try:
            mongo_collection.insert_one({**record, "tableTextSample": payload.tableText[:2000]})
        except Exception as exc:  # noqa: BLE001
            print("Mongo insert failed:", exc)

    return {
        "downloadUrl": f"/download/{file_id}",
        "fileId": file_id,
        "metadata": record,
        "preview": result.rows[:5],
        "note": None if mongo_collection else "MongoDB 未连接，结果未持久化",
    }


@app.post("/api/fill-management-table")
def fill_management_table(payload: AutoFillRequest):
    """根据校区源表自动生成“管理中心学术部核心数据汇总表”并返回下载链接。"""
    parsed = parse_clipboard_table.invoke(payload.tableText)
    if not parsed["rows"]:
        raise HTTPException(status_code=400, detail="未解析到表格数据，请检查输入")

    target = build_management_center_table(parsed, payload.campuses)
    file_id = uuid.uuid4().hex[:10]
    file_path = write_excel(target, file_id)

    record = {
        "fileId": file_id,
        "columns": [c.dict() for c in target.columns],
        "rowCount": len(target.rows),
        "note": "自动填表（管理中心汇总）",
        "preview": target.rows[:5],
        "createdAt": os.path.getmtime(file_path),
    }

    if mongo_collection:
        try:
            mongo_collection.insert_one({**record, "tableTextSample": payload.tableText[:2000]})
        except Exception as exc:  # noqa: BLE001
            print("Mongo insert failed:", exc)

    return {
        "downloadUrl": f"/download/{file_id}",
        "fileId": file_id,
        "metadata": record,
        "preview": target.rows[:5],
        "note": None if mongo_collection else "MongoDB 未连接，结果未持久化",
    }


@app.get("/download/{file_id}")
def download(file_id: str):
    """下载生成的 Excel 文件。如果文件不存在则返回 404。"""
    file_path = OUTPUT_DIR / f"{file_id}.xlsx"
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="文件不存在或已过期")
    return FileResponse(
        path=file_path,
        filename=f"result-{file_id}.xlsx",
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    )


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="0.0.0.0", port=int(os.getenv("PORT", "3000")))
