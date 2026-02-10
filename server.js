import fs from 'fs';
import path from 'path';
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import ExcelJS from 'exceljs';
import { MongoClient } from 'mongodb';
import { nanoid } from 'nanoid';
import { fileURLToPath } from 'url';
import { ChatOpenAI } from '@langchain/openai';
import { ChatPromptTemplate } from '@langchain/core/prompts';
import { StructuredOutputParser } from '@langchain/core/output_parsers';
import { z } from 'zod';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json({ limit: '2mb' }));

const PORT = process.env.PORT || 3000;
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const OUTPUT_DIR = path.join(__dirname, 'outputs');

fs.mkdirSync(OUTPUT_DIR, { recursive: true });

// MongoDB set up
const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017';
const mongoDbName = process.env.MONGODB_DB || 'excel_agent';
const mongoClient = new MongoClient(mongoUri);
let mongoCollection;

async function initMongo() {
  try {
    await mongoClient.connect();
    const db = mongoClient.db(mongoDbName);
    mongoCollection = db.collection('excel_jobs');
    console.log(`MongoDB connected: ${mongoUri}/${mongoDbName}`);
  } catch (err) {
    console.warn('MongoDB connection failed, proceeding without persistence:', err.message);
  }
}

// LangChain pipeline
const outputParser = StructuredOutputParser.fromZodSchema(
  z.object({
    columns: z
      .array(
        z.object({
          key: z.string(),
          header: z.string(),
          description: z.string().optional(),
        })
      )
      .min(1),
    rows: z.array(z.record(z.string(), z.union([z.string(), z.number(), z.null()])))
  })
);

const transformPrompt = ChatPromptTemplate.fromTemplate(
  `
You are 清美数据分析师，负责根据用户上传/复制的表格制作出新的目的表格，确保字段齐全、格式严格。
Raw rows (JSON): {raw_table}
Detected headers: {headers}
User instructions: {user_instructions}
Target column hints (optional): {target_columns}

Return only JSON matching this schema:
{format_instructions}
  `.trim()
);

function buildModel() {
  const baseURL = process.env.OPENAI_BASE_URL; // allow DeepSeek or other OpenAI-compatible endpoints
  return new ChatOpenAI({
    apiKey: process.env.OPENAI_API_KEY,
    model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
    temperature: 0,
    configuration: baseURL ? { baseURL } : undefined,
  });
}

const transformChain = transformPrompt.pipe(buildModel()).pipe(outputParser);

// Helpers
function parseClipboardTable(tableText) {
  const lines = tableText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const rows = lines.map((line) => line.split('\t').map((cell) => cell.trim()));
  if (rows.length === 0) {
    return { headers: [], rows: [] };
  }

  const maybeHeader = rows[0];
  const hasHeader = maybeHeader.every((cell) => isNaN(Number(cell)));
  const headers = hasHeader ? maybeHeader : maybeHeader.map((_, idx) => `col_${idx + 1}`);
  const dataRows = hasHeader ? rows.slice(1) : rows;

  const normalizedRows = dataRows.map((row) => {
    const obj = {};
    headers.forEach((header, idx) => {
      obj[header] = row[idx] ?? '';
    });
    return obj;
  });

  return { headers, rows: normalizedRows };
}

async function writeExcel(columns, rows, fileId) {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('Result');

  sheet.columns = columns.map((col) => ({
    header: col.header,
    key: col.key,
    width: Math.max(12, Math.min(60, (col.header || col.key).length + 8)),
  }));

  rows.forEach((row) => sheet.addRow(row));

  const filePath = path.join(OUTPUT_DIR, `${fileId}.xlsx`);
  await workbook.xlsx.writeFile(filePath);
  return filePath;
}

// Routes
app.get('/health', (_req, res) => {
  res.json({ ok: true, mongo: Boolean(mongoCollection) });
});

app.post('/api/generate-excel', async (req, res) => {
  const { tableText, instructions, targetColumns } = req.body || {};

  if (!tableText || !instructions) {
    return res.status(400).json({ error: 'tableText 和 instructions 为必填项' });
  }
  if (!process.env.OPENAI_API_KEY) {
    return res.status(400).json({ error: '缺少 OPENAI_API_KEY 环境变量' });
  }

  try {
    const parsed = parseClipboardTable(tableText);
    if (!parsed.rows.length) {
      return res.status(400).json({ error: '未解析到表格数据，请确认输入是否为复制的表格文本' });
    }

    const llmInput = {
      raw_table: JSON.stringify(parsed.rows.slice(0, 150)),
      headers: parsed.headers.join(', '),
      user_instructions: instructions,
      target_columns: JSON.stringify(targetColumns || []),
      format_instructions: outputParser.getFormatInstructions(),
    };

    const structured = await transformChain.invoke(llmInput);

    const fileId = nanoid(10);
    const filePath = await writeExcel(structured.columns, structured.rows, fileId);

    const record = {
      fileId,
      instructions,
      columns: structured.columns,
      rowCount: structured.rows.length,
      createdAt: new Date(),
    };

    if (mongoCollection) {
      await mongoCollection.insertOne({ ...record, source: tableText.slice(0, 2000) });
    }

    res.json({
      downloadUrl: `/download/${fileId}`,
      fileId,
      metadata: record,
      note: !mongoCollection ? 'MongoDB 未连接，记录未持久化' : undefined,
      preview: structured.rows.slice(0, 5),
    });
  } catch (err) {
    console.error('生成 Excel 失败:', err);
    res.status(500).json({ error: err.message || '生成失败，请稍后重试' });
  }
});

app.get('/download/:fileId', (req, res) => {
  const filePath = path.join(OUTPUT_DIR, `${req.params.fileId}.xlsx`);
  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ error: '文件不存在或已过期' });
  }
  res.download(filePath, `result-${req.params.fileId}.xlsx`);
});

process.on('SIGINT', async () => {
  if (mongoClient) {
    await mongoClient.close();
  }
  process.exit(0);
});

initMongo()
  .catch((err) => console.error('Mongo init error:', err))
  .finally(() => {
    app.listen(PORT, () => {
      console.log(`Excel agent server running on http://localhost:${PORT}`);
    });
  });
