<template>
  <div class="grid gap-6 xl:grid-cols-12">
    <!-- Contents -->
    <nav class="xl:col-span-3" aria-label="Documentation contents">
      <div class="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm dark:border-navy-700 dark:bg-navy-800 xl:sticky xl:top-4">
        <p class="eyebrow">Contents</p>
        <ul class="mt-2 space-y-0.5 text-sm">
          <li v-for="item in contents" :key="item.id">
            <a
              :href="`#${item.id}`"
              class="block rounded-lg px-2 py-1 text-navy-600 hover:bg-navy-50 hover:text-navy-800 dark:text-navy-200 dark:hover:bg-navy-700"
              :class="{ 'pl-5 text-xs': item.sub }"
              @click.prevent="jump(item.id)"
            >
              {{ item.label }}
            </a>
          </li>
        </ul>
        <div class="mt-4 border-t border-gray-100 pt-3 dark:border-navy-700">
          <p class="text-xs font-semibold text-navy-500">Examples in</p>
          <div class="mt-1.5 flex flex-wrap gap-1">
            <button
              v-for="l in langs"
              :key="l.id"
              type="button"
              class="rounded-md px-2.5 py-1 text-xs font-semibold"
              :class="lang === l.id ? 'bg-brand-500 text-white' : 'bg-gray-100 text-navy-600 hover:bg-gray-200 dark:bg-navy-700 dark:text-navy-200'"
              @click="lang = l.id"
            >
              {{ l.label }}
            </button>
          </div>
        </div>
      </div>
    </nav>

    <div class="space-y-6 xl:col-span-9">
      <!-- Your details -->
      <section id="api-doc-details" class="doc-card">
        <h2 class="doc-h2">Your details</h2>
        <p class="doc-p">Everything below is filled in with your own values. Keep your API secret on your server: never put it in a web page or a phone app.</p>
        <dl class="mt-4 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
          <div v-for="d in details" :key="d.label" class="flex items-baseline justify-between gap-3 border-b border-gray-100 py-1.5 dark:border-navy-700">
            <dt class="text-navy-400">{{ d.label }}</dt>
            <dd class="flex items-center gap-1.5 text-right font-semibold text-navy-700 dark:text-white">
              <span :class="{ 'font-mono text-xs': d.mono }">{{ d.value }}</span>
              <button v-if="d.copy" type="button" class="text-xs font-semibold text-brand-600 hover:underline dark:text-brand-300" @click="copy(d.value)">Copy</button>
            </dd>
          </div>
        </dl>
      </section>

      <!-- Quick start -->
      <section id="api-doc-start" class="doc-card">
        <h2 class="doc-h2">Quick start: your first ticket in five calls</h2>
        <ol class="mt-3 space-y-4">
          <li v-for="(s, i) in quickStart" :key="s.title" class="flex gap-3">
            <span class="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-brand-500 text-xs font-bold text-white">{{ i + 1 }}</span>
            <div class="min-w-0 flex-1">
              <p class="font-semibold text-navy-700 dark:text-white">{{ s.title }}</p>
              <p class="doc-p">{{ s.text }}</p>
              <CodeBlock v-if="s.endpoint" :code="example(s.endpoint)" class="mt-2" @copy="copy" />
            </div>
          </li>
        </ol>
      </section>

      <!-- Rules -->
      <section id="api-doc-rules" class="doc-card">
        <h2 class="doc-h2">How it works</h2>
        <div class="mt-3 grid gap-4 md:grid-cols-2">
          <div v-for="r in rules" :key="r.title" class="rounded-xl border border-gray-100 p-4 dark:border-navy-700">
            <p class="font-semibold text-navy-700 dark:text-white">{{ r.title }}</p>
            <p v-for="(line, i) in r.lines" :key="i" class="mt-1.5 text-sm text-navy-500 dark:text-navy-300">{{ line }}</p>
          </div>
        </div>
      </section>

      <!-- Endpoints -->
      <section v-for="g in groups" :id="`api-doc-${g.id}`" :key="g.id" class="doc-card">
        <h2 class="doc-h2">{{ g.title }}</h2>
        <p class="doc-p">{{ g.about }}</p>
        <div class="mt-4 space-y-6">
          <article v-for="e in g.endpoints" :id="`api-doc-ep-${e.id}`" :key="e.id" class="rounded-xl border border-gray-100 p-4 dark:border-navy-700">
            <div class="flex flex-wrap items-center gap-2">
              <span class="rounded-md px-2 py-0.5 font-mono text-xs font-bold" :class="e.method === 'GET' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300' : 'bg-brand-100 text-brand-700 dark:bg-brand-500/20 dark:text-brand-200'">{{ e.method }}</span>
              <code class="font-mono text-sm font-semibold text-navy-700 dark:text-white">{{ e.path }}</code>
              <span class="text-sm text-navy-400">· {{ e.title }}</span>
            </div>
            <p class="doc-p mt-2">{{ e.about }}</p>
            <ul v-if="e.notes?.length" class="mt-2 list-disc space-y-1 pl-5 text-sm text-navy-500 dark:text-navy-300">
              <li v-for="(n, i) in e.notes" :key="i">{{ n }}</li>
            </ul>
            <div v-if="e.params?.length" class="mt-3 overflow-x-auto">
              <table class="w-full text-left text-xs">
                <thead>
                  <tr class="border-b border-gray-100 uppercase text-navy-400 dark:border-navy-700">
                    <th class="py-1.5 pr-3">Field</th>
                    <th class="py-1.5 pr-3">Where</th>
                    <th class="py-1.5 pr-3">Required</th>
                    <th class="py-1.5">Meaning</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-gray-100 dark:divide-navy-700">
                  <tr v-for="p in e.params" :key="p.name">
                    <td class="py-1.5 pr-3 font-mono font-semibold text-navy-700 dark:text-white">{{ p.name }}</td>
                    <td class="py-1.5 pr-3 text-navy-400">{{ p.in }}</td>
                    <td class="py-1.5 pr-3" :class="p.required ? 'font-semibold text-navy-700 dark:text-white' : 'text-navy-400'">{{ p.required ? 'yes' : 'no' }}</td>
                    <td class="py-1.5 text-navy-500 dark:text-navy-300">{{ p.about }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div class="mt-3 grid gap-3 lg:grid-cols-2">
              <div>
                <p class="doc-label">Request</p>
                <CodeBlock :code="example(e)" @copy="copy" />
              </div>
              <div>
                <p class="doc-label">Response · {{ e.status }}</p>
                <CodeBlock :code="json(e.response)" @copy="copy" />
              </div>
            </div>
            <p v-if="e.errors?.length" class="mt-2 text-xs text-navy-400">
              Errors you may get:
              <code v-for="(c, i) in e.errors" :key="c" class="font-mono text-navy-600 dark:text-navy-200">{{ c }}{{ i < e.errors.length - 1 ? ', ' : '' }}</code>
            </p>
          </article>
        </div>
      </section>

      <!-- Webhooks -->
      <section id="api-doc-webhooks" class="doc-card">
        <h2 class="doc-h2">Webhooks</h2>
        <p class="doc-p">
          MaxiLotto tells your server when something happens (a ticket wins, a withdrawal is paid…) by sending a POST with a JSON body to your webhook
          address, set on the Keys &amp; Webhook tab{{ view.webhookUrl ? ` (now ${view.webhookUrl})` : ' (not set yet)' }}.
        </p>
        <div class="mt-4 grid gap-4 md:grid-cols-2">
          <div class="rounded-xl border border-gray-100 p-4 text-sm dark:border-navy-700">
            <p class="font-semibold text-navy-700 dark:text-white">What arrives</p>
            <ul class="mt-2 space-y-1 font-mono text-xs text-navy-600 dark:text-navy-200">
              <li>X-MaxiLotto-Event: ticket.won</li>
              <li>X-MaxiLotto-Delivery: evt_5f2c… (same id on every retry)</li>
              <li>X-MaxiLotto-Timestamp: 1766325731 (Unix seconds)</li>
              <li>X-MaxiLotto-Signature: v1=&lt;64 hex characters&gt;</li>
            </ul>
            <p class="mt-2 text-xs text-navy-400">The body is <code class="font-mono">{ id, type, createdAt, data }</code>. Customers appear only as <code class="font-mono">{ id, externalReference }</code>: never a name, email or phone.</p>
          </div>
          <div class="rounded-xl border border-gray-100 p-4 text-sm dark:border-navy-700">
            <p class="font-semibold text-navy-700 dark:text-white">What your server must do</p>
            <ol class="mt-2 list-decimal space-y-1 pl-5 text-navy-500 dark:text-navy-300">
              <li>Check the signature (below) before trusting anything in the body.</li>
              <li>Answer any 2xx within 10 seconds; do slow work afterwards.</li>
              <li>Keep the X-MaxiLotto-Delivery id and ignore an id you have already handled: retries and resends reuse it.</li>
            </ol>
            <p class="mt-2 text-xs text-navy-400">
              No 2xx? MaxiLotto tries again after 30 s, 2 min, 10 min, 30 min, 1 h, 3 h, 6 h and 12 h, then marks the event failed and emails
              {{ view.noticesGoTo || 'your notification address' }}. Events are kept 30 days and can be resent from the Deliveries tab or the API.
            </p>
          </div>
        </div>

        <h3 id="api-doc-signature" class="doc-h3">Checking the signature</h3>
        <p class="doc-p">
          Take the timestamp header, a dot, and the body exactly as received (before any JSON parsing). Its HMAC-SHA256 with your signing secret, in
          lower-case hex after <code class="font-mono">v1=</code>, must equal the signature header. Refuse a timestamp more than 5 minutes away from now.
        </p>
        <div class="mt-3 flex flex-wrap gap-1">
          <button
            v-for="l in verifyLangs"
            :key="l.id"
            type="button"
            class="rounded-md px-2.5 py-1 text-xs font-semibold"
            :class="verifyLang === l.id ? 'bg-brand-500 text-white' : 'bg-gray-100 text-navy-600 hover:bg-gray-200 dark:bg-navy-700 dark:text-navy-200'"
            @click="verifyLang = l.id"
          >
            {{ l.label }}
          </button>
        </div>
        <CodeBlock :code="verifySnippets[verifyLang]" class="mt-2" @copy="copy" />
        <p class="mt-2 text-xs text-navy-400">
          Cannot do the maths on your side? <code class="font-mono">GET /webhooks/events/{id}</code> returns the genuine event from MaxiLotto, and
          <code class="font-mono">POST /webhooks/verify</code> checks a signature for you (both below, under Webhook events).
        </p>

        <div class="mt-4 space-y-2 rounded-xl border border-brand-200 bg-brand-50/40 p-4 dark:border-brand-500/30 dark:bg-brand-500/5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <p class="text-sm font-bold text-navy-700 dark:text-white">Try the check in your browser</p>
            <button type="button" class="text-xs font-semibold text-brand-600 hover:underline dark:text-brand-300" @click="fillSample">Fill in a signed sample</button>
          </div>
          <p class="text-xs text-navy-400">Nothing you type here leaves this page.</p>
          <div class="grid gap-2 sm:grid-cols-2">
            <input v-model="check.secret" type="password" autocomplete="off" placeholder="Signing secret (whsec_…)" class="doc-input" aria-label="Signing secret" />
            <input v-model="check.timestamp" type="text" placeholder="X-MaxiLotto-Timestamp" class="doc-input" aria-label="Timestamp" />
          </div>
          <input v-model="check.signature" type="text" placeholder="X-MaxiLotto-Signature (v1=…)" class="doc-input w-full" aria-label="Signature" />
          <textarea v-model="check.body" rows="3" placeholder="The body exactly as received" class="doc-input w-full" aria-label="Body" />
          <div class="flex flex-wrap items-center gap-2">
            <button type="button" class="rounded-lg bg-brand-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-600" @click="runCheck">Check signature</button>
            <span v-if="check.result" class="text-xs font-semibold" :class="check.valid ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'">{{ check.result }}</span>
          </div>
        </div>
      </section>

      <!-- Events -->
      <section id="api-doc-events" class="doc-card">
        <h2 class="doc-h2">Events</h2>
        <p class="doc-p">
          MaxiLotto chooses which events your agency receives; the ones marked <strong>On for you</strong> are sent now. To change the list, ask your
          MaxiLotto account manager.
        </p>
        <div class="mt-4 divide-y divide-gray-100 rounded-xl border border-gray-100 dark:divide-navy-700 dark:border-navy-700">
          <details v-for="ev in API_EVENTS" :key="ev.type" class="group p-3">
            <summary class="flex cursor-pointer list-none flex-wrap items-center gap-2">
              <code class="font-mono text-sm font-semibold text-navy-700 dark:text-white">{{ ev.type }}</code>
              <span class="text-sm text-navy-500 dark:text-navy-300">{{ ev.label }}</span>
              <span class="ml-auto rounded-full px-2 py-0.5 text-[11px] font-semibold" :class="eventOn(ev.type) ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300' : 'bg-gray-100 text-gray-500 dark:bg-navy-700 dark:text-navy-300'">
                {{ ev.always ? 'Always sent' : eventOn(ev.type) ? 'On for you' : 'Off' }}
              </span>
            </summary>
            <div class="mt-2 space-y-2 text-sm">
              <p class="text-navy-500 dark:text-navy-300"><strong class="text-navy-700 dark:text-white">When:</strong> {{ ev.when }}</p>
              <p class="text-navy-500 dark:text-navy-300"><strong class="text-navy-700 dark:text-white">What to do:</strong> {{ ev.todo }}</p>
              <CodeBlock :code="sampleBody(ev)" @copy="copy" />
            </div>
          </details>
        </div>
      </section>

      <!-- Errors -->
      <section id="api-doc-errors" class="doc-card">
        <h2 class="doc-h2">Errors</h2>
        <p class="doc-p">Every error has the same shape. Act on <code class="font-mono">code</code>; <code class="font-mono">message</code> is for people and may change.</p>
        <CodeBlock :code="json({ error: { code: 'customer_blocked', message: 'MaxiLotto has blocked this customer from placing tickets.' } })" class="mt-2" @copy="copy" />
        <div class="mt-3 overflow-x-auto">
          <table class="w-full text-left text-xs">
            <thead>
              <tr class="border-b border-gray-100 uppercase text-navy-400 dark:border-navy-700">
                <th class="py-1.5 pr-3">HTTP</th>
                <th class="py-1.5 pr-3">code</th>
                <th class="py-1.5">What it means / what to do</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-100 dark:divide-navy-700">
              <tr v-for="er in errors" :key="er.code">
                <td class="py-1.5 pr-3 font-mono text-navy-500">{{ er.http }}</td>
                <td class="py-1.5 pr-3 font-mono font-semibold text-navy-700 dark:text-white">{{ er.code }}</td>
                <td class="py-1.5 text-navy-500 dark:text-navy-300">{{ er.about }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <!-- Go live -->
      <section id="api-doc-golive" class="doc-card">
        <h2 class="doc-h2">Before you go live</h2>
        <ul class="mt-3 space-y-2 text-sm">
          <li v-for="c in goLive" :key="c.text" class="flex items-start gap-2">
            <AppIcon :name="c.done ? 'check' : 'clock'" class="mt-0.5 size-4 shrink-0" :class="c.done ? 'text-emerald-500' : 'text-navy-300'" />
            <span :class="c.done ? 'text-navy-700 dark:text-white' : 'text-navy-500 dark:text-navy-300'">{{ c.text }}</span>
          </li>
        </ul>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, defineComponent, h, reactive, ref } from 'vue'
import AppIcon from '@/components/AppIcon.vue'
import { partnerApiBase, type ShopApiAccessView } from '@/services/apiAccess'
import { API_EVENTS, sampleBody } from '@/services/apiEvents'

const props = defineProps<{ view: ShopApiAccessView }>()
const emit = defineEmits<{ notify: [type: 'ok' | 'error', text: string] }>()

/** A dark code box with a Copy button */
const CodeBlock = defineComponent({
  props: { code: { type: String, required: true } },
  emits: ['copy'],
  setup(p, { emit: e }) {
    return () =>
      h('div', { class: 'relative' }, [
        h(
          'button',
          {
            type: 'button',
            class: 'absolute right-2 top-2 rounded-md bg-white/10 px-2 py-0.5 text-[11px] font-semibold text-gray-200 hover:bg-white/20',
            onClick: () => e('copy', p.code),
          },
          'Copy',
        ),
        h('pre', { class: 'max-h-96 overflow-auto rounded-lg bg-navy-900 p-3 pr-14 font-mono text-[11px] leading-relaxed text-gray-100' }, p.code),
      ])
  },
})

// ------------------------------------------------------------------ values of this agency

const base = computed(() => partnerApiBase())
const activeKey = computed(() => props.view.keys.find((k) => k.active)?.keyId ?? 'mxk_your_key_id')
const perms = computed(() => props.view.permissions)
const naira = (n: number | null | undefined) => (n == null ? 'No limit' : `₦${Number(n).toLocaleString(undefined, { maximumFractionDigits: 2 })}`)

const details = computed(() => [
  { label: 'API address', value: base.value, mono: true, copy: true },
  { label: 'API key', value: activeKey.value, mono: true, copy: props.view.keys.some((k) => k.active) },
  { label: 'Tokens last', value: `${props.view.tokenMinutes} minutes` },
  { label: 'Requests allowed', value: `${props.view.requestsPerMinute} a minute` },
  { label: 'IP whitelist', value: props.view.allowedIps.length ? props.view.allowedIps.join(', ') : 'Off: any IP may call' },
  { label: 'Webhook address', value: props.view.webhookUrl || 'Not set' },
  { label: '5/90 commission', value: `${props.view.commissions.lotto590Percent}%` },
  { label: 'Accumulator commission', value: `${props.view.commissions.accumulatorPercent}%` },
  { label: 'Cancelling', value: perms.value?.cancel ? `Within ${perms.value.cancelWindowMinutes} minutes, while the draw is open` : 'Not allowed' },
  { label: 'Winnings', value: perms.value?.autoSettleWinningsToWallet ? 'Paid into your wallet automatically' : 'Cash out each winning ticket' },
  { label: 'Withdrawals through the API', value: perms.value?.requestPayouts ? 'Allowed' : 'Not allowed' },
  { label: 'Most per ticket', value: naira(perms.value?.maxStakePerTicket) },
  { label: 'Most per day', value: naira(perms.value?.dailyStakeLimit) },
])

const eventOn = (type: string) => {
  const ev = API_EVENTS.find((e) => e.type === type)
  return Boolean(ev?.always) || (perms.value?.webhookEvents ?? []).includes(type)
}

// ------------------------------------------------------------------ endpoints

interface Param {
  name: string
  in: 'body' | 'query' | 'path'
  required?: boolean
  about: string
}

interface Endpoint {
  id: string
  method: 'GET' | 'POST'
  path: string
  title: string
  about: string
  query?: string
  body?: Record<string, unknown>
  params?: Param[]
  notes?: string[]
  status: string
  response: unknown
  errors?: string[]
}

const customerRef = { id: 7781, externalReference: 'CUST-10045', name: 'Ada Obi' }
const customer = {
  id: 7781,
  firstName: 'Ada',
  lastName: 'Obi',
  email: 'ada.obi@example.com',
  phone: '2348031234567',
  externalReference: 'CUST-10045',
  status: 'active',
  createdAt: '2026-12-21T13:58:02+01:00',
  updatedAt: '2026-12-21T13:58:02+01:00',
}
const totals = { tickets: 14, staked: 21000, won: 24000, commission: 3150, net: -3000, lastPlayedAt: '2026-12-21T14:02:11+01:00' }
const ticket = {
  ticketId: 918273,
  reference: 'order-10045',
  dailyGameId: 5120,
  game: 'Lucky Tuesday',
  drawDate: '2026-12-21',
  type: 'single',
  status: 'pending',
  stake: 1000,
  possibleWin: 240000,
  wonAmount: 0,
  paid: false,
  placedAt: '2026-12-21T14:02:11+01:00',
  settledAt: null,
  customer: customerRef,
  commission: 150,
  commissionReversed: 0,
  bets: [{ betTypeId: 2, betType: 'PERM 2', numbers: [12, 34, 71], againstNumbers: null, drawSet: 'winning', lines: 3, stakePerLine: 333.33, stake: 1000, possibleWin: 240000, wonAmount: 0, status: 'pending' }],
  result: null,
  balanceAfter: 144150,
  refund: null,
}
const page = <T,>(data: T[]) => ({ data, page: 1, pageSize: 25, total: data.length, hasMore: false })
const payout = { payoutId: 33012, reference: 'wd-2026-12-21-1', amount: 250000, status: 'Payout requested', statusCode: 'PR', paid: false, requestedAt: '2026-12-21T10:15:00+01:00', bankName: 'Wema Bank', accountNumber: '0123456789' }
const eventView = { id: 'evt_5f2c9a1b7d3e4f60a1b2c3d4', type: 'ticket.won', createdAt: '2026-12-21T21:40:00+01:00', status: 'delivered', attempts: 1, lastAttemptAt: '2026-12-21T21:40:01+01:00', lastStatusCode: 200, lastError: null, deliveredAt: '2026-12-21T21:40:01+01:00', nextAttemptAt: null, customerId: 7781, ticketId: 918273, resendCount: 0, lastResentAt: null, lastResentBy: null }

const groups = computed<Array<{ id: string; title: string; about: string; endpoints: Endpoint[] }>>(() => [
  {
    id: 'auth',
    title: 'Signing in and your account',
    about: 'Every call except /login needs the header Authorization: Bearer <accessToken>. When a call answers 401 invalid_token, log in again.',
    endpoints: [
      {
        id: 'login',
        method: 'POST',
        path: '/login',
        title: 'Get an access token',
        about: `Swap your API key and secret for a token that works for ${props.view.tokenMinutes} minutes.`,
        body: { apiKey: activeKey.value, apiSecret: 'mxs_your_secret' },
        params: [
          { name: 'apiKey', in: 'body', required: true, about: 'Your key id (mxk_…), from the Keys & Webhook tab.' },
          { name: 'apiSecret', in: 'body', required: true, about: 'The secret shown once when the key was made. Lost it? Make a new key and revoke the old one.' },
        ],
        notes: ['Logins are limited per minute; keep the token and reuse it until it runs out instead of logging in before every call.'],
        status: '200 OK',
        response: { accessToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9…', tokenType: 'Bearer', expiresIn: props.view.tokenMinutes * 60, expiresAt: '2026-12-21T15:02:11+01:00', account: { shopId: props.view.shopId, shopCode: props.view.shopCode, shopName: props.view.shopName, principalAgentCustomerId: props.view.principalAgentCustomerId, principalAgentUsername: props.view.principalAgentUsername } },
        errors: ['invalid_credentials (401)', 'ip_not_allowed (403)', 'api_access_inactive (403)', 'rate_limited (429)'],
      },
      {
        id: 'account',
        method: 'GET',
        path: '/account',
        title: 'Your agency, terms and money',
        about: 'Commission rates, what MaxiLotto allows you, and your wallet in one call. Good for a dashboard on your side.',
        status: '200 OK',
        response: { shopId: props.view.shopId, shopCode: props.view.shopCode, shopName: props.view.shopName, principalAgentUsername: props.view.principalAgentUsername, commissions: props.view.commissions, permissions: perms.value ?? {}, creditLimit: 25000, balance: 145000, creditUsed: 0, availableToPlay: 170000, withdrawable: 145000, stakedToday: 21000, commissionToday: 3150, virtualAccount: props.view.virtualAccount ?? { bank: 'Wema Bank', accountNumber: '9000112233' } },
      },
      {
        id: 'balance',
        method: 'GET',
        path: '/balance',
        title: 'Wallet balance',
        about: 'availableToPlay is what tickets can still use (balance plus credit limit); withdrawable is what POST /payouts can take (never below zero).',
        status: '200 OK',
        response: { currency: 'NGN', balance: 145000, withdrawable: 145000, creditLimit: 25000, creditUsed: 0, availableToPlay: 170000, asOf: '2026-12-21T14:05:00+01:00' },
      },
    ],
  },
  {
    id: 'customers',
    title: 'Your customers',
    about: 'Record each of your players once, then send their id with every ticket. MaxiLotto never contacts them and webhooks name them only by id and your reference.',
    endpoints: [
      {
        id: 'customer-create',
        method: 'POST',
        path: '/customers',
        title: 'Record a customer',
        about: 'Email is unique within your agency. Asking again for an email you already recorded answers 409 customer_exists with the existing id in error.customerId, so you can safely retry.',
        body: { firstName: 'Ada', lastName: 'Obi', email: 'ada.obi@example.com', phone: '08031234567', externalReference: 'CUST-10045' },
        params: [
          { name: 'firstName, lastName', in: 'body', required: true, about: 'Up to 100 characters each.' },
          { name: 'email', in: 'body', required: true, about: 'Unique within your agency; compared without regard to case.' },
          { name: 'phone', in: 'body', about: 'Nigerian number in any usual form; stored as 234…' },
          { name: 'externalReference', in: 'body', about: 'Your own id for this customer (up to 100 characters), unique within your agency. Shown in webhooks.' },
        ],
        status: '201 Created',
        response: customer,
        errors: ['invalid_customer', 'customer_exists (409)', 'reference_in_use (409)', 'permission_denied (403)'],
      },
      {
        id: 'customer-list',
        method: 'GET',
        path: '/customers',
        title: 'List customers',
        about: 'Newest first. search matches name, email or externalReference.',
        query: 'search=ada&status=active&page=1&pageSize=25',
        params: [
          { name: 'search', in: 'query', about: 'Part of a name, email or externalReference.' },
          { name: 'status', in: 'query', about: 'active or blocked.' },
          { name: 'page, pageSize', in: 'query', about: 'page starts at 1; pageSize up to 100 (default 25).' },
        ],
        status: '200 OK',
        response: page([customer]),
      },
      {
        id: 'customer-email',
        method: 'GET',
        path: '/customers/by-email',
        title: 'Find a customer by email',
        about: 'Handy when your own records lost the MaxiLotto id.',
        query: 'email=ada.obi%40example.com',
        status: '200 OK',
        response: customer,
        errors: ['customer_not_found (404)'],
      },
      {
        id: 'customer-get',
        method: 'GET',
        path: '/customers/{id}',
        title: 'One customer with totals',
        about: 'Totals cover all time, or from–to when you send them (dates, Nigeria time).',
        query: 'from=2026-12-01&to=2026-12-21',
        status: '200 OK',
        response: { ...customer, totals },
        errors: ['customer_not_found (404)'],
      },
      {
        id: 'customer-update',
        method: 'POST',
        path: '/customers/{id}',
        title: 'Change a customer',
        about: 'Send only the fields that change. Email and externalReference must stay unique within your agency.',
        body: { phone: '08099990000' },
        status: '200 OK',
        response: { ...customer, phone: '2348099990000', updatedAt: '2026-12-21T15:10:00+01:00' },
        errors: ['customer_exists (409)', 'reference_in_use (409)', 'customer_not_found (404)'],
      },
    ],
  },
  {
    id: 'games',
    title: 'Draws and bet types',
    about: 'Read these before building a ticket. Both lists change rarely within a day; caching them for a few minutes is fine.',
    endpoints: [
      {
        id: 'daily-games',
        method: 'GET',
        path: '/daily-games',
        title: 'Draws open for tickets',
        about: 'Use id as dailyGameId. A draw takes tickets until closesAt; machineNumbersAllowed says whether drawSet machine or double may be used.',
        status: '200 OK',
        response: [{ id: 5120, gameId: 12, name: 'Lucky Tuesday', drawDate: '2026-12-21', closesAt: '2026-12-21T19:45:00+01:00', machineNumbersAllowed: true }],
      },
      {
        id: 'bet-types',
        method: 'GET',
        path: '/bet-types',
        title: 'Bet types',
        about: 'ticketType tells you whether a bet type is for single tickets or accumulator selections. minNumbers–maxNumbers is how many numbers it takes; needsAgainstNumbers means it also needs againstNumbers.',
        status: '200 OK',
        response: [{ id: 2, name: 'PERM 2', code: 'P2', description: 'Two of your numbers among the five drawn', ticketType: 'single', group: null, groupMaxPicks: null, minNumbers: 2, maxNumbers: 10, needsAgainstNumbers: false, winFactor: 240, minStake: 10, maxStake: 100000 }],
      },
    ],
  },
  {
    id: 'tickets',
    title: 'Tickets',
    about: 'Every ticket is paid from your agency wallet (with your credit limit) and earns your commission straight away.',
    endpoints: [
      {
        id: 'ticket-place',
        method: 'POST',
        path: '/tickets',
        title: 'Place a ticket',
        about: 'Sending the same reference and the same ticket again returns the first ticket (200) instead of booking twice, so retry freely after a timeout.',
        body: { reference: 'order-10045', customerId: 7781, dailyGameId: 5120, type: 'single', bets: [{ betTypeId: 2, numbers: [12, 34, 71], stakePerLine: 100, drawSet: 'winning' }] },
        params: [
          { name: 'reference', in: 'body', required: true, about: 'Your order id, up to 64 characters, unique per ticket.' },
          { name: 'customerId', in: 'body', required: true, about: 'The MaxiLotto id from POST /customers.' },
          { name: 'dailyGameId', in: 'body', required: true, about: 'An id from GET /daily-games.' },
          { name: 'type', in: 'body', about: 'single (default) or accumulator.' },
          { name: 'bets[].betTypeId', in: 'body', required: true, about: 'From GET /bet-types.' },
          { name: 'bets[].numbers', in: 'body', about: 'Single tickets: 1–90, each number once.' },
          { name: 'bets[].againstNumbers', in: 'body', about: 'Only for bet types with needsAgainstNumbers; no number in both lists.' },
          { name: 'bets[].stakePerLine', in: 'body', about: 'Single tickets: naira per line. The stake is lines × stakePerLine.' },
          { name: 'bets[].drawSet', in: 'body', about: 'winning (default), machine or double (half on each).' },
          { name: 'stake', in: 'body', about: 'Accumulators only: one stake for the whole ticket; bets are the selections (at least 2, no numbers).' },
        ],
        status: '201 Created',
        response: ticket,
        errors: ['customer_required', 'invalid_customer', 'customer_blocked (403)', 'game_closed', 'invalid_game', 'invalid_ticket', 'invalid_stake', 'invalid_numbers', 'invalid_bet_type', 'invalid_draw_set', 'stake_limit_exceeded', 'daily_limit_exceeded', 'insufficient_balance (402)', 'reference_reused (409)', 'request_in_progress (409)', 'permission_denied (403)', 'ticket_failed (500)'],
      },
      {
        id: 'ticket-list',
        method: 'GET',
        path: '/tickets',
        title: 'List tickets',
        about: 'Only tickets placed through the API. Newest first.',
        query: 'from=2026-12-21&to=2026-12-21&status=won&customerId=7781&page=1',
        params: [
          { name: 'from, to', in: 'query', about: 'Dates in Nigeria time.' },
          { name: 'status', in: 'query', about: 'pending, won, lost or cancelled.' },
          { name: 'customerId, dailyGameId', in: 'query', about: 'Narrow to one customer or one draw.' },
        ],
        status: '200 OK',
        response: page([{ ...ticket, bets: undefined, result: undefined, balanceAfter: undefined, refund: undefined }]),
      },
      {
        id: 'ticket-get',
        method: 'GET',
        path: '/tickets/{id}',
        title: 'One ticket',
        about: 'Bets, result and status. Use it when a webhook was missed.',
        status: '200 OK',
        response: { ...ticket, status: 'won', wonAmount: 24000, paid: true, settledAt: '2026-12-21T21:40:00+01:00', result: { winning: [12, 34, 71, 5, 88], machine: [3, 19, 44, 60, 81] } },
        errors: ['ticket_not_found (404)'],
      },
      {
        id: 'ticket-cancel',
        method: 'POST',
        path: '/tickets/{id}/cancel',
        title: 'Cancel a ticket',
        about: perms.value?.cancel
          ? `Allowed within ${perms.value.cancelWindowMinutes} minutes of placing it, and never after the draw closes. The stake comes back; the commission on it is taken back.`
          : 'MaxiLotto has not allowed your agency to cancel tickets through the API.',
        body: { reason: 'Customer changed their mind' },
        status: '200 OK',
        response: { ...ticket, status: 'cancelled', commissionReversed: 150, refund: 1000, balanceAfter: 145000 },
        errors: ['cancel_window_passed (409)', 'ticket_settled (409)', 'not_cancellable (409)', 'game_closed (409)', 'permission_denied (403)'],
      },
      {
        id: 'ticket-cashout',
        method: 'POST',
        path: '/tickets/{id}/cashout',
        title: 'Cash out a winning ticket',
        about: perms.value?.autoSettleWinningsToWallet
          ? 'Not needed for you: winnings are paid into your wallet automatically and ticket.won arrives with paid: true.'
          : 'Moves the winnings of a won ticket into your wallet. Needed for you, because automatic settlement is off.',
        status: '200 OK',
        response: { ...ticket, status: 'won', wonAmount: 24000, paid: true },
        errors: ['ticket_not_won (409)', 'not_cancellable (409)', 'ticket_not_found (404)'],
      },
    ],
  },
  {
    id: 'money',
    title: 'Money',
    about: 'Lists take from and to (dates) and page / pageSize like the others.',
    endpoints: [
      {
        id: 'transactions',
        method: 'GET',
        path: '/transactions',
        title: 'Wallet statement',
        about: 'Every movement on your agency wallet, with the balance after it.',
        query: 'from=2026-12-01&to=2026-12-21',
        status: '200 OK',
        response: page([{ id: 880112, date: '2026-12-21T14:02:11+01:00', type: 'Bet placed', code: 'BP', direction: 'debit', amount: 1000, balanceAfter: 144000, ticketId: 918273, description: 'Ticket 918273' }]),
      },
      {
        id: 'commissions',
        method: 'GET',
        path: '/commissions',
        title: 'Commission earned',
        about: 'Each commission and each reversal (cancelled tickets), with totals for the period.',
        query: 'from=2026-12-01&to=2026-12-21&customerId=7781',
        status: '200 OK',
        response: { ...page([{ id: 880113, date: '2026-12-21T14:02:11+01:00', ticketId: 918273, customer: customerRef, stake: 1000, ratePercent: props.view.commissions.lotto590Percent, amount: 150, isReversal: false }]), from: '2026-12-01', to: '2026-12-21', totalEarned: 3150, totalReversed: 150, netCommission: 3000 },
      },
      {
        id: 'deposits',
        method: 'GET',
        path: '/deposits',
        title: 'Money paid in',
        about: 'Transfers to your virtual account and lodgements, including reversals (isReversal: true).',
        status: '200 OK',
        response: page([{ id: 50211, date: '2026-12-21T09:02:00+01:00', amount: 100000, source: 'SarePay', reference: 'TRF-88213', isReversal: false, balanceAfter: 145000 }]),
      },
      {
        id: 'payout-request',
        method: 'POST',
        path: '/payouts',
        title: 'Withdraw to your bank',
        about: perms.value?.requestPayouts
          ? 'Pays out to your agency\'s settlement bank account. The amount cannot be more than withdrawable. The same reference returns the first request.'
          : 'MaxiLotto has not allowed your agency to request withdrawals through the API; use the Payouts page instead.',
        body: { reference: 'wd-2026-12-21-1', amount: 250000 },
        params: [
          { name: 'reference', in: 'body', required: true, about: 'Your id for this withdrawal, up to 64 characters.' },
          { name: 'amount', in: 'body', required: true, about: 'Naira, at most 2 decimals.' },
        ],
        status: '201 Created',
        response: payout,
        errors: ['insufficient_balance (402)', 'payout_refused', 'permission_denied (403)', 'reference_reused (409)', 'invalid_reference', 'payout_failed (500)'],
      },
      {
        id: 'payout-list',
        method: 'GET',
        path: '/payouts',
        title: 'Your withdrawals',
        about: 'paid turns true when the money reaches your bank; payout.completed is sent at the same time.',
        status: '200 OK',
        response: page([payout]),
      },
      {
        id: 'payout-get',
        method: 'GET',
        path: '/payouts/{id}',
        title: 'One withdrawal',
        about: 'The same fields as the list.',
        status: '200 OK',
        response: { ...payout, status: 'Reimbursed', statusCode: 'PAP', paid: true },
        errors: ['payout_not_found (404)'],
      },
    ],
  },
  {
    id: 'events-api',
    title: 'Webhook events',
    about: 'The same list as the Deliveries tab, for your own systems.',
    endpoints: [
      {
        id: 'events-list',
        method: 'GET',
        path: '/webhooks/events',
        title: 'List events',
        about: 'Events of the last 30 days and how their delivery went.',
        query: 'status=failed&type=ticket.won&page=1',
        params: [
          { name: 'status', in: 'query', about: 'pending, retrying, delivered or failed.' },
          { name: 'type, customerId, from, to', in: 'query', about: 'Narrow the list.' },
        ],
        status: '200 OK',
        response: page([eventView]),
      },
      {
        id: 'events-get',
        method: 'GET',
        path: '/webhooks/events/{id}',
        title: 'One event, with its body',
        about: 'The genuine body as MaxiLotto sent it, and every delivery attempt. Use it to check a webhook you are unsure of.',
        status: '200 OK',
        response: { ...eventView, body: '{"id":"evt_5f2c9a1b7d3e4f60a1b2c3d4","type":"ticket.won",…}', attemptHistory: [{ at: '2026-12-21T21:40:01+01:00', httpStatus: 200, durationMs: 182, error: null, responseSnippet: 'ok' }] },
        errors: ['event_not_found (404)'],
      },
      {
        id: 'events-resend',
        method: 'POST',
        path: '/webhooks/events/{id}/resend',
        title: 'Send an event again',
        about: 'Sends it again with the same id. Once a minute per event at most.',
        status: '200 OK',
        response: { ...eventView, status: 'pending', resendCount: 1, lastResentAt: '2026-12-21T22:00:00+01:00', lastResentBy: 'API' },
        errors: ['resend_too_soon (429)', 'event_expired (410)'],
      },
      {
        id: 'events-resend-failed',
        method: 'POST',
        path: '/webhooks/events/resend-failed',
        title: 'Send every failed event again',
        about: 'After fixing your server. Without from/to it takes the last 30 days (up to 500 events).',
        body: { from: '2026-12-20T00:00:00+01:00', to: null },
        status: '200 OK',
        response: { queued: 12, totalFailed: 12 },
      },
      {
        id: 'events-verify',
        method: 'POST',
        path: '/webhooks/verify',
        title: 'Check a signature for you',
        about: 'Send the three things you received; MaxiLotto says whether they are genuine.',
        body: { timestamp: '1766325731', signature: 'v1=3f1c…', body: '{"id":"evt_5f2c…","type":"ticket.won",…}' },
        status: '200 OK',
        response: { valid: true, timestampValid: true, reason: 'ok' },
      },
    ],
  },
])

const quickStart = computed(() => {
  const all = groups.value.flatMap((g) => g.endpoints)
  const find = (id: string) => all.find((e) => e.id === id)
  return [
    { title: 'Make an API key', text: 'On the Keys & Webhook tab. Copy the secret straight away: it is shown once. Add your server\'s IP to the whitelist if you want only it to be able to call.', endpoint: undefined },
    { title: 'Log in', text: 'Keep the accessToken; send it as Authorization: Bearer <token> on every other call.', endpoint: find('login') },
    { title: 'Find an open draw and a bet type', text: 'GET /daily-games for dailyGameId, GET /bet-types for betTypeId.', endpoint: find('daily-games') },
    { title: 'Record your customer', text: 'Once per player. Keep the id it returns.', endpoint: find('customer-create') },
    { title: 'Place the ticket', text: 'With your own reference, so a retry never books it twice. The stake comes out of your agency wallet and your commission goes in.', endpoint: find('ticket-place') },
  ]
})

// ------------------------------------------------------------------ examples

type Lang = 'curl' | 'js' | 'python'
const langs: Array<{ id: Lang; label: string }> = [
  { id: 'curl', label: 'cURL' },
  { id: 'js', label: 'JavaScript' },
  { id: 'python', label: 'Python' },
]
const lang = ref<Lang>('curl')

const pathWithIds = (path: string) => path.replace('/customers/{id}', '/customers/7781').replace('/tickets/{id}', '/tickets/918273').replace('/payouts/{id}', '/payouts/33012').replace('/events/{id}', '/events/evt_5f2c9a1b7d3e4f60a1b2c3d4')

const example = (e: Endpoint) => {
  const url = `${base.value}${pathWithIds(e.path)}${e.query ? `?${e.query}` : ''}`
  const auth = e.path !== '/login'
  const body = e.body ? JSON.stringify(e.body, null, 2) : ''
  if (lang.value === 'js') {
    const opts = [`  method: '${e.method}',`]
    const headers = [auth ? "Authorization: `Bearer ${token}`" : '', e.body ? "'Content-Type': 'application/json'" : ''].filter(Boolean)
    if (headers.length) opts.push(`  headers: { ${headers.join(', ')} },`)
    if (e.body) opts.push(`  body: JSON.stringify(${body.replace(/\n/g, '\n  ')}),`)
    return `const res = await fetch('${url}', {\n${opts.join('\n')}\n})\nconst data = await res.json()\nif (!res.ok) throw new Error(data.error.code)`
  }
  if (lang.value === 'python') {
    const args = [`"${url}"`]
    if (auth) args.push('headers={"Authorization": f"Bearer {token}"}')
    if (e.body) args.push(`json=${body.replace(/\btrue\b/g, 'True').replace(/\bfalse\b/g, 'False').replace(/\bnull\b/g, 'None').replace(/\n/g, '\n    ')}`)
    args.push('timeout=30')
    return `import requests\n\nr = requests.${e.method.toLowerCase()}(\n    ${args.join(',\n    ')},\n)\ndata = r.json()\nif not r.ok:\n    raise Exception(data["error"]["code"])`
  }
  const lines = [`curl -X ${e.method} "${url}"`]
  if (auth) lines.push('  -H "Authorization: Bearer $TOKEN"')
  if (e.body) {
    lines.push('  -H "Content-Type: application/json"')
    lines.push(`  -d '${JSON.stringify(e.body)}'`)
  }
  return lines.join(' \\\n')
}

const json = (v: unknown) => JSON.stringify(v, null, 2)

// ------------------------------------------------------------------ rules, errors, go-live

const rules = computed(() => [
  {
    title: 'Money',
    lines: [
      'Every ticket is paid from your agency wallet. When it runs out, your credit limit lets you keep playing down to minus the limit; past that, tickets fail with insufficient_balance.',
      `Commission (${props.view.commissions.lotto590Percent}% on 5/90, ${props.view.commissions.accumulatorPercent}% on accumulators) is paid into your wallet when the ticket is placed and taken back if it is cancelled.`,
      'Amounts are naira with up to 2 decimals.',
    ],
  },
  {
    title: 'Customers',
    lines: [
      'Every ticket names one of your customers (customerId). Record them with POST /customers first.',
      'MaxiLotto never contacts your customers. If MaxiLotto blocks one, their new tickets are refused with customer_blocked and you get customer.blocked.',
    ],
  },
  {
    title: 'Retries are safe',
    lines: [
      'Tickets and withdrawals carry your own reference. The same reference with the same content returns the first result instead of booking again.',
      'The same reference with different content is refused (reference_reused). While the first request is still running you get request_in_progress: ask again a moment later.',
    ],
  },
  {
    title: 'Winnings',
    lines: perms.value?.autoSettleWinningsToWallet
      ? ['Winnings are paid into your agency wallet automatically after the draw, then ticket.won is sent with paid: true. You pay your customer on your side.']
      : ['After the draw ticket.won arrives with paid: false. Call POST /tickets/{id}/cashout to move the winnings into your wallet, then pay your customer.'],
  },
  {
    title: 'Limits',
    lines: [
      `${props.view.requestsPerMinute} requests a minute per agency; more answer 429 rate_limited. Logins have a lower limit.`,
      `Tokens last ${props.view.tokenMinutes} minutes. Lists return up to 100 rows a page (pageSize, default 25).`,
      props.view.allowedIps.length ? `Calls are accepted only from: ${props.view.allowedIps.join(', ')}.` : 'Calls are accepted from any IP address until you set a whitelist.',
    ],
  },
  {
    title: 'Times',
    lines: ['Times are Nigeria time with the offset written in (2026-12-21T14:02:11+01:00). from and to filters are dates in Nigeria time.'],
  },
])

const errors = [
  { http: 400, code: 'invalid_request', about: 'The body is not JSON (send Content-Type: application/json).' },
  { http: 400, code: 'invalid_customer / invalid_ticket / invalid_stake / invalid_reference', about: 'A field is missing or wrong; message says which.' },
  { http: 401, code: 'invalid_credentials / invalid_token', about: 'Wrong key or secret, or the token ran out: log in again.' },
  { http: 402, code: 'insufficient_balance', about: 'Wallet plus credit limit cannot cover it. Fund your wallet.' },
  { http: 403, code: 'ip_not_allowed', about: 'The call came from an IP outside your whitelist.' },
  { http: 403, code: 'api_access_inactive', about: 'MaxiLotto switched your API access off.' },
  { http: 403, code: 'permission_denied', about: 'MaxiLotto has not allowed this action (play, cancel or withdraw) for your agency.' },
  { http: 403, code: 'customer_blocked', about: 'MaxiLotto blocked this customer.' },
  { http: 403, code: 'account_not_verified', about: 'Your agency account still needs verifying by MaxiLotto.' },
  { http: 400, code: 'customer_required', about: 'Send customerId; record the customer with POST /customers first.' },
  { http: 400, code: 'game_closed / invalid_game', about: 'The draw no longer takes tickets, or is not offered through the API.' },
  { http: 400, code: 'invalid_numbers / invalid_bet_type / invalid_draw_set', about: 'The bet does not fit its bet type; message says how.' },
  { http: 400, code: 'stake_limit_exceeded / daily_limit_exceeded', about: 'Over the per-ticket or per-day limit MaxiLotto set for you.' },
  { http: 404, code: 'customer_not_found / ticket_not_found / payout_not_found', about: 'No such item in your agency.' },
  { http: 409, code: 'customer_exists', about: 'That email is already recorded; error.customerId is its id.' },
  { http: 409, code: 'reference_reused', about: 'That reference was used for something different. Use a new reference.' },
  { http: 409, code: 'request_in_progress', about: 'The first request with this reference is still running. Ask again shortly.' },
  { http: 409, code: 'cancel_window_passed / ticket_settled / not_cancellable', about: 'The ticket can no longer be cancelled (or cashed out).' },
  { http: 409, code: 'ticket_not_won', about: 'Only a winning ticket can be cashed out.' },
  { http: 400, code: 'payout_refused', about: 'The withdrawal cannot be made (for example, no settlement bank account); message says why.' },
  { http: 429, code: 'rate_limited', about: 'Too many requests; wait a moment.' },
  { http: 500, code: 'ticket_failed / payout_failed', about: 'Nothing was charged. Retry with the same reference.' },
]

const goLive = computed(() => [
  { text: 'An API key made and its secret stored on your server only', done: props.view.keys.some((k) => k.active) },
  { text: 'Your server\'s IP addresses in the whitelist', done: props.view.allowedIps.length > 0 },
  { text: 'Webhook address set and the signing secret stored', done: Boolean(props.view.webhookUrl && props.view.webhookSecretHint) },
  { text: 'Test event sent and shown as delivered on the Deliveries tab', done: false },
  { text: 'Your server ignores an X-MaxiLotto-Delivery id it has already handled', done: false },
  { text: 'A customer recorded and a ticket placed, cancelled and checked with GET /tickets/{id}', done: props.view.apiCustomers > 0 },
  { text: 'Low-balance alert set so you hear before tickets start failing', done: props.view.lowBalanceAlert != null },
])

const contents = computed(() => [
  { id: 'api-doc-details', label: 'Your details' },
  { id: 'api-doc-start', label: 'Quick start' },
  { id: 'api-doc-rules', label: 'How it works' },
  ...groups.value.map((g) => ({ id: `api-doc-${g.id}`, label: g.title })),
  { id: 'api-doc-webhooks', label: 'Webhooks' },
  { id: 'api-doc-signature', label: 'Checking the signature', sub: true },
  { id: 'api-doc-events', label: 'Events' },
  { id: 'api-doc-errors', label: 'Errors' },
  { id: 'api-doc-golive', label: 'Before you go live' },
])

const jump = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })

