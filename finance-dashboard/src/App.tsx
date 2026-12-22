import AppLayout from '@cloudscape-design/components/app-layout'
import Badge from '@cloudscape-design/components/badge'
import BarChart from '@cloudscape-design/components/bar-chart'
import Box from '@cloudscape-design/components/box'
import ColumnLayout from '@cloudscape-design/components/column-layout'
import Container from '@cloudscape-design/components/container'
import ContentLayout from '@cloudscape-design/components/content-layout'
import Header from '@cloudscape-design/components/header'
import SegmentedControl from '@cloudscape-design/components/segmented-control'
import SpaceBetween from '@cloudscape-design/components/space-between'
import StatusIndicator, {
  type StatusIndicatorProps,
} from '@cloudscape-design/components/status-indicator'
import Table, { type TableProps } from '@cloudscape-design/components/table'
import TopNavigation from '@cloudscape-design/components/top-navigation'
import { useState } from 'react'
import { plans, type Plan } from './data/plans'

const TYPES = ['적금', '예금', '대출', '신용카드']
const FILTERS = ['전체', ...TYPES]

const typeIndicator: Record<string, StatusIndicatorProps.Type> = {
  적금: 'success',
  예금: 'info',
  대출: 'warning',
  신용카드: 'stopped',
}

const won = (n: number) => `${n.toLocaleString('ko-KR')}원`

function Tile({ label, value }: { label: string; value: string }) {
  return (
    <Container>
      <Box variant="awsui-key-label">{label}</Box>
      <Box fontSize="display-l" fontWeight="bold">
        {value}
      </Box>
    </Container>
  )
}

export default function App() {
  const [filter, setFilter] = useState('전체')
  const [sortingColumn, setSortingColumn] =
    useState<TableProps.SortingColumn<Plan> | null>(null)
  const [sortingDescending, setSortingDescending] = useState(false)

  const filtered = filter === '전체' ? plans : plans.filter((p) => p.network_type === filter)
  const displayed = sortingColumn?.sortingComparator
    ? [...filtered].sort((a, b) => {
        const r = sortingColumn.sortingComparator!(a, b)
        return sortingDescending ? -r : r
      })
    : filtered
  const totalSubscribers = filtered.reduce((s, p) => s + p.subscriber_count, 0)
  const meanFee = filtered.length
    ? filtered.reduce((s, p) => s + p.monthly_fee, 0) / filtered.length
    : 0
  const typeCount = new Set(filtered.map((p) => p.network_type)).size
  const segmentCount = new Set(filtered.map((p) => p.target_segment)).size
  const counts = TYPES.map((t) => ({
    x: t,
    y: plans.filter((p) => p.network_type === t).length,
  }))

  return (
    <>
      <div id="h">
        <TopNavigation identity={{ href: '#', title: '금융상품 현황' }} />
      </div>
      <AppLayout
        headerSelector="#h"
        navigationHide
        toolsHide
        content={
          <ContentLayout>
            <SpaceBetween size="l">
              <ColumnLayout columns={5}>
                <Tile label="전체 상품 수" value={filtered.length.toLocaleString('ko-KR')} />
                <Tile label="상품유형 수" value={String(typeCount)} />
                <Tile label="전체 가입자 수" value={totalSubscribers.toLocaleString('ko-KR')} />
                <Tile label="평균 월납입액" value={won(Math.round(meanFee))} />
                <Tile label="대상 고객군 수" value={String(segmentCount)} />
              </ColumnLayout>

              <Container header={<Header variant="h2">상품유형별 상품 수</Header>}>
                <BarChart
                  series={[{ title: '상품 수', type: 'bar', data: counts }]}
                  xScaleType="categorical"
                  xTitle="상품유형"
                  yTitle="상품 수"
                  yDomain={[0, 5]}
                  hideFilter
                  hideLegend
                  height={260}
                  ariaLabel="상품유형별 상품 수 막대 차트"
                  empty={<Box textAlign="center" color="inherit">데이터 없음</Box>}
                  noMatch={<Box textAlign="center" color="inherit">일치하는 데이터 없음</Box>}
                  i18nStrings={{
                    chartAriaRoleDescription: '막대 차트',
                    xTickFormatter: (v) => String(v),
                    yTickFormatter: (v) => String(v),
                  }}
                />
              </Container>

              <Container header={<Header variant="h2">상품 목록</Header>}>
                <SpaceBetween size="m">
                <SegmentedControl
                  selectedId={filter}
                  onChange={({ detail }) => setFilter(detail.selectedId)}
                  label="상품유형 필터"
                  options={FILTERS.map((f) => ({ id: f, text: f }))}
                />
                <Table<Plan>
                  variant="embedded"
                  items={displayed}
                  sortingColumn={sortingColumn ?? undefined}
                  sortingDescending={sortingDescending}
                  onSortingChange={({ detail }) => {
                    setSortingColumn(detail.sortingColumn)
                    setSortingDescending(!!detail.isDescending)
                  }}
                  empty={<Box textAlign="center" color="inherit">해당 유형의 상품이 없습니다</Box>}
                  trackBy="plan_id"
                  columnDefinitions={[
                    { id: 'plan_id', header: '상품번호', cell: (p) => p.plan_id },
                    { id: 'plan_name', header: '상품명', cell: (p) => p.plan_name },
                    {
                      id: 'network_type',
                      header: '유형',
                      cell: (p) =>
                        typeIndicator[p.network_type] ? (
                          <StatusIndicator type={typeIndicator[p.network_type]}>
                            {p.network_type}
                          </StatusIndicator>
                        ) : (
                          <Badge>{p.network_type}</Badge>
                        ),
                    },
                    { id: 'monthly_fee', header: '월납입액', cell: (p) => won(p.monthly_fee) },
                    { id: 'interest_rate', header: '연이자율', cell: (p) => p.interest_rate },
                    { id: 'limit_amount', header: '한도', cell: (p) => p.limit_amount },
                    { id: 'term_months', header: '기간', cell: (p) => p.term_months },
                    { id: 'target_segment', header: '대상', cell: (p) => p.target_segment },
                    {
                      id: 'subscriber_count',
                      header: '가입자 수',
                      cell: (p) => p.subscriber_count,
                      sortingField: 'subscriber_count',
                      sortingComparator: (a, b) => Number(a.subscriber_count) - Number(b.subscriber_count),
                    },
                  ]}
                />
                </SpaceBetween>
              </Container>
            </SpaceBetween>
          </ContentLayout>
        }
      />
    </>
  )
}
