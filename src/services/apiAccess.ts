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
    /** Sent by retail API builds from 2026-12-21 */
    sureBallsPercent?: number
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
  /** A test notification (Try it, or POST /webhooks/test): made-up data, "test": true in the body */
  test?: boolean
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

/** GET customers/{id}: the customer with totals for the from–to asked for (all time when none is given) */
export interface ShopIntegrationCustomerDetail {
  id: number
  firstName: string
  lastName: string
  email: string
  phone?: string | null
  externalReference?: string | null
  status: string
  createdAt: string
  updatedAt: string
  totals: ShopApiCustomerRow['totals']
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

export interface ShopApiStatus {
  /** 'active', 'inactive' (switched off by MaxiLotto, history still readable) or 'none' */
  status: 'active' | 'inactive' | 'none' | string
  showMenu: boolean
}

/**
 * The app's API address already ends in /api/v1 (VITE_APP_API_URL), so the agency endpoints are relative to it.
 * Writing 'api/v1/agency/...' here made every call go to /api/v1/api/v1/... and fail with 404.
 */
const BASE = 'agency/api-access'

/**
 * Where the partner API lives: the same host as the agency web's API, without /api/v1, e.g.
 * https://shopapi.maxilotto.ng. Partner calls are made to `${apiRoot()}/api/integration/v1/...`.
 */
export function apiRoot(): string {
  const configured = String(import.meta.env.VITE_APP_API_URL || '').trim()
  if (!configured) return window.location.origin
  return configured.replace(/\/+$/, '').replace(/\/api\/v1$/i, '')
}

/** The partner API's base address, shown in the docs and used by the test console */
export function partnerApiBase(): string {
  return `${apiRoot()}/api/integration/v1`
}

// Separate un-intercepted axios instance for the test console, so a partner bearer token never mixes with the
// agency web's own session token. It talks to the partner API's host, not to /api/v1.
const playgroundHttp = axios.create({
  baseURL: apiRoot(),
  validateStatus: () => true,
})

export const agencyApiAccess = {
  async overview(): Promise<ShopApiAccessView> {
    const { data } = await axios.get<ShopApiAccessView>(BASE)
    return data
  },

  /** Cheap check for the menu, made on every visit so a switch in Retail Admin shows without signing in again */
  async status(): Promise<ShopApiStatus> {
    const { data } = await axios.get<ShopApiStatus>(`${BASE}/status`)
    return data
  },

  async myIp(): Promise<string> {
    const { data } = await axios.get<{ ip: string }>(`${BASE}/my-ip`)
    return data?.ip ?? ''
  },

  // Settings are saved with POST: IIS on the production servers refuses PUT.
  async updateAllowedIps(allowedIps: string[]): Promise<ShopApiAccessView> {
    const { data } = await axios.post<ShopApiAccessView>(`${BASE}/allowed-ips`, { allowedIps })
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
    const { data } = await axios.post<{ view: ShopApiAccessView; secret?: ShopApiWebhookSecretCreated | null }>(`${BASE}/webhook`, { url })
    return data
  },

  async rotateWebhookSecret(): Promise<ShopApiWebhookSecretCreated> {
    const { data } = await axios.post<ShopApiWebhookSecretCreated>(`${BASE}/webhook/rotate-secret`)
    return data
  },

  /** Queues a test notification of one event type (webhook.test when left out) to the agency's webhook URL. */
  async testWebhook(type?: string): Promise<{ eventId: string; queued: boolean; event: ShopApiWebhookEventDetail }> {
    const { data } = await axios.post<{ eventId: string; queued: boolean; event: ShopApiWebhookEventDetail }>(
      `${BASE}/webhook/test`,
      type ? { type } : {},
    )
    return data
  },

  async setEmail(email: string | null): Promise<ShopApiAccessView> {
    const { data } = await axios.post<ShopApiAccessView>(`${BASE}/email`, { email })
    return data
  },

  async setLowBalanceAlert(amount: number | null): Promise<ShopApiAccessView> {
    const { data } = await axios.post<ShopApiAccessView>(`${BASE}/low-balance-alert`, { amount })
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

  // No block/unblock: an agency manages its own customers on its own side; MaxiLotto staff can block from Retail Admin.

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
    method: 'GET' | 'POST'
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
