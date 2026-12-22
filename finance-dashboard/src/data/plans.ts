export interface Plan {
  plan_id: number
  plan_name: string
  network_type: string
  monthly_fee: number
  interest_rate: string
  limit_amount: string
  term_months: string
  target_segment: string
  subscriber_count: number
}

export const plans: Plan[] = [
  { plan_id: 1, plan_name: '청년 희망 자유적금', network_type: '적금', monthly_fee: 300000, interest_rate: '4.20%', limit_amount: '-', term_months: '24개월', target_segment: '청년', subscriber_count: 142 },
  { plan_id: 2, plan_name: '직장인 급여 적금', network_type: '적금', monthly_fee: 500000, interest_rate: '3.80%', limit_amount: '-', term_months: '36개월', target_segment: '직장인', subscriber_count: 118 },
  { plan_id: 3, plan_name: '시니어 안심 정기예금', network_type: '예금', monthly_fee: 10000000, interest_rate: '3.50%', limit_amount: '-', term_months: '12개월', target_segment: '시니어', subscriber_count: 53 },
  { plan_id: 4, plan_name: '자유입출금 파킹통장', network_type: '예금', monthly_fee: 0, interest_rate: '3.10%', limit_amount: '-', term_months: '-', target_segment: '일반', subscriber_count: 210 },
  { plan_id: 5, plan_name: '주택청약 종합저축', network_type: '적금', monthly_fee: 100000, interest_rate: '2.90%', limit_amount: '-', term_months: '-', target_segment: '청년', subscriber_count: 176 },
  { plan_id: 6, plan_name: '청년 전월세 보증금 대출', network_type: '대출', monthly_fee: 0, interest_rate: '3.20%', limit_amount: '10000만원', term_months: '24개월', target_segment: '청년', subscriber_count: 61 },
  { plan_id: 7, plan_name: '직장인 신용대출', network_type: '대출', monthly_fee: 0, interest_rate: '5.80%', limit_amount: '8000만원', term_months: '36개월', target_segment: '직장인', subscriber_count: 88 },
  { plan_id: 8, plan_name: '주택담보 대출', network_type: '대출', monthly_fee: 0, interest_rate: '4.40%', limit_amount: '50000만원', term_months: '360개월', target_segment: '직장인', subscriber_count: 47 },
  { plan_id: 9, plan_name: '소상공인 사업자 대출', network_type: '대출', monthly_fee: 0, interest_rate: '6.10%', limit_amount: '20000만원', term_months: '60개월', target_segment: '자영업자', subscriber_count: 39 },
  { plan_id: 10, plan_name: '비상금 마이너스 통장', network_type: '대출', monthly_fee: 0, interest_rate: '6.90%', limit_amount: '3000만원', term_months: '12개월', target_segment: '일반', subscriber_count: 72 },
  { plan_id: 11, plan_name: 'youth 체크카드', network_type: '신용카드', monthly_fee: 0, interest_rate: '-', limit_amount: '-', term_months: '-', target_segment: '청년', subscriber_count: 134 },
  { plan_id: 12, plan_name: '직장인 캐시백 신용카드', network_type: '신용카드', monthly_fee: 15000, interest_rate: '-', limit_amount: '1000만원', term_months: '-', target_segment: '직장인', subscriber_count: 97 },
  { plan_id: 13, plan_name: '트래블 마일리지 카드', network_type: '신용카드', monthly_fee: 30000, interest_rate: '-', limit_amount: '2000만원', term_months: '-', target_segment: '직장인', subscriber_count: 64 },
  { plan_id: 14, plan_name: '프리미엄 플래티넘 카드', network_type: '신용카드', monthly_fee: 100000, interest_rate: '-', limit_amount: '5000만원', term_months: '-', target_segment: 'VIP', subscriber_count: 21 },
  { plan_id: 15, plan_name: '시니어 우대 정기적금', network_type: '적금', monthly_fee: 400000, interest_rate: '4.00%', limit_amount: '-', term_months: '24개월', target_segment: '시니어', subscriber_count: 58 },
  { plan_id: 17, plan_name: '청년 도약 정기예금', network_type: '예금', monthly_fee: 1000000, interest_rate: '3.90%', limit_amount: '-', term_months: '12개월', target_segment: '청년', subscriber_count: 33 },
]
