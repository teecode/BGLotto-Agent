import axios from 'axios'

export interface ShopApiKeyView {
  keyId: string
  label: string
  secretHint: string
  createdAt: string
  lastUsedAt?: string | null
  lastUsedIp?: string | null
  revokedAt?: string | null
  active: boolean
}

export interface ShopApiKeyCreated {
  keyId: string
  secret: string
  label: string
  createdAt: string
}

export interface ShopApiWebhookSecretCreated {
  secret: string
  hint: string
}

export interface ShopIntegrationPermissionsView {
  createCustomers: boolean
  play: boolean
  cancel: boolean
  cancelWindowMinutes: number
  requestPayouts: boolean
  autoSettleWinningsToWallet: boolean
  maxStakePerTicket?: number | null
  dailyStakeLimit?: number | null
  webhookEvents: string[]
}

export interface ShopApiMoneySummary {
  balance: number
  creditLimit: number
  creditUsed: number
  availableToPlay: number
  withdrawable: number
  stakedToday: number
  wonToday: number
  commissionToday: number
  stakedThisMonth: number
  wonThisMonth: number
  commissionThisMonth: number
  overCreditLimit: boolean
}

export interface ShopApiAccessView {
  status: 'none' | 'active' | 'inactive' | string
  shopId: number
  shopCode: string
  shopName: string
  principalAgentCustomerId: number
  principalAgentUsername: string
  apiTerminalSerial?: string | null
  activatedAt?: string | null
  deactivatedAt?: string | null
  deactivatedReason?: string | null
  accountEmail: string
  notificationEmail?: string | null
  noticesGoTo: string
  webhookUrl?: string | null
  webhookSecretHint?: string | null
  webhookFailuresInARow: number
  allowedIps: string[]
  keys: ShopApiKeyView[]
  maxKeys: number
  maxAllowedIps: number
  tokenMinutes: number
  requestsPerMinute: number
  commissions: {
    lotto590Percent: number
    accumulatorPercent: number
  }
  virtualAccount?: {
    bank?: string | null
    accountNumber?: string | null
  } | null
  permissions?: ShopIntegrationPermissionsView | null
  money?: ShopApiMoneySummary | null
  lowBalanceAlert?: number | null
  apiCustomers: number
}

export interface ShopWebhookAttemptView {
  at: string
  httpStatus?: number | null
  durationMs: number
  error?: string | null
  responseSnippet?: string | null
}

export interface ShopApiWebhookEventView {
  id: string
  type: string
  createdAt: string
  status: string
  attempts: number
  lastAttemptAt?: string | null
  lastStatusCode?: number | null
  lastError?: string | null
  deliveredAt?: string | null
  nextAttemptAt?: string | null
  customerId?: number | null
  ticketId?: number | null
  resendCount: number
  lastResentAt?: string | null
  lastResentBy?: string | null
}

export interface ShopApiWebhookEventDetail extends ShopApiWebhookEventView {
  body: string
  attemptHistory: ShopWebhookAttemptView[]
}

export interface ShopIntegrationPage<T> {
  data: T[]
  page: number
  pageSize: number
  total: number
  hasMore: boolean
}

export interface ShopApiCustomerRow {
  id: number
  firstName: string
  lastName: string
  email: string
  phone?: string | null
  externalReference?: string | null
  status: string
  createdAt: string
  updatedAt: string
  blockedReason?: string | null
  blockedAt?: string | null
  totals: {
    tickets: number
    staked: number
    won: number
    commission: number
    net: number
    lastPlayedAt?: string | null
  }
}

export interface ShopIntegrationCustomerDetail extends ShopApiCustomerRow {
  from: string
  to: string
  rangeTotals: {
    tickets: number
    staked: number
    won: number
    commission: number
    net: number
    lastPlayedAt?: string | null
  }
}

export interface ShopIntegrationTicketSummary {
  ticketId: number
  reference?: string | null
  dailyGameId: number
  game: string
  drawDate?: string | null
  type: string
  status: string
  stake: number
  possibleWin: number
  wonAmount: number
  paid: boolean
  placedAt: string
  settledAt?: string | null
  customer?: {
    id: number
    externalReference?: string | null
    name?: string | null
  } | null
  commission: number
  commissionReversed: number
}

export interface ShopIntegrationTicket extends ShopIntegrationTicketSummary {
  bets: Array<{
    betTypeId: number
    betType: string
    numbers: number[]
    againstNumbers?: number[] | null
    drawSet: string
    lines: number
    stakePerLine: number
    stake: number
    possibleWin: number
    wonAmount: number
    status: string
  }>
  result?: {
    winning: number[]
    machine?: number[] | null
  } | null
}

export interface ShopApiAuditEntryView {
  at: string
  actorType: string
  actor: string
  action: string
  description: string
  changes: Array<{ field: string; from?: string | null; to?: string | null }>
  note?: string | null
}

const BASE = 'api/v1/agency/api-access'

// Separate un-intercepted axios instance for the interactive Partner API Playground
// so sending partner bearer tokens never conflicts with the AgencyWeb user session token.
const playgroundHttp = axios.create({
  baseURL: import.meta.env.VITE_APP_API_URL,
  validateStatus: () => true,
})

