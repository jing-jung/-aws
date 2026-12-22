import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

const here = path.dirname(fileURLToPath(import.meta.url));
// CSV 경로: 환경변수 FINANCE_CSV_PATH 우선, 없으면 inquiry-finance/finance/2026-H2.csv
const CSV_PATH =
  process.env.FINANCE_CSV_PATH ||
  path.resolve(here, "..", "..", "finance", "2026-H2.csv");

const COLUMNS = ["월", "매출", "환불건수", "환불금액", "신규고객"];

function loadRows() {
  const text = fs.readFileSync(CSV_PATH, "utf8").replace(/^\uFEFF/, "");
  const lines = text.split(/\r?\n/).filter((l) => l.trim() !== "");
  if (lines.length === 0) throw new Error("CSV 파일이 비어 있습니다.");
  const header = lines[0].split(",").map((h) => h.trim());
  for (const c of COLUMNS) {
    if (!header.includes(c)) {
      throw new Error(`CSV 헤더에 '${c}' 열이 없습니다. 헤더: ${header.join(",")}`);
    }
  }
  const rows = new Map();
  for (const line of lines.slice(1)) {
    const cells = line.split(",").map((c) => c.trim());
    const rec = Object.fromEntries(header.map((h, i) => [h, cells[i]]));
    const row = {
      month: rec["월"],
      sales: Number(rec["매출"]),
      refundCount: Number(rec["환불건수"]),
      refundAmount: Number(rec["환불금액"]),
      newCustomers: Number(rec["신규고객"]),
    };
    if ([row.sales, row.refundCount, row.refundAmount, row.newCustomers].some(Number.isNaN)) {
      throw new Error(`숫자로 읽을 수 없는 행: ${line}`);
    }
    rows.set(row.month, row);
  }
  return rows;
}

function getRow(rows, month) {
  const row = rows.get(month);
  if (!row) {
    throw new Error(
      `'${month}' 데이터가 없습니다. 사용 가능한 월: ${[...rows.keys()].join(", ")}`
    );
  }
  return row;
}

// 환불률 = 환불금액 / 매출 (비율, 0~1)
const refundRate = (r) => (r.sales === 0 ? null : r.refundAmount / r.sales);
const pct = (v) => (v === null ? null : `${(v * 100).toFixed(2)}%`);

const monthSchema = z
  .string()
  .regex(/^\d{4}-\d{2}$/, "YYYY-MM 형식이어야 합니다. 예: 2026-07");

const server = new McpServer({ name: "finance-csv-mcp", version: "1.0.0" });

function ok(obj) {
  return { content: [{ type: "text", text: JSON.stringify(obj, null, 2) }] };
}
function fail(e) {
  return { isError: true, content: [{ type: "text", text: String(e.message || e) }] };
}

server.registerTool(
  "monthly_summary",
  {
    description:
      "월(YYYY-MM)을 입력받아 해당 월의 매출, 환불건수, 환불금액, 신규고객과 환불률(환불금액/매출)을 반환합니다.",
    inputSchema: { month: monthSchema },
  },
  async ({ month }) => {
    try {
      const r = getRow(loadRows(), month);
      const rate = refundRate(r);
      return ok({
        month: r.month,
        sales: r.sales,
        refundCount: r.refundCount,
        refundAmount: r.refundAmount,
        newCustomers: r.newCustomers,
        refundRate: rate,
        refundRatePercent: pct(rate),
      });
    } catch (e) {
      return fail(e);
    }
  }
);

server.registerTool(
  "compare_months",
  {
    description:
      "두 월(YYYY-MM)을 비교합니다. monthA 대비 monthB의 매출 증감(금액, %)과 환불률 증감(%p)을 반환합니다.",
    inputSchema: { monthA: monthSchema, monthB: monthSchema },
  },
  async ({ monthA, monthB }) => {
    try {
      const rows = loadRows();
      const a = getRow(rows, monthA);
      const b = getRow(rows, monthB);
      const rateA = refundRate(a);
      const rateB = refundRate(b);
      const salesDiff = b.sales - a.sales;
      const salesPct = a.sales === 0 ? null : (salesDiff / a.sales) * 100;
      const rateDiffPp = rateA === null || rateB === null ? null : (rateB - rateA) * 100;
      return ok({
        base: monthA,
        target: monthB,
        sales: {
          [monthA]: a.sales,
          [monthB]: b.sales,
          diff: salesDiff,
          diffPercent: salesPct === null ? null : `${salesPct.toFixed(2)}%`,
        },
        refundRate: {
          [monthA]: pct(rateA),
          [monthB]: pct(rateB),
          diffPercentPoint: rateDiffPp === null ? null : `${rateDiffPp.toFixed(2)}%p`,
        },
      });
    } catch (e) {
      return fail(e);
    }
  }
);

await server.connect(new StdioServerTransport());