const copy = async (text: string) => {
  try {
    await navigator.clipboard.writeText(text)
    emit('notify', 'ok', 'Copied.')
  } catch {
    emit('notify', 'error', 'Could not copy automatically; select the text and copy it.')
  }
}

// ------------------------------------------------------------------ signature check

type VerifyLang = 'node' | 'python' | 'php' | 'csharp'
const verifyLangs: Array<{ id: VerifyLang; label: string }> = [
  { id: 'node', label: 'Node.js' },
  { id: 'python', label: 'Python' },
  { id: 'php', label: 'PHP' },
  { id: 'csharp', label: 'C#' },
]
const verifyLang = ref<VerifyLang>('node')

const verifySnippets: Record<VerifyLang, string> = {
  node: `const crypto = require('crypto')

// Read the raw body: app.post('/maxilotto/webhook', express.raw({ type: 'application/json' }), handler)
function isFromMaxiLotto(req, secret) {
  const ts = req.header('X-MaxiLotto-Timestamp') || ''
  const sig = req.header('X-MaxiLotto-Signature') || ''
  if (!/^\\d+$/.test(ts) || Math.abs(Date.now() / 1000 - Number(ts)) > 300) return false

  const raw = Buffer.isBuffer(req.body) ? req.body.toString('utf8') : String(req.body)
  const expected = 'v1=' + crypto.createHmac('sha256', secret).update(ts + '.' + raw).digest('hex')
  return expected.length === sig.length && crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(sig))
}`,
  python: `import hmac, hashlib, time

def is_from_maxilotto(headers, raw_body: bytes, secret: str) -> bool:
    ts = headers.get("X-MaxiLotto-Timestamp", "")
    sig = headers.get("X-MaxiLotto-Signature", "")
    if not ts.isdigit() or abs(time.time() - int(ts)) > 300:
        return False
    expected = "v1=" + hmac.new(secret.encode(), ts.encode() + b"." + raw_body, hashlib.sha256).hexdigest()
    return hmac.compare_digest(expected, sig)`,
  php: `<?php
function isFromMaxiLotto(string $secret): bool {
    $ts = $_SERVER['HTTP_X_MAXILOTTO_TIMESTAMP'] ?? '';
    $sig = $_SERVER['HTTP_X_MAXILOTTO_SIGNATURE'] ?? '';
    if (!ctype_digit($ts) || abs(time() - (int)$ts) > 300) return false;

    $raw = file_get_contents('php://input');
    $expected = 'v1=' . hash_hmac('sha256', $ts . '.' . $raw, $secret);
    return hash_equals($expected, $sig);
}`,
  csharp: `using System.Security.Cryptography;
using System.Text;

static bool IsFromMaxiLotto(string ts, string sig, string rawBody, string secret)
{
    if (!long.TryParse(ts, out var unix) || Math.Abs(DateTimeOffset.UtcNow.ToUnixTimeSeconds() - unix) > 300)
        return false;
    var mac = HMACSHA256.HashData(Encoding.UTF8.GetBytes(secret), Encoding.UTF8.GetBytes(ts + "." + rawBody));
    var expected = "v1=" + Convert.ToHexString(mac).ToLowerInvariant();
    return CryptographicOperations.FixedTimeEquals(Encoding.ASCII.GetBytes(expected), Encoding.ASCII.GetBytes(sig));
}`,
}