export const agencyApiAccess = {
  async overview(): Promise<ShopApiAccessView> {
    const { data } = await axios.get<ShopApiAccessView>(BASE)
    return data
  },

  async myIp(): Promise<string> {
    const { data } = await axios.get<{ ip: string }>(`${BASE}/my-ip`)
    return data?.ip ?? ''
  },

  async updateAllowedIps(allowedIps: string[]): Promise<ShopApiAccessView> {
    const { data } = await axios.put<ShopApiAccessView>(`${BASE}/allowed-ips`, { allowedIps })
    return data
  },

  async createKey(label: string, password: string): Promise<ShopApiKeyCreated> {
    const { data } = await axios.post<ShopApiKeyCreated>(`${BASE}/keys`, { label, password })
    return data
  },

  async revokeKey(keyId: string, reason?: string): Promise<ShopApiAccessView> {
    const { data } = await axios.post<ShopApiAccessView>(`${BASE}/keys/${encodeURIComponent(keyId)}/revoke`, { reason })
    return data
  },

  async setWebhook(url: string | null): Promise<{ view: ShopApiAccessView; secret?: ShopApiWebhookSecretCreated | null }> {
    const { data } = await axios.put<{ view: ShopApiAccessView; secret?: ShopApiWebhookSecretCreated | null }>(`${BASE}/webhook`, { url })
    return data
  },

  async rotateWebhookSecret(): Promise<ShopApiWebhookSecretCreated> {
    const { data } = await axios.post<ShopApiWebhookSecretCreated>(`${BASE}/webhook/rotate-secret`)
    return data
  },

  async testWebhook(): Promise<{ eventId: string; queued: boolean }> {
    const { data } = await axios.post<{ eventId: string; queued: boolean }>(`${BASE}/webhook/test`)
    return data
  },

  async setEmail(email: string | null): Promise<ShopApiAccessView> {
    const { data } = await axios.put<ShopApiAccessView>(`${BASE}/email`, { email })
    return data
  },

  async setLowBalanceAlert(amount: number | null): Promise<ShopApiAccessView> {
    const { data } = await axios.put<ShopApiAccessView>(`${BASE}/low-balance-alert`, { amount })
    return data
  },

  async listDeliveries(params: Record<string, unknown>): Promise<ShopIntegrationPage<ShopApiWebhookEventView>> {
    const { data } = await axios.get<ShopIntegrationPage<ShopApiWebhookEventView>>(`${BASE}/deliveries`, { params })
    return data
  },

  async getDelivery(eventId: string): Promise<ShopApiWebhookEventDetail> {
    const { data } = await axios.get<ShopApiWebhookEventDetail>(`${BASE}/deliveries/${encodeURIComponent(eventId)}`)
    return data
  },

  async resendDelivery(eventId: string): Promise<ShopApiWebhookEventView> {
    const { data } = await axios.post<ShopApiWebhookEventView>(`${BASE}/deliveries/${encodeURIComponent(eventId)}/resend`)
    return data
  },

  async resendFailed(from?: string, to?: string): Promise<{ queued: number; totalFailed: number }> {
    const { data } = await axios.post<{ queued: number; totalFailed: number }>(`${BASE}/deliveries/resend-failed`, { from: from || null, to: to || null })
    return data
  },

  async listCustomers(params: Record<string, unknown>): Promise<ShopIntegrationPage<ShopApiCustomerRow>> {
    const { data } = await axios.get<ShopIntegrationPage<ShopApiCustomerRow>>(`${BASE}/customers`, { params })
    return data
  },

  async getCustomer(apiCustomerId: number, from?: string, to?: string): Promise<ShopIntegrationCustomerDetail> {
    const { data } = await axios.get<ShopIntegrationCustomerDetail>(`${BASE}/customers/${apiCustomerId}`, {
      params: { from: from || undefined, to: to || undefined },
    })
    return data
  },

  async exportCustomersCsv(params: Record<string, unknown>): Promise<Blob> {
    const { data } = await axios.get<Blob>(`${BASE}/customers/export`, { params, responseType: 'blob' })
    return data
  },

  async blockCustomer(id: number, reason?: string): Promise<ShopApiCustomerRow> {
    const { data } = await axios.post<ShopApiCustomerRow>(`${BASE}/customers/${id}/block`, { reason })
    return data
  },

  async unblockCustomer(id: number, reason?: string): Promise<ShopApiCustomerRow> {
    const { data } = await axios.post<ShopApiCustomerRow>(`${BASE}/customers/${id}/unblock`, { reason })
    return data
  },

  async listTickets(params: Record<string, unknown>): Promise<ShopIntegrationPage<ShopIntegrationTicketSummary>> {
    const { data } = await axios.get<ShopIntegrationPage<ShopIntegrationTicketSummary>>(`${BASE}/tickets`, { params })
    return data
  },

  async getTicket(ticketId: number): Promise<ShopIntegrationTicket> {
    const { data } = await axios.get<ShopIntegrationTicket>(`${BASE}/tickets/${ticketId}`)
    return data
  },

  async listAudit(params: Record<string, unknown>): Promise<ShopIntegrationPage<ShopApiAuditEntryView>> {
    const { data } = await axios.get<ShopIntegrationPage<ShopApiAuditEntryView>>(`${BASE}/audit`, { params })
    return data
  },

  async runPlaygroundAttempt(opts: {
    method: 'GET' | 'POST' | 'PUT'
    path: string
    token?: string
    body?: unknown
  }): Promise<{ status: number; durationMs: number; data: unknown }> {
    const started = performance.now()
    const cleanPath = opts.path.startsWith('/') ? opts.path.slice(1) : opts.path
    const headers: Record<string, string> = { Accept: 'application/json' }
    if (opts.token?.trim()) headers.Authorization = `Bearer ${opts.token.trim()}`
    const res = await playgroundHttp.request({
      method: opts.method,
      url: cleanPath,
      headers,
      data: opts.method === 'GET' ? undefined : opts.body,
    })
    return {
      status: res.status,
      durationMs: Math.round(performance.now() - started),
      data: res.data,
    }
  },
}
