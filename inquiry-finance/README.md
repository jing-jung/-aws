# inquiry-finance

영업팀 주간 문의 보고서와 2026년 하반기 재무 CSV를 다루는 실습용 예제입니다. 모든 데이터는 예제용입니다.

## 구성

| 경로 | 내용 |
| ---- | ---- |
| `finance/2026-H2.csv` | 월별 매출, 환불건수, 환불금액, 신규고객 (2026-07 ~ 2026-10) |
| `reports/weekly-2026-W43.md` | 2026-W43 주간 문의 보고서 |
| `slides/weekly-2026-W43.md`, `.html` | 주간 보고서를 요약한 Marp 발표 슬라이드와 내보낸 HTML |
| `mcp-servers/finance-csv-mcp/` | CSV를 읽어 계산하는 MCP 서버 (Node.js) |

## finance-csv-mcp

`finance/2026-H2.csv`를 읽어 월별 지표를 계산하는 MCP 서버입니다. stdio 방식으로 실행됩니다.

### 도구

- `monthly_summary(month)`: 월(`YYYY-MM`)의 매출, 환불건수, 환불금액, 신규고객과 환불률을 반환합니다. 환불률은 환불금액을 매출로 나눈 값입니다.
- `compare_months(monthA, monthB)`: monthA 대비 monthB의 매출 증감(금액, %)과 환불률 증감(%p)을 반환합니다.

### 설치

```bash
cd mcp-servers/finance-csv-mcp
npm install
```

Node.js 18 이상이 필요합니다.

### Kiro 설정

`~/.kiro/settings/mcp.json`의 `mcpServers`에 추가합니다. 경로는 본인 환경의 절대 경로로 바꿉니다.

```json
"finance-csv-mcp": {
  "command": "node",
  "args": ["C:\\path\\to\\inquiry-finance\\mcp-servers\\finance-csv-mcp\\index.js"],
  "env": {
    "FINANCE_CSV_PATH": "C:\\path\\to\\inquiry-finance\\finance\\2026-H2.csv"
  }
}
```

`FINANCE_CSV_PATH`를 생략하면 저장소 안의 `finance/2026-H2.csv`를 읽습니다.

## 슬라이드 다시 내보내기

```bash
cd slides
npx --yes @marp-team/marp-cli weekly-2026-W43.md --html -o weekly-2026-W43.html
```
