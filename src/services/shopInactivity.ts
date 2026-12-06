import axios from 'axios'

/**
 * How serious the shop's run without sales is, from the retail API (GET Retail/shop/inactivity). Shops are closed after
 * the number of days without ticket sales set by MaxiLotto; the principal agent is told when 3 days are left, when 2
 * are left and on the last day.
 */
export type InactivityLevel =
  | 'off' // the rule is not in use: nothing is shown
  | 'active' // sold today or yesterday
  | 'quiet' // a day or more without sales, more than 3 days left
  | 'threeDaysLeft'
  | 'twoDaysLeft'
  | 'lastDay'
  | 'closed' // closed by this rule
  | 'switchedOff' // switched off by MaxiLotto for another reason

export interface ShopInactivityStatus {
  enabled: boolean
  allowedDays: number | null
  level: InactivityLevel
  shopId: number
  shopName: string | null
  shopActive: boolean
  lastSaleDate: string | null
  daysWithoutSales: number
  daysLeft: number
  lastDayToSell: string | null
  closesOn: string | null
  closedAt: string | null
  reopenedAt: string | null
  title: string | null
  message: string | null
}

/** The signed-in agent's shop (the API takes it from the sign-in, not from the page). */
export async function fetchShopInactivity(): Promise<ShopInactivityStatus | null> {
  const res = await axios.get<ShopInactivityStatus>('Retail/shop/inactivity')
  return res.data && typeof res.data === 'object' ? res.data : null
}

/** A date-only value from the API ("2026-12-08T00:00:00") as a local date, without a time-zone shift. */
export function apiDay(value: string | null | undefined): Date | null {
  if (!value) return null
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value)
  return match ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])) : null
}
