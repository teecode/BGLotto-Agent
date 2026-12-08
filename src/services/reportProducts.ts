import { count, moneyExact } from '@/services/format'

export type ProductTabKey = 'all' | '590' | 'accumulator' | 'sureball'

export const PRODUCT_TABS: Array<{ key: ProductTabKey; label: string }> = [
  { key: 'all', label: 'All Games' },
  { key: '590', label: '5/90' },
  { key: 'accumulator', label: 'Accumulator' },
  { key: 'sureball', label: 'Sure Balls' },
]

const n = (v: unknown): number => {
  const num = Number(v)
  return Number.isFinite(num) ? num : 0
}

export interface ProductMetrics {
  grossSales: number | null
  cancelled: number | null
  netSales: number
  commission: number
  paid: number
  claimedCount: number | null
  balance: number
}

export function metricsForRow(row: any, product: ProductTabKey): ProductMetrics {
  if (product === '590') {
    const netSales = n(row?.lotto590Sales)
    const commission = n(row?.lotto590Commission)
    const paid = n(row?.lotto590Winnings)
    return { grossSales: null, cancelled: null, netSales, commission, paid, claimedCount: null, balance: netSales - commission - paid }
  }
  if (product === 'accumulator') {
    const netSales = n(row?.accumulatorSales)
    const commission = n(row?.accumulatorCommission)
    const paid = n(row?.accumulatorWinnings)
    return { grossSales: null, cancelled: null, netSales, commission, paid, claimedCount: null, balance: netSales - commission - paid }
  }
  if (product === 'sureball') {
    const netSales = n(row?.sureballSales)
    const commission = n(row?.sureballCommission)
    const paid = n(row?.sureballWinnings)
    return { grossSales: null, cancelled: null, netSales, commission, paid, claimedCount: null, balance: netSales - commission - paid }
  }
  const grossSales = n(row?.sales)
  const cancelled = n(row?.cancelled)
  const netSales = grossSales - cancelled
  const commission = n(row?.commission ?? row?.commision)
  const paid = n(row?.paid ?? row?.claimed ?? row?.winnings)
  const balance = row?.net_Balance !== undefined ? n(row.net_Balance) : netSales - commission - paid
  return {
    grossSales,
    cancelled,
    netSales,
    commission,
    paid,
    claimedCount: row?.claimedCount ?? 0,
    balance,
  }
}

export function buildProductTableHeader(
  entityColumns: Array<{ label: string; key: string }>,
  product: ProductTabKey
): Array<{ label: string; key: string }> {
  if (product === 'all') {
    return [
      ...entityColumns,
      { label: 'Gross Sales', key: 'grossSales' },
      { label: 'Cancelled', key: 'cancelled' },
      { label: 'Net Sales', key: 'netSales' },
      { label: 'Commission', key: 'commission' },
      { label: 'Prizes Paid', key: 'paid' },
      { label: 'Tickets Paid', key: 'claimedCount' },
      { label: 'Net Payable', key: 'balance' },
    ]
  }
  const prefix = product === '590' ? '5/90' : product === 'accumulator' ? 'Accum.' : 'Sure Balls'
  return [
    ...entityColumns,
    { label: `${prefix} Net Sales`, key: 'netSales' },
    { label: `${prefix} Commission`, key: 'commission' },
    { label: `${prefix} Prizes Paid`, key: 'paid' },
    { label: `${prefix} Net Payable`, key: 'balance' },
  ]
}

export function projectRowsForProduct(rows: any[], product: ProductTabKey): any[] {
  const mapped = (rows || []).map((row) => {
    const m = metricsForRow(row, product)
    return { ...row, ...m }
  })
  if (product === 'all') return mapped
  return mapped.filter((row) => row.netSales !== 0 || row.commission !== 0 || row.paid !== 0)
}

export function buildFiguresFromSummary(rows: any[], product: ProductTabKey, summaryData?: any) {
  if (product === 'all' && summaryData) {
    const gross = n(summaryData.totalSales)
    const cancelled = n(summaryData.totalCanceled)
    const net = n(summaryData.totalNetSales ?? gross - cancelled)
    const commission = n(summaryData.totalCommission ?? summaryData.commision)
    const paid = n(summaryData.totalPaid ?? summaryData.totalClaimed)
    const paidCount = n(summaryData.totalClaimedCount)
    const balance = n(summaryData.totalNetBalance)
    return [
      { label: 'Gross sales', value: moneyExact(gross) },
      { label: 'Cancelled', value: moneyExact(cancelled) },
      { label: 'Net sales', value: moneyExact(net) },
      { label: 'Commission earned', value: moneyExact(commission) },
      { label: 'Prizes paid', value: moneyExact(paid), note: `${count(paidCount)} ticket${paidCount === 1 ? '' : 's'}` },
      { label: 'Net payable', value: moneyExact(balance), negative: balance < 0, note: balance < 0 ? 'Company owes agency' : 'Due to MaxiLotto' },
    ]
  }

  const projected = projectRowsForProduct(rows, product)
  const sum = (k: keyof ProductMetrics) => projected.reduce((acc, r) => acc + n(r[k]), 0)
  const net = sum('netSales')
  const commission = sum('commission')
  const paid = sum('paid')
  const balance = sum('balance')

  if (product === 'all') {
    const gross = sum('grossSales')
    const cancelled = sum('cancelled')
    const paidCount = sum('claimedCount')
    return [
      { label: 'Gross sales', value: moneyExact(gross) },
      { label: 'Cancelled', value: moneyExact(cancelled) },
      { label: 'Net sales', value: moneyExact(net) },
      { label: 'Commission earned', value: moneyExact(commission) },
      { label: 'Prizes paid', value: moneyExact(paid), note: `${count(paidCount)} ticket${paidCount === 1 ? '' : 's'}` },
      { label: 'Net payable', value: moneyExact(balance), negative: balance < 0, note: balance < 0 ? 'Company owes agency' : 'Due to MaxiLotto' },
    ]
  }

  const prefix = product === '590' ? '5/90' : product === 'accumulator' ? 'Accumulator' : 'Sure Balls'
  return [
    { label: `${prefix} net sales`, value: moneyExact(net), note: 'After cancelled tickets' },
    { label: `${prefix} commission`, value: moneyExact(commission) },
    { label: `${prefix} prizes paid`, value: moneyExact(paid) },
    { label: `${prefix} net payable`, value: moneyExact(balance), negative: balance < 0, note: balance < 0 ? 'Company owes agency' : 'Due to MaxiLotto' },
  ]
}