const check = reactive({ secret: '', timestamp: '', signature: '', body: '', valid: false, result: '' })

const hmacHex = async (secret: string, message: string) => {
  const enc = new TextEncoder()
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(message))
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

const fillSample = async () => {
  const ts = String(Math.floor(Date.now() / 1000))
  const secret = check.secret || 'whsec_sample_secret'
  const ev = API_EVENTS.find((e) => e.type === 'ticket.won')!
  const body = JSON.stringify({ id: 'evt_5f2c9a1b7d3e4f60a1b2c3d4', type: ev.type, createdAt: new Date().toISOString(), data: ev.sample })
  Object.assign(check, { secret, timestamp: ts, body, signature: `v1=${await hmacHex(secret, `${ts}.${body}`)}` })
  await runCheck()
}

const runCheck = async () => {
  const ts = check.timestamp.trim()
  if (!check.secret || !/^\d+$/.test(ts)) {
    Object.assign(check, { valid: false, result: 'Enter the signing secret and the timestamp header.' })
    return
  }
  const expected = `v1=${await hmacHex(check.secret, `${ts}.${check.body}`)}`
  const age = Math.abs(Math.floor(Date.now() / 1000) - Number(ts))
  if (expected !== check.signature.trim()) Object.assign(check, { valid: false, result: 'Does not match: wrong secret, or the body was changed (even a space counts).' })
  else if (age > 300) Object.assign(check, { valid: false, result: `Signature matches, but the timestamp is ${age} s old: refuse it (over 300 s).` })
  else Object.assign(check, { valid: true, result: `Genuine: signature matches and the timestamp is ${age} s old.` })
}
</script>

<style scoped>
.doc-card {
  @apply scroll-mt-4 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm dark:border-navy-700 dark:bg-navy-800;
}
.doc-h2 {
  @apply text-base font-bold text-navy-700 dark:text-white;
}
.doc-h3 {
  @apply mt-5 scroll-mt-4 text-sm font-bold text-navy-700 dark:text-white;
}
.doc-p {
  @apply mt-1 text-sm text-navy-500 dark:text-navy-300;
}
.doc-label {
  @apply mb-1 text-[11px] font-bold uppercase tracking-wide text-navy-400;
}
.doc-input {
  @apply rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 font-mono text-[11px] text-navy-700 dark:border-navy-600 dark:bg-navy-900 dark:text-white;
}
</style>
