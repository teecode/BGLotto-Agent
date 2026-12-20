<template>
  <div class="space-y-5">
    <!-- Top bar -->
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <div class="flex flex-wrap items-center gap-2">
          <h1 class="text-xl font-bold text-navy-700 dark:text-white">API Integrations</h1>
          <span v-if="view" class="rounded-full px-2.5 py-0.5 text-xs font-semibold" :class="statusClass(view.status)">
            {{ statusLabel(view.status) }}
          </span>
          <span v-if="view?.apiTerminalSerial" class="rounded-md bg-navy-50 px-2 py-0.5 font-mono text-xs text-navy-600 dark:bg-navy-700 dark:text-navy-200">
            {{ view.apiTerminalSerial }}
          </span>
        </div>
        <p class="mt-0.5 text-sm text-navy-400">
          Manage your betshop's Express Forecast Partner API keys, IP whitelist, webhooks, retries, documentation, and live test attempts.
        </p>
      </div>

      <button
        type="button"
        class="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-sm font-semibold text-navy-600 transition hover:bg-gray-50 dark:border-navy-600 dark:bg-navy-800 dark:text-navy-200 dark:hover:bg-navy-700"
        :disabled="loading"
        @click="loadOverview"
      >
        <AppIcon name="refresh" class="size-4" :class="{ 'animate-spin': loading }" />
        Refresh
      </button>
    </div>

    <!-- Banner alert for non-active API access -->
    <div
      v-if="view && view.status !== 'active'"
      class="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200"
    >
      <AppIcon name="warning" class="mt-0.5 size-5 shrink-0 text-amber-600 dark:text-amber-400" />
      <div>
        <p class="font-semibold">
          {{ view.status === 'none' ? 'Partner API access is not enabled yet' : 'Partner API access is currently disabled' }}
        </p>
        <p class="mt-0.5 opacity-90">
          {{
            view.deactivatedReason
              ? `Reason: ${view.deactivatedReason}`
              : 'Contact MaxiLotto Operations to activate API access for your betshop.'
          }}
        </p>
      </div>
    </div>

    <!-- Toast / Feedback -->
    <div
      v-if="feedback"
      class="flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm"
      :class="
        feedback.type === 'error'
          ? 'border-red-200 bg-red-50 text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300'
          : 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300'
      "
    >
      <span>{{ feedback.text }}</span>
      <button type="button" class="text-xs font-semibold opacity-75 hover:opacity-100" @click="feedback = null">Dismiss</button>
    </div>

    <!-- Tabs -->
    <div class="flex gap-1 overflow-x-auto rounded-2xl border border-gray-100 bg-white p-1.5 shadow-sm dark:border-navy-700 dark:bg-navy-800">
      <button
        v-for="t in tabs"
        :key="t.id"
        type="button"
        class="inline-flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition"
        :class="
          activeTab === t.id
            ? 'bg-brand-500 text-white shadow-sm'
            : 'text-navy-500 hover:bg-navy-50 hover:text-navy-700 dark:text-navy-300 dark:hover:bg-navy-700 dark:hover:text-white'
        "
        @click="switchTab(t.id)"
      >
        <AppIcon :name="t.icon" class="size-4" />
        {{ t.label }}
      </button>
    </div>

    <!-- Loading skeleton -->
    <div v-if="loading && !view" class="rounded-2xl border border-gray-100 bg-white p-8 text-center text-sm text-navy-400 dark:border-navy-700 dark:bg-navy-800">
      Loading API integration workspace…
    </div>

    <!-- ======================== TAB 1: OVERVIEW ======================== -->
    <div v-else-if="view && activeTab === 'overview'" class="space-y-5">
      <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div class="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm dark:border-navy-700 dark:bg-navy-800">
          <p class="eyebrow">Shop Wallet Balance</p>
          <p class="mt-2 text-2xl font-bold text-navy-700 dark:text-white">{{ money(view.money?.balance ?? 0) }}</p>
          <p class="mt-1 text-xs text-navy-400">Available to play: {{ money(view.money?.availableToPlay ?? 0) }}</p>
        </div>

        <div class="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm dark:border-navy-700 dark:bg-navy-800">
          <p class="eyebrow">Credit Limit</p>
          <p class="mt-2 text-2xl font-bold text-navy-700 dark:text-white">{{ money(view.money?.creditLimit ?? 0) }}</p>
          <p class="mt-1 text-xs" :class="view.money?.overCreditLimit ? 'text-red-500 font-semibold' : 'text-navy-400'">
            Used: {{ money(view.money?.creditUsed ?? 0) }}
          </p>
        </div>

        <div class="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm dark:border-navy-700 dark:bg-navy-800">
          <p class="eyebrow">Today's API Volume</p>
          <p class="mt-2 text-2xl font-bold text-navy-700 dark:text-white">{{ money(view.money?.stakedToday ?? 0) }}</p>
          <p class="mt-1 text-xs text-emerald-600 dark:text-emerald-400">Commission: {{ money(view.money?.commissionToday ?? 0) }}</p>
        </div>

        <div class="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm dark:border-navy-700 dark:bg-navy-800">
          <p class="eyebrow">API Players</p>
          <p class="mt-2 text-2xl font-bold text-navy-700 dark:text-white">{{ view.apiCustomers.toLocaleString() }}</p>
          <p class="mt-1 text-xs text-navy-400">
            Active keys: {{ view.keys.filter((k) => k.active).length }} / {{ view.maxKeys }}
          </p>
        </div>
      </div>

      <div class="grid gap-5 lg:grid-cols-2">
        <!-- Shop & Commission terms -->
        <div class="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm dark:border-navy-700 dark:bg-navy-800">
          <h2 class="text-base font-bold text-navy-700 dark:text-white">Betshop Profile & Commercial Terms</h2>
          <dl class="mt-4 divide-y divide-gray-100 text-sm dark:divide-navy-700">
            <div class="flex justify-between py-2.5">
              <dt class="text-navy-400">Betshop</dt>
              <dd class="font-semibold text-navy-700 dark:text-white">{{ view.shopName }} ({{ view.shopCode }})</dd>
            </div>
            <div class="flex justify-between py-2.5">
              <dt class="text-navy-400">Principal Agent</dt>
              <dd class="font-mono text-navy-700 dark:text-white">{{ view.principalAgentUsername }} (#{{ view.principalAgentCustomerId }})</dd>
            </div>
            <div class="flex justify-between py-2.5">
              <dt class="text-navy-400">Virtual API Terminal</dt>
              <dd class="font-mono text-navy-700 dark:text-white">{{ view.apiTerminalSerial || 'Created on activation' }}</dd>
            </div>
            <div class="flex justify-between py-2.5">
              <dt class="text-navy-400">5/90 Singles Commission</dt>
              <dd class="font-semibold text-emerald-600 dark:text-emerald-400">{{ view.commissions.lotto590Percent }}%</dd>
            </div>
            <div class="flex justify-between py-2.5">
              <dt class="text-navy-400">Accumulator Commission</dt>
              <dd class="font-semibold text-emerald-600 dark:text-emerald-400">{{ view.commissions.accumulatorPercent }}%</dd>
            </div>
            <div v-if="view.virtualAccount?.accountNumber" class="flex justify-between py-2.5">
              <dt class="text-navy-400">Funding Virtual Account</dt>
              <dd class="font-mono font-semibold text-navy-700 dark:text-white">{{ view.virtualAccount.bank }} · {{ view.virtualAccount.accountNumber }}</dd>
            </div>
          </dl>
        </div>

        <!-- Permissions & Security Summary -->
        <div class="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm dark:border-navy-700 dark:bg-navy-800">
          <h2 class="text-base font-bold text-navy-700 dark:text-white">Permissions & Security Controls</h2>
          <div class="mt-4 grid grid-cols-2 gap-2.5 text-sm">
            <div class="rounded-xl bg-gray-50 p-3 dark:bg-navy-700/60">
              <p class="text-xs text-navy-400">Auto-Settle Winnings (RD1)</p>
              <p class="mt-1 font-semibold" :class="view.permissions?.autoSettleWinningsToWallet ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600'">
                {{ view.permissions?.autoSettleWinningsToWallet ? 'ON (Auto-credit to wallet)' : 'OFF (Manual /cashout)' }}
              </p>
            </div>
            <div class="rounded-xl bg-gray-50 p-3 dark:bg-navy-700/60">
              <p class="text-xs text-navy-400">Ticket Cancellation</p>
              <p class="mt-1 font-semibold text-navy-700 dark:text-white">
                {{ view.permissions?.cancel ? `${view.permissions.cancelWindowMinutes} min window` : 'Disabled' }}
              </p>
            </div>
            <div class="rounded-xl bg-gray-50 p-3 dark:bg-navy-700/60">
              <p class="text-xs text-navy-400">IP Whitelist</p>
              <p class="mt-1 font-semibold text-navy-700 dark:text-white">
                {{ view.allowedIps.length ? `${view.allowedIps.length} rule(s) enforced` : 'Open (any IP)' }}
              </p>
            </div>
            <div class="rounded-xl bg-gray-50 p-3 dark:bg-navy-700/60">
              <p class="text-xs text-navy-400">Rate Limit & Token TTL</p>
              <p class="mt-1 font-semibold text-navy-700 dark:text-white">{{ view.requestsPerMinute }} req/min · {{ view.tokenMinutes }}m JWT</p>
            </div>
          </div>

          <div class="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              class="rounded-xl bg-brand-500 px-3.5 py-2 text-xs font-semibold text-white hover:bg-brand-600"
              @click="switchTab('settings')"
            >
              Manage Keys & IPs
            </button>
            <button
              type="button"
              class="rounded-xl border border-gray-200 px-3.5 py-2 text-xs font-semibold text-navy-600 hover:bg-gray-50 dark:border-navy-600 dark:text-navy-200 dark:hover:bg-navy-700"
              @click="switchTab('docs')"
            >
              Open Docs & Initiate Attempts
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- ======================== TAB 2: SETTINGS & IP WHITELIST ======================== -->
    <div v-else-if="view && activeTab === 'settings'" class="space-y-6">
      <!-- IP Whitelisting -->
      <div class="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm dark:border-navy-700 dark:bg-navy-800">
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 class="text-base font-bold text-navy-700 dark:text-white">IP Whitelisting</h2>
            <p class="mt-0.5 text-sm text-navy-400">
              Restrict API login and requests to your servers. Supports IPv4, IPv6, and CIDR ranges (e.g. <code class="font-mono">102.89.10.25</code> or <code class="font-mono">102.89.10.0/24</code>). Leave empty to allow any IP.
            </p>
          </div>
          <button
            type="button"
            class="inline-flex items-center gap-1.5 rounded-xl border border-brand-200 bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-700 hover:bg-brand-100 dark:border-brand-500/30 dark:bg-brand-500/15 dark:text-brand-300"
            @click="addMyCurrentIp"
          >
            <AppIcon name="globe" class="size-4" />
            Add my current IP{{ detectedIp ? ` (${detectedIp})` : '' }}
          </button>
        </div>

        <div class="mt-4 flex flex-wrap gap-2">
          <input
            v-model="newIpInput"
            type="text"
            placeholder="e.g. 197.210.55.12 or 197.210.55.0/24"
            class="min-w-[260px] flex-1 rounded-xl border border-gray-200 bg-white px-3.5 py-2 font-mono text-sm text-navy-700 focus:border-brand-500 focus:outline-none dark:border-navy-600 dark:bg-navy-900 dark:text-white"
            @keydown.enter.prevent="appendIp"
          />
          <button
            type="button"
            class="rounded-xl border border-gray-200 px-4 py-2 text-sm font-semibold text-navy-700 hover:bg-gray-50 dark:border-navy-600 dark:text-white dark:hover:bg-navy-700"
            @click="appendIp"
          >
            Add IP
          </button>
          <button
            type="button"
            class="rounded-xl bg-brand-500 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-600 disabled:opacity-50"
            :disabled="savingIps"
            @click="saveAllowedIps"
          >
            {{ savingIps ? 'Saving…' : 'Save Whitelist' }}
          </button>
        </div>

        <div v-if="ipDraft.length" class="mt-3 flex flex-wrap gap-2">
          <span
            v-for="(ip, idx) in ipDraft"
            :key="ip"
            class="inline-flex items-center gap-2 rounded-lg bg-navy-50 px-3 py-1.5 font-mono text-xs font-semibold text-navy-700 dark:bg-navy-700 dark:text-navy-100"
          >
            {{ ip }}
            <button type="button" class="text-navy-400 hover:text-red-500" aria-label="Remove IP" @click="ipDraft.splice(idx, 1)">×</button>
          </span>
          <button
            type="button"
            class="rounded-lg px-2.5 py-1 text-xs font-semibold text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/10"
            @click="ipDraft = []"
          >
            Clear all
          </button>
        </div>
        <p v-else class="mt-3 text-xs text-navy-400">No IPs in draft — saving will allow API calls from any public IP.</p>
      </div>

      <!-- API Keys -->
      <div class="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm dark:border-navy-700 dark:bg-navy-800">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 class="text-base font-bold text-navy-700 dark:text-white">API Keys</h2>
            <p class="mt-0.5 text-sm text-navy-400">You can keep up to {{ view.maxKeys }} active keys. Secrets are shown only once at creation.</p>
          </div>
          <button
            type="button"
            class="inline-flex items-center gap-1.5 rounded-xl bg-brand-500 px-3.5 py-2 text-sm font-semibold text-white hover:bg-brand-600 disabled:opacity-50"
            :disabled="view.status !== 'active' || view.keys.filter((k) => k.active).length >= view.maxKeys"
            @click="showCreateKeyModal = true"
          >
            <AppIcon name="key" class="size-4" />
            New API Key
          </button>
        </div>

        <div v-if="createdKey" class="mt-4 rounded-xl border border-emerald-300 bg-emerald-50 p-4 dark:border-emerald-500/40 dark:bg-emerald-500/10">
          <div class="flex items-center justify-between gap-2">
            <p class="text-sm font-bold text-emerald-800 dark:text-emerald-200">Copy your new API credentials now — the secret cannot be viewed again</p>
            <button type="button" class="text-xs font-semibold text-emerald-700 underline" @click="createdKey = null">Hide</button>
          </div>
          <div class="mt-3 grid gap-2 sm:grid-cols-2">
            <div class="rounded-lg bg-white p-2.5 font-mono text-xs dark:bg-navy-900">
              <span class="text-navy-400">apiKey:</span>
              <span class="ml-1.5 select-all font-semibold text-navy-800 dark:text-white">{{ createdKey.keyId }}</span>
            </div>
            <div class="rounded-lg bg-white p-2.5 font-mono text-xs dark:bg-navy-900">
              <span class="text-navy-400">apiSecret:</span>
              <span class="ml-1.5 select-all font-semibold text-navy-800 dark:text-white">{{ createdKey.secret }}</span>
            </div>
          </div>
          <button
            type="button"
            class="mt-2.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
            @click="useCreatedKeyInPlayground"
          >
            Load into API Playground
          </button>
        </div>

        <div class="mt-4 overflow-x-auto">
          <table class="w-full text-left text-sm">
            <thead>
              <tr class="border-b border-gray-100 text-xs uppercase text-navy-400 dark:border-navy-700">
                <th class="py-2 pr-4">Label</th>
                <th class="py-2 pr-4">Key ID</th>
                <th class="py-2 pr-4">Last Used</th>
                <th class="py-2 pr-4">Status</th>
                <th class="py-2 text-right">Action</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-100 dark:divide-navy-700">
              <tr v-for="k in view.keys" :key="k.keyId">
                <td class="py-3 pr-4 font-semibold text-navy-700 dark:text-white">{{ k.label }}</td>
                <td class="py-3 pr-4 font-mono text-xs text-navy-600 dark:text-navy-200">{{ k.keyId }} (…{{ k.secretHint }})</td>
                <td class="py-3 pr-4 text-xs text-navy-400">
                  {{ k.lastUsedAt ? `${fmtDate(k.lastUsedAt)}${k.lastUsedIp ? ` (${k.lastUsedIp})` : ''}` : 'Never' }}
                </td>
                <td class="py-3 pr-4">
                  <span
                    class="rounded-full px-2 py-0.5 text-xs font-semibold"
                    :class="k.active ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300' : 'bg-gray-100 text-gray-500 dark:bg-navy-700 dark:text-navy-300'"
                  >
                    {{ k.active ? 'Active' : 'Revoked' }}
                  </span>
                </td>
                <td class="py-3 text-right">
                  <button
                    v-if="k.active"
                    type="button"
                    class="rounded-lg px-2.5 py-1 text-xs font-semibold text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/10"
                    @click="revokeKey(k.keyId)"
                  >
                    Revoke
                  </button>
                </td>
              </tr>
              <tr v-if="!view.keys.length">
                <td colspan="5" class="py-6 text-center text-sm text-navy-400">No API keys created yet.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Webhook & Notifications -->
      <div class="grid gap-5 lg:grid-cols-2">
        <div class="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm dark:border-navy-700 dark:bg-navy-800">
          <h2 class="text-base font-bold text-navy-700 dark:text-white">Webhook Endpoint & Secret</h2>
          <p class="mt-0.5 text-sm text-navy-400">Must be a public <code class="font-mono">https://</code> URL. Events are HMAC-SHA256 signed.</p>

          <div class="mt-4 space-y-3">
            <div>
              <label class="text-xs font-semibold text-navy-500">Webhook URL</label>
              <div class="mt-1 flex gap-2">
                <input
                  v-model="webhookUrlInput"
                  type="url"
                  placeholder="https://api.yourapp.com/webhooks/maxilotto"
                  class="flex-1 rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-sm text-navy-700 focus:border-brand-500 focus:outline-none dark:border-navy-600 dark:bg-navy-900 dark:text-white"
                />
                <button
                  type="button"
                  class="rounded-xl bg-brand-500 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-600 disabled:opacity-50"
                  :disabled="savingWebhook"
                  @click="saveWebhook"
                >
                  Save
                </button>
              </div>
            </div>

            <div class="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-gray-50 p-3 text-xs dark:bg-navy-700/60">
              <span>
                Signing secret:
                <strong class="font-mono text-navy-700 dark:text-white">{{ view.webhookSecretHint ? `whsec_…${view.webhookSecretHint}` : 'Not generated' }}</strong>
              </span>
              <div class="flex gap-2">
                <button
                  type="button"
                  class="rounded-lg border border-gray-200 bg-white px-2.5 py-1 font-semibold text-navy-600 hover:bg-gray-50 dark:border-navy-600 dark:bg-navy-800 dark:text-navy-200"
                  :disabled="!view.webhookUrl"
                  @click="rotateWebhookSecret"
                >
                  Rotate Secret
                </button>
                <button
                  type="button"
                  class="rounded-lg bg-brand-50 px-2.5 py-1 font-semibold text-brand-700 hover:bg-brand-100 dark:bg-brand-500/20 dark:text-brand-300"
                  :disabled="!view.webhookUrl"
                  @click="sendTestWebhook"
                >
                  Initiate Test Webhook
                </button>
              </div>
            </div>

            <div v-if="revealedWebhookSecret" class="rounded-xl border border-emerald-300 bg-emerald-50 p-3 font-mono text-xs text-emerald-900 dark:border-emerald-500/40 dark:bg-emerald-500/10 dark:text-emerald-200">
              New webhook signing secret (copy once): <strong class="select-all">{{ revealedWebhookSecret }}</strong>
            </div>
          </div>
        </div>

        <div class="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm dark:border-navy-700 dark:bg-navy-800">
          <h2 class="text-base font-bold text-navy-700 dark:text-white">Alerts & Technical Contact</h2>
          <div class="mt-4 space-y-4">
            <div>
              <label class="text-xs font-semibold text-navy-500">Technical Notification Email (defaults to {{ view.accountEmail }})</label>
              <div class="mt-1 flex gap-2">
                <input
                  v-model="emailInput"
                  type="email"
                  placeholder="tech-alerts@partner.com"
                  class="flex-1 rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-sm text-navy-700 focus:border-brand-500 focus:outline-none dark:border-navy-600 dark:bg-navy-900 dark:text-white"
                />
                <button type="button" class="rounded-xl border border-gray-200 px-4 py-2 text-sm font-semibold text-navy-700 hover:bg-gray-50 dark:border-navy-600 dark:text-white dark:hover:bg-navy-700" @click="saveEmail">
                  Save
                </button>
              </div>
            </div>

            <div>
              <label class="text-xs font-semibold text-navy-500">Low-Balance Webhook Alert Threshold (₦)</label>
              <div class="mt-1 flex gap-2">
                <input
                  v-model="lowBalanceInput"
                  type="number"
                  min="0"
                  placeholder="e.g. 50000 (blank to turn off)"
                  class="flex-1 rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-sm text-navy-700 focus:border-brand-500 focus:outline-none dark:border-navy-600 dark:bg-navy-900 dark:text-white"
                />
                <button type="button" class="rounded-xl border border-gray-200 px-4 py-2 text-sm font-semibold text-navy-700 hover:bg-gray-50 dark:border-navy-600 dark:text-white dark:hover:bg-navy-700" @click="saveLowBalance">
                  Save
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- ======================== TAB 3: WEBHOOKS & RETRIES ======================== -->
    <div v-else-if="view && activeTab === 'webhooks'" class="space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm dark:border-navy-700 dark:bg-navy-800">
        <div class="flex flex-wrap items-center gap-2">
          <select v-model="deliveryFilter.status" class="rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm dark:border-navy-600 dark:bg-navy-900 dark:text-white" @change="loadDeliveries(1)">
            <option value="">All statuses</option>
            <option value="delivered">Delivered</option>
            <option value="retrying">Retrying</option>
            <option value="failed">Failed</option>
            <option value="pending">Pending</option>
          </select>
          <input
            v-model="deliveryFilter.type"
            type="text"
            placeholder="Event type (e.g. ticket.won)"
            class="rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm dark:border-navy-600 dark:bg-navy-900 dark:text-white"
            @keydown.enter="loadDeliveries(1)"
          />
          <button type="button" class="rounded-xl border border-gray-200 px-3 py-2 text-sm font-semibold hover:bg-gray-50 dark:border-navy-600 dark:text-white dark:hover:bg-navy-700" @click="loadDeliveries(1)">
            Filter
          </button>
        </div>

        <div class="flex flex-wrap gap-2">
          <button
            type="button"
            class="rounded-xl bg-brand-50 px-3.5 py-2 text-xs font-semibold text-brand-700 hover:bg-brand-100 dark:bg-brand-500/20 dark:text-brand-300"
            :disabled="!view.webhookUrl"
            @click="sendTestWebhook"
          >
            Send Test Event
          </button>
          <button
            type="button"
            class="rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-semibold text-white hover:bg-amber-600"
            @click="resendAllFailed"
          >
            Retry All Failed
          </button>
        </div>
      </div>

      <div class="overflow-x-auto rounded-2xl border border-gray-100 bg-white p-4 shadow-sm dark:border-navy-700 dark:bg-navy-800">
        <table class="w-full text-left text-sm">
          <thead>
            <tr class="border-b border-gray-100 text-xs uppercase text-navy-400 dark:border-navy-700">
              <th class="py-2 pr-4">Event</th>
              <th class="py-2 pr-4">Created</th>
              <th class="py-2 pr-4">Status</th>
              <th class="py-2 pr-4">Attempts</th>
              <th class="py-2 pr-4">Last HTTP / Error</th>
              <th class="py-2 text-right">Actions</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-100 dark:divide-navy-700">
            <tr v-for="d in deliveries.data" :key="d.id">
              <td class="py-3 pr-4">
                <p class="font-mono text-xs font-semibold text-navy-700 dark:text-white">{{ d.type }}</p>
                <p v-if="d.ticketId" class="text-xs text-navy-400">Ticket #{{ d.ticketId }}</p>
              </td>
              <td class="py-3 pr-4 text-xs text-navy-500">{{ fmtDate(d.createdAt) }}</td>
              <td class="py-3 pr-4">
                <span class="rounded-full px-2 py-0.5 text-xs font-semibold" :class="deliveryStatusClass(d.status)">{{ d.status }}</span>
              </td>
              <td class="py-3 pr-4 text-xs text-navy-600 dark:text-navy-200">{{ d.attempts }}</td>
              <td class="py-3 pr-4 text-xs text-navy-500">{{ d.lastStatusCode || d.lastError || '—' }}</td>
              <td class="py-3 text-right space-x-2">
                <button type="button" class="text-xs font-semibold text-brand-600 hover:underline dark:text-brand-300" @click="inspectDelivery(d.id)">
                  Inspect
                </button>
                <button type="button" class="text-xs font-semibold text-navy-600 hover:underline dark:text-navy-200" @click="resendOne(d.id)">
                  Retry
                </button>
              </td>
            </tr>
            <tr v-if="!deliveries.data.length">
              <td colspan="6" class="py-8 text-center text-sm text-navy-400">No webhook events found.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- ======================== TAB 4: CUSTOMERS ======================== -->
    <div v-else-if="view && activeTab === 'customers'" class="space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm dark:border-navy-700 dark:bg-navy-800">
        <div class="flex flex-wrap gap-2">
          <input
            v-model="custFilter.search"
            type="text"
            placeholder="Name, email, or external reference"
            class="min-w-[240px] rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm dark:border-navy-600 dark:bg-navy-900 dark:text-white"
            @keydown.enter="loadCustomers(1)"
          />
          <select v-model="custFilter.status" class="rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm dark:border-navy-600 dark:bg-navy-900 dark:text-white" @change="loadCustomers(1)">
            <option value="">All</option>
            <option value="active">Active</option>
            <option value="blocked">Blocked</option>
          </select>
          <button type="button" class="rounded-xl border border-gray-200 px-3 py-2 text-sm font-semibold hover:bg-gray-50 dark:border-navy-600 dark:text-white dark:hover:bg-navy-700" @click="loadCustomers(1)">
            Search
          </button>
        </div>
        <button type="button" class="rounded-xl bg-brand-50 px-3.5 py-2 text-xs font-semibold text-brand-700 hover:bg-brand-100 dark:bg-brand-500/20 dark:text-brand-300" @click="downloadCustomersCsv">
          Export CSV
        </button>
      </div>

      <div class="overflow-x-auto rounded-2xl border border-gray-100 bg-white p-4 shadow-sm dark:border-navy-700 dark:bg-navy-800">
        <table class="w-full text-left text-sm">
          <thead>
            <tr class="border-b border-gray-100 text-xs uppercase text-navy-400 dark:border-navy-700">
              <th class="py-2 pr-4">Customer</th>
              <th class="py-2 pr-4">Ext. Ref</th>
              <th class="py-2 pr-4 text-right">Tickets</th>
              <th class="py-2 pr-4 text-right">Staked</th>
              <th class="py-2 pr-4 text-right">Won</th>
              <th class="py-2 pr-4">Status</th>
              <th class="py-2 text-right">Action</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-100 dark:divide-navy-700">
            <tr v-for="c in customers.data" :key="c.id">
              <td class="py-3 pr-4">
                <button type="button" class="text-left font-semibold text-navy-700 hover:text-brand-600 hover:underline dark:text-white dark:hover:text-brand-300" @click="inspectCustomer(c.id)">
                  {{ c.firstName }} {{ c.lastName }} (#{{ c.id }})
                </button>
                <p class="text-xs text-navy-400">{{ c.email }}</p>
              </td>
              <td class="py-3 pr-4 font-mono text-xs text-navy-500">{{ c.externalReference || '—' }}</td>
              <td class="py-3 pr-4 text-right">{{ c.totals.tickets }}</td>
              <td class="py-3 pr-4 text-right font-semibold">{{ money(c.totals.staked) }}</td>
              <td class="py-3 pr-4 text-right font-semibold text-emerald-600 dark:text-emerald-400">{{ money(c.totals.won) }}</td>
              <td class="py-3 pr-4">
                <span class="rounded-full px-2 py-0.5 text-xs font-semibold" :class="c.status === 'active' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300' : 'bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300'">
                  {{ c.status }}
                </span>
              </td>
              <td class="py-3 text-right space-x-2 whitespace-nowrap">
                <button
                  type="button"
                  class="rounded-lg bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-700 hover:bg-brand-100 dark:bg-brand-500/20 dark:text-brand-300"
                  @click="trackCustomerTickets(c)"
                >
                  View Tickets
                </button>
                <button
                  type="button"
                  class="rounded-lg px-2.5 py-1 text-xs font-semibold"
                  :class="c.status === 'active' ? 'text-red-600 hover:bg-red-50 dark:text-red-400' : 'text-emerald-600 hover:bg-emerald-50 dark:text-emerald-400'"
                  @click="toggleCustomerBlock(c)"
                >
                  {{ c.status === 'active' ? 'Block' : 'Unblock' }}
                </button>
              </td>
            </tr>
            <tr v-if="!customers.data.length">
              <td colspan="7" class="py-8 text-center text-sm text-navy-400">No API customers found.</td>
            </tr>
          </tbody>
        </table>
        <div v-if="customers.total > customers.pageSize" class="mt-3 flex items-center justify-between border-t border-gray-100 pt-3 text-xs text-navy-500 dark:border-navy-700">
          <span>Page {{ customers.page }} · {{ customers.total }} customer(s)</span>
          <div class="flex gap-2">
            <button type="button" class="rounded-lg border border-gray-200 px-2.5 py-1 font-semibold disabled:opacity-40 dark:border-navy-600" :disabled="customers.page <= 1" @click="loadCustomers(customers.page - 1)">Previous</button>
            <button type="button" class="rounded-lg border border-gray-200 px-2.5 py-1 font-semibold disabled:opacity-40 dark:border-navy-600" :disabled="!customers.hasMore" @click="loadCustomers(customers.page + 1)">Next</button>
          </div>
        </div>
      </div>
    </div>

    <!-- ======================== TAB 5: TICKETS ======================== -->
    <div v-else-if="view && activeTab === 'tickets'" class="space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm dark:border-navy-700 dark:bg-navy-800">
        <div class="flex flex-wrap items-center gap-2">
          <input
            v-model="ticketFilter.apiCustomerId"
            type="text"
            inputmode="numeric"
            placeholder="API Customer ID"
            class="w-40 rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm dark:border-navy-600 dark:bg-navy-900 dark:text-white"
            @keydown.enter="loadTickets(1)"
          />
          <select v-model="ticketFilter.status" class="rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm dark:border-navy-600 dark:bg-navy-900 dark:text-white" @change="loadTickets(1)">
            <option value="">All statuses</option>
            <option value="pending">Pending</option>
            <option value="won">Won</option>
            <option value="lost">Lost</option>
            <option value="cancelled">Cancelled</option>
          </select>
          <input v-model="ticketFilter.from" type="date" class="rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm dark:border-navy-600 dark:bg-navy-900 dark:text-white" />
          <input v-model="ticketFilter.to" type="date" class="rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm dark:border-navy-600 dark:bg-navy-900 dark:text-white" />
          <button type="button" class="rounded-xl bg-brand-500 px-3.5 py-2 text-sm font-semibold text-white hover:bg-brand-600" @click="loadTickets(1)">Search</button>
        </div>

        <router-link
          :to="{ name: 'Tickets', query: { apiOnly: '1', ...(ticketFilter.apiCustomerId ? { apiCustomerId: ticketFilter.apiCustomerId } : {}) } }"
          class="rounded-xl border border-gray-200 px-3 py-2 text-xs font-semibold text-navy-600 hover:bg-gray-50 dark:border-navy-600 dark:text-navy-200"
        >
          Open in Ticket History →
        </router-link>
      </div>

      <div
        v-if="ticketFilter.apiCustomerId"
        class="flex items-center justify-between rounded-xl border border-brand-200 bg-brand-50 px-3.5 py-2 text-xs text-brand-800 dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-brand-200"
      >
        <span>
          Tracking tickets for API customer:
          <strong>{{ ticketFilter.customerLabel || `#${ticketFilter.apiCustomerId}` }}</strong>
        </span>
        <button type="button" class="font-semibold underline" @click="clearTrackedCustomer">Show all API tickets</button>
      </div>

      <div class="overflow-x-auto rounded-2xl border border-gray-100 bg-white p-4 shadow-sm dark:border-navy-700 dark:bg-navy-800">
        <table class="w-full text-left text-sm">
          <thead>
            <tr class="border-b border-gray-100 text-xs uppercase text-navy-400 dark:border-navy-700">
              <th class="py-2 pr-4">Ticket</th>
              <th class="py-2 pr-4">Game</th>
              <th class="py-2 pr-4">API Customer</th>
              <th class="py-2 pr-4 text-right">Stake</th>
              <th class="py-2 pr-4 text-right">Comm.</th>
              <th class="py-2 pr-4 text-right">Won</th>
              <th class="py-2 pr-4">Status</th>
              <th class="py-2 text-right">Details</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-100 dark:divide-navy-700">
            <tr v-for="t in tickets.data" :key="t.ticketId">
              <td class="py-3 pr-4">
                <p class="font-mono text-xs font-semibold text-navy-700 dark:text-white">#{{ t.ticketId }}</p>
                <p v-if="t.reference" class="font-mono text-[11px] text-navy-400">{{ t.reference }}</p>
              </td>
              <td class="py-3 pr-4 text-xs">{{ t.game }} ({{ t.drawDate }})</td>
              <td class="py-3 pr-4 text-xs">
                <button
                  v-if="t.customer"
                  type="button"
                  class="text-left font-semibold text-brand-600 hover:underline dark:text-brand-300"
                  @click="trackCustomerBySummary(t.customer)"
                >
                  {{ t.customer.name || `Customer #${t.customer.id}` }}
                  <span v-if="t.customer.externalReference" class="block font-mono text-[11px] text-navy-400">{{ t.customer.externalReference }}</span>
                </button>
                <span v-else class="text-navy-400">—</span>
              </td>
              <td class="py-3 pr-4 text-right font-semibold">{{ money(t.stake) }}</td>
              <td class="py-3 pr-4 text-right text-xs text-emerald-600 dark:text-emerald-400">{{ money(t.commission) }}</td>
              <td class="py-3 pr-4 text-right font-semibold">{{ t.wonAmount > 0 ? money(t.wonAmount) : '—' }}</td>
              <td class="py-3 pr-4">
                <span class="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-semibold text-navy-700 dark:bg-navy-700 dark:text-navy-200">
                  {{ t.status }}{{ t.status === 'won' ? (t.paid ? ' · Paid' : ' · Unpaid') : '' }}
                </span>
              </td>
              <td class="py-3 text-right">
                <button type="button" class="text-xs font-semibold text-brand-600 hover:underline dark:text-brand-300" @click="inspectTicket(t.ticketId)">
                  Inspect
                </button>
              </td>
            </tr>
            <tr v-if="!tickets.data.length">
              <td colspan="8" class="py-8 text-center text-sm text-navy-400">No API tickets found for this filter.</td>
            </tr>
          </tbody>
        </table>
        <div v-if="tickets.total > tickets.pageSize" class="mt-3 flex items-center justify-between border-t border-gray-100 pt-3 text-xs text-navy-500 dark:border-navy-700">
          <span>Page {{ tickets.page }} · {{ tickets.total }} ticket(s)</span>
          <div class="flex gap-2">
            <button type="button" class="rounded-lg border border-gray-200 px-2.5 py-1 font-semibold disabled:opacity-40 dark:border-navy-600" :disabled="tickets.page <= 1" @click="loadTickets(tickets.page - 1)">Previous</button>
            <button type="button" class="rounded-lg border border-gray-200 px-2.5 py-1 font-semibold disabled:opacity-40 dark:border-navy-600" :disabled="!tickets.hasMore" @click="loadTickets(tickets.page + 1)">Next</button>
          </div>
        </div>
      </div>
    </div>

    <!-- ======================== TAB 6: DOCS & INITIATE ATTEMPTS ======================== -->
    <div v-else-if="view && activeTab === 'docs'" class="grid gap-6 xl:grid-cols-12">
      <!-- Left: Clean & Simple Express Forecast API Documentation -->
      <div class="space-y-5 xl:col-span-6">
        <div class="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm dark:border-navy-700 dark:bg-navy-800">
          <h2 class="text-base font-bold text-navy-700 dark:text-white">Express Forecast (5/90) Retail Partner API Guide</h2>
          <p class="mt-1 text-sm text-navy-400">
            Base URL: <code class="rounded bg-gray-100 px-1.5 py-0.5 font-mono text-xs dark:bg-navy-700">{{ apiOrigin }}</code>.
            Every ticket is recorded under Principal Agent <strong class="text-navy-700 dark:text-white">{{ view.principalAgentUsername }}</strong> on virtual terminal <code class="font-mono text-xs">{{ view.apiTerminalSerial || 'API-' + view.shopCode }}</code> using your betshop's wallet, commission, and credit limit.
          </p>

          <div class="mt-4 space-y-4 text-sm">
            <div class="rounded-xl border border-gray-100 p-4 dark:border-navy-700">
              <p class="font-bold text-navy-700 dark:text-white">1. Authenticate (`POST /api/integration/v1/login`)</p>
              <p class="mt-1 text-xs text-navy-400">Exchange your key &amp; secret for a Bearer token (valid {{ view.tokenMinutes }} minutes). Calls must originate from a whitelisted IP if configured.</p>
              <pre class="mt-2 overflow-x-auto rounded-lg bg-navy-900 p-3 font-mono text-xs text-gray-100">curl -X POST "{{ apiOrigin }}/api/integration/v1/login" \
  -H "Content-Type: application/json" \
  -d '{"apiKey":"YOUR_KEY_ID","apiSecret":"YOUR_SECRET"}'</pre>
            </div>

            <div class="rounded-xl border border-gray-100 p-4 dark:border-navy-700">
              <p class="font-bold text-navy-700 dark:text-white">2. Fetch Open Draws &amp; Express Forecast Bet Types</p>
              <p class="mt-1 text-xs text-navy-400">Read active draws and valid 5/90 or Accumulator bet type IDs:</p>
              <ul class="mt-2 space-y-1 font-mono text-xs text-navy-600 dark:text-navy-200">
                <li><span class="font-bold text-emerald-600">GET</span> /api/integration/v1/daily-games</li>
                <li><span class="font-bold text-emerald-600">GET</span> /api/integration/v1/bet-types</li>
                <li><span class="font-bold text-emerald-600">GET</span> /api/integration/v1/balance</li>
              </ul>
            </div>

            <div class="rounded-xl border border-gray-100 p-4 dark:border-navy-700">
              <p class="font-bold text-navy-700 dark:text-white">3. Register Player &amp; Play Express Forecast (`POST /api/integration/v1/tickets`)</p>
              <p class="mt-1 text-xs text-navy-400">
                Use a unique idempotent <code class="font-mono">reference</code> per request (retrying with the same payload safely returns the existing ticket).
                Your shop earns commission immediately, deducted net from Shop Wallet + Credit Limit.
              </p>
              <pre class="mt-2 overflow-x-auto rounded-lg bg-navy-900 p-3 font-mono text-xs text-gray-100">{
  "reference": "order-ef-10001",
  "customerId": 42,
  "dailyGameId": 510,
  "type": "single",
  "bets": [
    {
      "betTypeId": 2,
      "numbers": [12, 34, 71],
      "stakePerLine": 100,
      "drawSet": "winning"
    }
  ]
}</pre>
            </div>

            <div class="rounded-xl border border-gray-100 p-4 dark:border-navy-700 space-y-3">
              <p class="font-bold text-navy-700 dark:text-white">4. Winnings Settlement &amp; Validating Webhooks (Simple &amp; Secure)</p>
              <p class="text-xs text-navy-400">
                When <code class="font-mono">AutoSettleWinningsToWallet</code> is <strong>ON</strong> (currently <strong>{{ view.permissions?.autoSettleWinningsToWallet ? 'ON' : 'OFF' }}</strong>), winning Express Forecast tickets credit your Shop Wallet automatically before <code class="font-mono">ticket.won</code> fires. If OFF, call <code class="font-mono">POST /api/integration/v1/tickets/{id}/cashout</code>.
              </p>

              <div class="rounded-lg bg-amber-50 p-3 text-xs text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">
                <strong>Never trust an unverified webhook:</strong> anyone can POST fake data to your URL. Before crediting a player or updating an order, always prove the notification came from MaxiLotto using either <strong>Method A</strong> (recommended) or <strong>Method B</strong>.
              </div>

              <div class="text-xs text-navy-600 dark:text-navy-200 space-y-1">
                <p class="font-semibold text-navy-700 dark:text-white">Headers MaxiLotto sends with every webhook:</p>
                <ul class="list-disc pl-4 space-y-0.5 font-mono text-[11px]">
                  <li>X-MaxiLotto-Event: e.g. ticket.won</li>
                  <li>X-MaxiLotto-Delivery: evt_... (same ID across retries; store to avoid double-crediting)</li>
                  <li>X-MaxiLotto-Timestamp: Unix seconds when sent (e.g. 1766257511)</li>
                  <li>X-MaxiLotto-Signature: v1=&lt;64-char hex HMAC-SHA256&gt;</li>
                </ul>
              </div>

              <div class="text-xs text-navy-600 dark:text-navy-200 space-y-1">
                <p class="font-semibold text-navy-700 dark:text-white">Method A (Recommended — Fast &amp; Offline): Verify with your Signing Secret</p>
                <ol class="list-decimal pl-4 space-y-0.5">
                  <li>Check <code class="font-mono">X-MaxiLotto-Timestamp</code> is within <strong>5 minutes (300 s)</strong> of current UTC time (blocks replay attacks).</li>
                  <li>Build the signed string: <code class="font-mono">timestamp + "." + rawBody</code> using the exact raw request text before JSON parsing.</li>
                  <li>Compute <code class="font-mono">expected = "v1=" + HMAC_SHA256_HEX(your_whsec_secret, signedString)</code> and compare in constant time with <code class="font-mono">X-MaxiLotto-Signature</code>.</li>
                </ol>
              </div>

              <div>
                <div class="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <div class="flex gap-1">
                    <button
                      v-for="lang in webhookLangs"
                      :key="lang.id"
                      type="button"
                      class="rounded-md px-2.5 py-1 text-[11px] font-semibold transition"
                      :class="webhookDocLang === lang.id ? 'bg-brand-500 text-white' : 'bg-gray-100 text-navy-600 hover:bg-gray-200 dark:bg-navy-700 dark:text-navy-200'"
                      @click="webhookDocLang = lang.id"
                    >
                      {{ lang.label }}
                    </button>
                  </div>
                  <button
                    type="button"
                    class="rounded-md border border-gray-200 px-2 py-0.5 text-[11px] font-semibold text-navy-600 hover:bg-gray-50 dark:border-navy-600 dark:text-navy-200"
                    @click="copyWebhookSnippet"
                  >
                    Copy
                  </button>
                </div>
                <pre class="overflow-x-auto rounded-lg bg-navy-900 p-3 font-mono text-[11px] text-gray-100">{{ activeWebhookSnippet }}</pre>
              </div>

              <div class="rounded-lg bg-gray-50 p-3 text-xs text-navy-600 dark:bg-navy-900/60 dark:text-navy-200 space-y-1">
                <p class="font-semibold text-navy-700 dark:text-white">Method B (Zero-Crypto Backup Check via API)</p>
                <p>
                  Prefer not to handle crypto directly, or want extra certainty on large payouts? Either call
                  <code class="font-mono">GET /api/integration/v1/webhooks/events/{X-MaxiLotto-Delivery}</code> to read the genuine event directly from MaxiLotto,
                  or <code class="font-mono">POST /api/integration/v1/webhooks/verify</code> with <code class="font-mono">{ timestamp, signature, body }</code>.
                </p>
              </div>

              <!-- Interactive Browser Signature Tester -->
              <div class="rounded-lg border border-brand-200 bg-brand-50/40 p-3 dark:border-brand-500/30 dark:bg-brand-500/5 space-y-2">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <p class="text-xs font-bold text-navy-700 dark:text-white">Try Webhook Signature Checker (runs locally in your browser)</p>
                  <button type="button" class="text-[11px] font-semibold text-brand-600 hover:underline dark:text-brand-300" @click="fillSampleWebhookVerify">
                    Load &amp; Sign Sample
                  </button>
                </div>
                <div class="grid gap-2 sm:grid-cols-2">
                  <input v-model="whTest.secret" type="password" placeholder="Signing secret (whsec_...)" class="rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 font-mono text-[11px] dark:border-navy-600 dark:bg-navy-900 dark:text-white" />
                  <input v-model="whTest.timestamp" type="text" placeholder="X-MaxiLotto-Timestamp (unix)" class="rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 font-mono text-[11px] dark:border-navy-600 dark:bg-navy-900 dark:text-white" />
                </div>
                <input v-model="whTest.signature" type="text" placeholder="X-MaxiLotto-Signature (v1=...)" class="w-full rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 font-mono text-[11px] dark:border-navy-600 dark:bg-navy-900 dark:text-white" />
                <textarea v-model="whTest.body" rows="3" placeholder="Exact raw JSON webhook body" class="w-full rounded-lg border border-gray-200 bg-white p-2 font-mono text-[11px] dark:border-navy-600 dark:bg-navy-900 dark:text-white" />
                <div class="flex flex-wrap items-center gap-2">
                  <button type="button" class="rounded-lg bg-brand-500 px-3 py-1 text-xs font-semibold text-white hover:bg-brand-600" @click="runBrowserWebhookCheck">
                    Verify Signature
                  </button>
                  <span v-if="whTest.result" class="text-xs font-semibold" :class="whTest.valid ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'">
                    {{ whTest.result }}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Right: Initiate Attempts (Live Interactive API Playground) -->
      <div class="space-y-5 xl:col-span-6">
        <div class="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm dark:border-navy-700 dark:bg-navy-800">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 class="text-base font-bold text-navy-700 dark:text-white">Initiate Attempts (Live Playground)</h2>
              <p class="mt-0.5 text-xs text-navy-400">Test authentication, Express Forecast bets, cancellations, or balance reads right from AgencyWeb.</p>
            </div>
            <span v-if="detectedIp" class="rounded-lg bg-navy-50 px-2.5 py-1 font-mono text-xs text-navy-600 dark:bg-navy-700 dark:text-navy-200">
              Your IP: {{ detectedIp }}
            </span>
          </div>

          <div
            v-if="view.allowedIps.length && detectedIp && !ipMatchesLikely(detectedIp, view.allowedIps)"
            class="mt-3 flex items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200"
          >
            <span>Your current IP ({{ detectedIp }}) may not be in the whitelist yet.</span>
            <button type="button" class="shrink-0 font-semibold underline" @click="quickWhitelistAndSave">Whitelist now</button>
          </div>

          <!-- Quick Bearer Token step -->
          <div class="mt-4 rounded-xl bg-gray-50 p-3.5 dark:bg-navy-900/60">
            <p class="text-xs font-bold uppercase text-navy-400">Step A · Get Partner Bearer Token</p>
            <div class="mt-2 grid gap-2 sm:grid-cols-2">
              <input v-model="pg.apiKey" type="text" placeholder="apiKey (mxk_...)" class="rounded-lg border border-gray-200 bg-white px-3 py-1.5 font-mono text-xs dark:border-navy-600 dark:bg-navy-800 dark:text-white" />
              <input v-model="pg.apiSecret" type="password" placeholder="apiSecret (mxs_...)" class="rounded-lg border border-gray-200 bg-white px-3 py-1.5 font-mono text-xs dark:border-navy-600 dark:bg-navy-800 dark:text-white" />
            </div>
            <div class="mt-2 flex flex-wrap items-center gap-2">
              <button
                type="button"
                class="inline-flex items-center gap-1.5 rounded-lg bg-brand-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-600 disabled:opacity-50"
                :disabled="pg.running"
                @click="playgroundLogin"
              >
                <AppIcon name="play" class="size-3.5" />
                Attempt Login
              </button>
              <span v-if="pg.token" class="font-mono text-[11px] text-emerald-600 dark:text-emerald-400">Bearer token loaded ({{ pg.token.slice(0, 18) }}…)</span>
            </div>
          </div>

          <!-- Presets + Request Runner -->
          <div class="mt-4 space-y-3">
            <div class="flex flex-wrap gap-1.5">
              <button
                v-for="preset in presets"
                :key="preset.label"
                type="button"
                class="rounded-lg border border-gray-200 px-2.5 py-1 text-xs font-semibold text-navy-600 hover:bg-gray-50 dark:border-navy-600 dark:text-navy-200 dark:hover:bg-navy-700"
                @click="applyPreset(preset)"
              >
                {{ preset.label }}
              </button>
            </div>

            <div class="flex gap-2">
              <select v-model="pg.method" class="w-24 rounded-xl border border-gray-200 bg-white px-2.5 py-2 font-mono text-xs font-bold dark:border-navy-600 dark:bg-navy-900 dark:text-white">
                <option value="GET">GET</option>
                <option value="POST">POST</option>
                <option value="PUT">PUT</option>
              </select>
              <input
                v-model="pg.path"
                type="text"
                class="flex-1 rounded-xl border border-gray-200 bg-white px-3 py-2 font-mono text-xs text-navy-700 dark:border-navy-600 dark:bg-navy-900 dark:text-white"
              />
              <button
                type="button"
                class="inline-flex items-center gap-1.5 rounded-xl bg-brand-500 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-600 disabled:opacity-50"
                :disabled="pg.running"
                @click="runAttempt"
              >
                <AppIcon name="play" class="size-3.5" />
                {{ pg.running ? 'Sending…' : 'Initiate Attempt' }}
              </button>
            </div>

            <div v-if="pg.method !== 'GET'">
              <label class="text-xs font-semibold text-navy-500">JSON Request Body</label>
              <textarea
                v-model="pg.body"
                rows="8"
                spellcheck="false"
                class="mt-1 w-full rounded-xl border border-gray-200 bg-white p-3 font-mono text-xs text-navy-800 focus:border-brand-500 focus:outline-none dark:border-navy-600 dark:bg-navy-900 dark:text-gray-100"
              ></textarea>
            </div>

            <div v-if="pg.result" class="rounded-xl border border-gray-200 bg-navy-900 p-4 text-gray-100 dark:border-navy-700">
              <div class="flex items-center justify-between text-xs">
                <span>
                  HTTP
                  <strong :class="pg.result.status < 300 ? 'text-emerald-400' : pg.result.status < 500 ? 'text-amber-400' : 'text-red-400'">
                    {{ pg.result.status }}
                  </strong>
                </span>
                <span class="text-gray-400">{{ pg.result.durationMs }} ms</span>
              </div>
              <pre class="mt-2 max-h-80 overflow-auto font-mono text-xs">{{ formatJson(pg.result.data) }}</pre>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- ======================== TAB 7: AUDIT LOG ======================== -->
    <div v-else-if="view && activeTab === 'audit'" class="overflow-x-auto rounded-2xl border border-gray-100 bg-white p-4 shadow-sm dark:border-navy-700 dark:bg-navy-800">
      <table class="w-full text-left text-sm">
        <thead>
          <tr class="border-b border-gray-100 text-xs uppercase text-navy-400 dark:border-navy-700">
            <th class="py-2 pr-4">When</th>
            <th class="py-2 pr-4">Actor</th>
            <th class="py-2 pr-4">Event</th>
            <th class="py-2 pr-4">Details</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-gray-100 dark:divide-navy-700">
          <tr v-for="(a, idx) in audit.data" :key="idx">
            <td class="py-3 pr-4 text-xs text-navy-500">{{ fmtDate(a.at) }}</td>
            <td class="py-3 pr-4 text-xs font-semibold text-navy-700 dark:text-white">{{ a.actor }}</td>
            <td class="py-3 pr-4 text-xs font-medium text-navy-600 dark:text-navy-200">{{ a.description }}</td>
            <td class="py-3 pr-4 text-xs text-navy-500">
              <div v-for="c in a.changes" :key="c.field">{{ c.field }}: {{ c.from ? `${c.from} → ` : '' }}{{ c.to }}</div>
              <div v-if="a.note" class="italic text-navy-400">{{ a.note }}</div>
            </td>
          </tr>
          <tr v-if="!audit.data.length">
            <td colspan="4" class="py-8 text-center text-sm text-navy-400">No audit entries yet.</td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Create API Key Modal -->
    <div v-if="showCreateKeyModal" class="fixed inset-0 z-50 flex items-center justify-center bg-navy-900/60 p-4 backdrop-blur-sm">
      <div class="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl dark:bg-navy-800">
        <h3 class="text-lg font-bold text-navy-700 dark:text-white">Create API Key</h3>
        <p class="mt-1 text-sm text-navy-400">Confirm with your Principal Agent password to issue a new key pair.</p>
        <div class="mt-4 space-y-3">
          <div>
            <label class="text-xs font-semibold text-navy-500">Key Label</label>
            <input v-model="newKeyLabel" type="text" placeholder="e.g. Production Server 1" class="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-navy-600 dark:bg-navy-900 dark:text-white" />
          </div>
          <div>
            <label class="text-xs font-semibold text-navy-500">Principal Agent Password</label>
            <input v-model="newKeyPassword" type="password" class="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-navy-600 dark:bg-navy-900 dark:text-white" />
          </div>
        </div>
        <div class="mt-5 flex justify-end gap-2">
          <button type="button" class="rounded-xl border border-gray-200 px-4 py-2 text-sm font-semibold text-navy-600 dark:border-navy-600 dark:text-navy-200" @click="showCreateKeyModal = false">Cancel</button>
          <button type="button" class="rounded-xl bg-brand-500 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-600" @click="submitCreateKey">Create Key</button>
        </div>
      </div>
    </div>

    <!-- Webhook Delivery Detail Modal -->
    <div v-if="deliveryDetail" class="fixed inset-0 z-50 flex items-center justify-center bg-navy-900/60 p-4 backdrop-blur-sm">
      <div class="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl dark:bg-navy-800">
        <div class="flex items-center justify-between">
          <h3 class="font-mono text-base font-bold text-navy-700 dark:text-white">{{ deliveryDetail.type }}</h3>
          <button type="button" class="text-sm font-semibold text-navy-400 hover:text-navy-700" @click="deliveryDetail = null">Close</button>
        </div>
        <p class="mt-1 text-xs text-navy-400">Event ID: {{ deliveryDetail.id }} · Status: {{ deliveryDetail.status }}</p>

        <p class="mt-4 text-xs font-bold uppercase text-navy-400">Payload</p>
        <pre class="mt-1 max-h-48 overflow-auto rounded-xl bg-navy-900 p-3 font-mono text-xs text-gray-100">{{ deliveryDetail.body }}</pre>

        <p class="mt-4 text-xs font-bold uppercase text-navy-400">Attempt History ({{ deliveryDetail.attemptHistory.length }})</p>
        <div class="mt-2 space-y-2">
          <div v-for="(att, idx) in deliveryDetail.attemptHistory" :key="idx" class="rounded-xl border border-gray-100 p-3 text-xs dark:border-navy-700">
            <div class="flex justify-between font-semibold">
              <span>HTTP {{ att.httpStatus ?? 'ERR' }} ({{ att.durationMs }} ms)</span>
              <span class="text-navy-400">{{ fmtDate(att.at) }}</span>
            </div>
            <p v-if="att.error" class="mt-1 text-red-600 dark:text-red-400">{{ att.error }}</p>
            <p v-if="att.responseSnippet" class="mt-1 font-mono text-navy-500">{{ att.responseSnippet }}</p>
          </div>
          <p v-if="!deliveryDetail.attemptHistory.length" class="text-xs text-navy-400">No delivery attempts recorded yet.</p>
        </div>
      </div>
    </div>

    <!-- API Customer Detail Modal -->
    <div v-if="customerDetail" class="fixed inset-0 z-50 flex items-center justify-center bg-navy-900/60 p-4 backdrop-blur-sm">
      <div class="max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl dark:bg-navy-800 space-y-4">
        <div class="flex items-start justify-between">
          <div>
            <h3 class="text-lg font-bold text-navy-700 dark:text-white">{{ customerDetail.firstName }} {{ customerDetail.lastName }} (#{{ customerDetail.id }})</h3>
            <p class="text-xs text-navy-400">{{ customerDetail.email }} <span v-if="customerDetail.phone">· {{ customerDetail.phone }}</span></p>
            <p v-if="customerDetail.externalReference" class="font-mono text-xs text-navy-500 mt-0.5">External Ref: {{ customerDetail.externalReference }}</p>
          </div>
          <button type="button" class="text-sm font-semibold text-navy-400 hover:text-navy-700" @click="customerDetail = null">Close</button>
        </div>
        <div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div class="rounded-xl bg-gray-50 p-3 dark:bg-navy-900/60">
            <p class="text-[11px] uppercase text-navy-400">Tickets</p>
            <p class="text-base font-bold text-navy-700 dark:text-white">{{ customerDetail.totals.tickets }}</p>
          </div>
          <div class="rounded-xl bg-gray-50 p-3 dark:bg-navy-900/60">
            <p class="text-[11px] uppercase text-navy-400">Staked</p>
            <p class="text-base font-bold text-navy-700 dark:text-white">{{ money(customerDetail.totals.staked) }}</p>
          </div>
          <div class="rounded-xl bg-gray-50 p-3 dark:bg-navy-900/60">
            <p class="text-[11px] uppercase text-navy-400">Won</p>
            <p class="text-base font-bold text-emerald-600 dark:text-emerald-400">{{ money(customerDetail.totals.won) }}</p>
          </div>
          <div class="rounded-xl bg-gray-50 p-3 dark:bg-navy-900/60">
            <p class="text-[11px] uppercase text-navy-400">Shop Comm.</p>
            <p class="text-base font-bold text-brand-600 dark:text-brand-300">{{ money(customerDetail.totals.commission) }}</p>
          </div>
        </div>
        <div class="flex items-center justify-between pt-2">
          <span class="text-xs text-navy-400">Registered: {{ fmtDate(customerDetail.createdAt) }}</span>
          <button
            type="button"
            class="rounded-xl bg-brand-500 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-600"
            @click="trackCustomerTickets(customerDetail); customerDetail = null"
          >
            View Customer Tickets
          </button>
        </div>
      </div>
    </div>

    <!-- API Ticket Detail Modal -->
    <div v-if="ticketDetail" class="fixed inset-0 z-50 flex items-center justify-center bg-navy-900/60 p-4 backdrop-blur-sm">
      <div class="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl dark:bg-navy-800 space-y-4">
        <div class="flex items-start justify-between">
          <div>
            <h3 class="text-lg font-bold text-navy-700 dark:text-white">Ticket #{{ ticketDetail.ticketId }} · {{ ticketDetail.game }}</h3>
            <p class="text-xs text-navy-400">
              Customer: <strong>{{ ticketDetail.customer?.name || `#${ticketDetail.customer?.id ?? '—'}` }}</strong>
              <span v-if="ticketDetail.customer?.externalReference" class="font-mono"> ({{ ticketDetail.customer.externalReference }})</span>
              <span v-if="ticketDetail.reference" class="font-mono"> · Ref: {{ ticketDetail.reference }}</span>
            </p>
          </div>
          <button type="button" class="text-sm font-semibold text-navy-400 hover:text-navy-700" @click="ticketDetail = null">Close</button>
        </div>
        <div class="grid grid-cols-2 gap-3 sm:grid-cols-4 text-xs">
          <div class="rounded-xl bg-gray-50 p-3 dark:bg-navy-900/60">
            <p class="text-navy-400 uppercase">Stake</p>
            <p class="text-sm font-bold text-navy-700 dark:text-white">{{ money(ticketDetail.stake) }}</p>
          </div>
          <div class="rounded-xl bg-gray-50 p-3 dark:bg-navy-900/60">
            <p class="text-navy-400 uppercase">Commission</p>
            <p class="text-sm font-bold text-emerald-600 dark:text-emerald-400">{{ money(ticketDetail.commission) }}</p>
          </div>
          <div class="rounded-xl bg-gray-50 p-3 dark:bg-navy-900/60">
            <p class="text-navy-400 uppercase">Won</p>
            <p class="text-sm font-bold text-navy-700 dark:text-white">{{ money(ticketDetail.wonAmount) }}</p>
          </div>
          <div class="rounded-xl bg-gray-50 p-3 dark:bg-navy-900/60">
            <p class="text-navy-400 uppercase">Status</p>
            <p class="text-sm font-bold uppercase text-navy-700 dark:text-white">{{ ticketDetail.status }}{{ ticketDetail.paid ? ' (Paid)' : '' }}</p>
          </div>
        </div>
        <div v-if="ticketDetail.result?.winning?.length" class="rounded-xl bg-emerald-50 p-3 text-xs text-emerald-900 dark:bg-emerald-500/10 dark:text-emerald-200">
          Winning Balls: <strong class="font-mono">{{ ticketDetail.result.winning.join(' - ') }}</strong>
          <span v-if="ticketDetail.result.machine?.length" class="ml-3">Machine: <strong class="font-mono">{{ ticketDetail.result.machine.join(' - ') }}</strong></span>
        </div>
        <table class="w-full text-left text-xs">
          <thead>
            <tr class="border-b border-gray-100 uppercase text-navy-400 dark:border-navy-700">
              <th class="py-1.5 pr-3">Bet Type</th>
              <th class="py-1.5 pr-3">Numbers</th>
              <th class="py-1.5 pr-3">Set</th>
              <th class="py-1.5 pr-3 text-right">Stake</th>
              <th class="py-1.5 text-right">Won</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-100 dark:divide-navy-700">
            <tr v-for="(b, idx) in ticketDetail.bets" :key="idx">
              <td class="py-2 pr-3 font-semibold">{{ b.betType }} ({{ b.lines }}L)</td>
              <td class="py-2 pr-3 font-mono">{{ b.numbers.join(', ') }}<span v-if="b.againstNumbers?.length"> / {{ b.againstNumbers.join(', ') }}</span></td>
              <td class="py-2 pr-3 uppercase">{{ b.drawSet }}</td>
              <td class="py-2 pr-3 text-right">{{ money(b.stake) }}</td>
              <td class="py-2 text-right font-semibold">{{ b.wonAmount > 0 ? money(b.wonAmount) : '—' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import AppIcon, { type IconName } from '@/components/AppIcon.vue'
import {
  agencyApiAccess,
  type ShopApiAccessView,
  type ShopApiAuditEntryView,
  type ShopApiCustomerRow,
  type ShopApiKeyCreated,
  type ShopApiWebhookEventDetail,
  type ShopApiWebhookEventView,
  type ShopIntegrationCustomerDetail,
  type ShopIntegrationPage,
  type ShopIntegrationTicket,
  type ShopIntegrationTicketSummary,
} from '@/services/apiAccess'

type TabId = 'overview' | 'settings' | 'webhooks' | 'customers' | 'tickets' | 'docs' | 'audit'

const tabs: Array<{ id: TabId; label: string; icon: IconName }> = [
  { id: 'overview', label: 'Overview', icon: 'home' },
  { id: 'settings', label: 'Keys, IP Whitelist & Webhook', icon: 'shield' },
  { id: 'webhooks', label: 'Deliveries & Retries', icon: 'refresh' },
  { id: 'customers', label: 'Customers', icon: 'users' },
  { id: 'tickets', label: 'Tickets', icon: 'ticket' },
  { id: 'docs', label: 'Docs & Initiate Attempts', icon: 'code' },
  { id: 'audit', label: 'Audit', icon: 'report' },
]

const activeTab = ref<TabId>('overview')
const loading = ref(false)
const view = ref<ShopApiAccessView | null>(null)
const detectedIp = ref('')
const feedback = ref<{ type: 'ok' | 'error'; text: string } | null>(null)

const ipDraft = ref<string[]>([])
const newIpInput = ref('')
const savingIps = ref(false)

const showCreateKeyModal = ref(false)
const newKeyLabel = ref('')
const newKeyPassword = ref('')
const createdKey = ref<ShopApiKeyCreated | null>(null)

const webhookUrlInput = ref('')
const savingWebhook = ref(false)
const revealedWebhookSecret = ref('')
const emailInput = ref('')
const lowBalanceInput = ref('')

const deliveryFilter = reactive({ status: '', type: '' })
const deliveries = ref<ShopIntegrationPage<ShopApiWebhookEventView>>({ data: [], page: 1, pageSize: 25, total: 0, hasMore: false })
const deliveryDetail = ref<ShopApiWebhookEventDetail | null>(null)

const custFilter = reactive({ search: '', status: '' })
const customers = ref<ShopIntegrationPage<ShopApiCustomerRow>>({ data: [], page: 1, pageSize: 25, total: 0, hasMore: false })
const customerDetail = ref<ShopIntegrationCustomerDetail | null>(null)

const ticketFilter = reactive({ status: '', from: '', to: '', apiCustomerId: '', customerLabel: '' })
const tickets = ref<ShopIntegrationPage<ShopIntegrationTicketSummary>>({ data: [], page: 1, pageSize: 25, total: 0, hasMore: false })
const ticketDetail = ref<ShopIntegrationTicket | null>(null)

const audit = ref<ShopIntegrationPage<ShopApiAuditEntryView>>({ data: [], page: 1, pageSize: 25, total: 0, hasMore: false })

const apiOrigin = computed(() => {
  const base = String(import.meta.env.VITE_APP_API_URL || window.location.origin)
  return base.endsWith('/') ? base.slice(0, -1) : base
})

const pg = reactive({
  apiKey: '',
  apiSecret: '',
  token: '',
  method: 'GET' as 'GET' | 'POST' | 'PUT',
  path: '/api/integration/v1/account',
  body: '',
  running: false,
  result: null as { status: number; durationMs: number; data: unknown } | null,
})

const presets = [
  { label: 'GET Account', method: 'GET' as const, path: '/api/integration/v1/account', body: '' },
  { label: 'GET Balance', method: 'GET' as const, path: '/api/integration/v1/balance', body: '' },
  { label: 'GET Draws', method: 'GET' as const, path: '/api/integration/v1/daily-games', body: '' },
  { label: 'GET Bet Types', method: 'GET' as const, path: '/api/integration/v1/bet-types', body: '' },
  {
    label: 'POST Customer',
    method: 'POST' as const,
    path: '/api/integration/v1/customers',
    body: JSON.stringify({ firstName: 'Ada', lastName: 'Obi', email: 'ada.test@example.com', externalReference: 'usr_101' }, null, 2),
  },
  {
    label: 'POST Express Forecast',
    method: 'POST' as const,
    path: '/api/integration/v1/tickets',
    body: JSON.stringify(
      {
        reference: `try-${Date.now()}`,
        customerId: 1,
        dailyGameId: 1,
        type: 'single',
        bets: [{ betTypeId: 2, numbers: [12, 34, 71], stakePerLine: 100, drawSet: 'winning' }],
      },
      null,
      2,
    ),
  },
  {
    label: 'POST Verify Webhook',
    method: 'POST' as const,
    path: '/api/integration/v1/webhooks/verify',
    body: JSON.stringify(
      {
        timestamp: String(Math.floor(Date.now() / 1000)),
        signature: 'v1=replace_with_X-MaxiLotto-Signature',
        body: '{"id":"evt_sample","type":"webhook.test","createdAt":"2026-12-20T20:00:00+01:00","data":{"ok":true}}',
      },
      null,
      2,
    ),
  },
]

const webhookDocLang = ref<'node' | 'python' | 'php' | 'csharp'>('node')
const webhookLangs = [
  { id: 'node' as const, label: 'Node.js' },
  { id: 'python' as const, label: 'Python' },
  { id: 'php' as const, label: 'PHP' },
  { id: 'csharp' as const, label: 'C#' },
]

const webhookSnippets: Record<'node' | 'python' | 'php' | 'csharp', string> = {
  node: `const crypto = require('crypto');

// Capture raw body BEFORE express.json(), e.g. app.post('/webhooks', express.raw({ type: 'application/json' }), ...)
function isValidWebhook(req, webhookSecret) {
  const ts = req.header('X-MaxiLotto-Timestamp') || '';
  const sig = req.header('X-MaxiLotto-Signature') || '';
  const age = Math.abs(Math.floor(Date.now() / 1000) - Number(ts));
  if (!Number.isFinite(age) || age > 300) return false; // reject old/replayed requests

  const rawBody = Buffer.isBuffer(req.body) ? req.body.toString('utf8') : String(req.body);
  const expected = 'v1=' + crypto.createHmac('sha256', webhookSecret).update(\`\${ts}.\${rawBody}\`).digest('hex');
  return expected.length === sig.length && crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(sig));
}`,
  python: `import hmac, hashlib, time

def is_valid_webhook(headers, raw_body: bytes, webhook_secret: str) -> bool:
    ts = headers.get("X-MaxiLotto-Timestamp", "")
    sig = headers.get("X-MaxiLotto-Signature", "")
    if not ts.isdigit() or abs(time.time() - int(ts)) > 300:
        return False
    signed = f"{ts}.".encode("utf-8") + raw_body
    expected = "v1=" + hmac.new(webhook_secret.encode("utf-8"), signed, hashlib.sha256).hexdigest()
    return hmac.compare_digest(expected, sig)`,
  php: `<?php
function isValidWebhook(string $webhookSecret): bool {
    $ts = $_SERVER['HTTP_X_MAXILOTTO_TIMESTAMP'] ?? '';
    $sig = $_SERVER['HTTP_X_MAXILOTTO_SIGNATURE'] ?? '';
    if (!ctype_digit($ts) || abs(time() - (int)$ts) > 300) return false;

    $rawBody = file_get_contents('php://input');
    $expected = 'v1=' . hash_hmac('sha256', $ts . '.' . $rawBody, $webhookSecret);
    return hash_equals($expected, $sig);
}`,
  csharp: `using System.Security.Cryptography;
using System.Text;

static bool IsValidWebhook(string ts, string sig, string rawBody, string webhookSecret)
{
    if (!long.TryParse(ts, out var unix) || Math.Abs(DateTimeOffset.UtcNow.ToUnixTimeSeconds() - unix) > 300)
        return false;
    var mac = HMACSHA256.HashData(Encoding.UTF8.GetBytes(webhookSecret), Encoding.UTF8.GetBytes($"{ts}.{rawBody}"));
    var expected = "v1=" + Convert.ToHexString(mac).ToLowerInvariant();
    return CryptographicOperations.FixedTimeEquals(Encoding.ASCII.GetBytes(expected), Encoding.ASCII.GetBytes(sig));
}`,
}

const activeWebhookSnippet = computed(() => webhookSnippets[webhookDocLang.value])

const copyWebhookSnippet = async () => {
  try {
    await navigator.clipboard.writeText(activeWebhookSnippet.value)
    notify('ok', 'Verification code copied.')
  } catch {
    notify('error', 'Could not copy automatically.')
  }
}

const whTest = reactive({
  secret: '',
  timestamp: '',
  signature: '',
  body: '',
  valid: false,
  result: '',
})

const computeHmacHex = async (secret: string, message: string) => {
  const enc = new TextEncoder()
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const sigBuf = await crypto.subtle.sign('HMAC', key, enc.encode(message))
  return Array.from(new Uint8Array(sigBuf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

const fillSampleWebhookVerify = async () => {
  const ts = String(Math.floor(Date.now() / 1000))
  const secret = revealedWebhookSecret.value || whTest.secret || 'whsec_sample_test_secret'
  const body = JSON.stringify({
    id: 'evt_sample123456',
    type: 'ticket.won',
    createdAt: new Date().toISOString(),
    data: { ticketId: 9001, wonAmount: 24000, paid: true },
  })
  whTest.secret = secret
  whTest.timestamp = ts
  whTest.body = body
  whTest.signature = 'v1=' + (await computeHmacHex(secret, `${ts}.${body}`))
  await runBrowserWebhookCheck()
}

const runBrowserWebhookCheck = async () => {
  const tsNum = Number(whTest.timestamp.trim())
  if (!whTest.secret || !Number.isFinite(tsNum)) {
    whTest.valid = false
    whTest.result = 'Enter your signing secret and Unix timestamp.'
    return
  }
  const age = Math.abs(Math.floor(Date.now() / 1000) - tsNum)
  const expected = 'v1=' + (await computeHmacHex(whTest.secret, `${whTest.timestamp.trim()}.${whTest.body}`))
  const sigMatch = expected.toLowerCase() === whTest.signature.trim().toLowerCase()
  if (!sigMatch) {
    whTest.valid = false
    whTest.result = `Mismatch. Expected ${expected.slice(0, 18)}...`
  } else if (age > 300) {
    whTest.valid = false
    whTest.result = `Signature matches, but timestamp is ${age}s old (> 300s replay limit).`
  } else {
    whTest.valid = true
    whTest.result = `Valid signature (timestamp ${age}s old, within 300s window).`
  }
}

const errMsg = (err: unknown) => {
  const e = err as { response?: { data?: { error?: { message?: string }; message?: string } }; message?: string }
  return e?.response?.data?.error?.message || e?.response?.data?.message || e?.message || 'Request failed.'
}

const notify = (type: 'ok' | 'error', text: string) => {
  feedback.value = { type, text }
}

const loadOverview = async () => {
  loading.value = true
  try {
    const [ov, myIp] = await Promise.all([agencyApiAccess.overview(), agencyApiAccess.myIp().catch(() => '')])
    view.value = ov
    detectedIp.value = myIp
    ipDraft.value = [...(ov.allowedIps ?? [])]
    webhookUrlInput.value = ov.webhookUrl ?? ''
    emailInput.value = ov.notificationEmail ?? ''
    lowBalanceInput.value = ov.lowBalanceAlert != null ? String(ov.lowBalanceAlert) : ''
  } catch (err) {
    notify('error', errMsg(err))
  } finally {
    loading.value = false
  }
}

const switchTab = async (tab: TabId) => {
  activeTab.value = tab
  if (tab === 'webhooks') await loadDeliveries(1)
  else if (tab === 'customers') await loadCustomers(1)
  else if (tab === 'tickets') await loadTickets(1)
  else if (tab === 'audit') await loadAudit(1)
}

const appendIp = () => {
  const val = newIpInput.value.trim()
  if (!val) return
  if (!ipDraft.value.includes(val)) ipDraft.value.push(val)
  newIpInput.value = ''
}

const addMyCurrentIp = async () => {
  const ip = detectedIp.value || (await agencyApiAccess.myIp().catch(() => ''))
  if (!ip) return notify('error', 'Could not detect your current IP address.')
  detectedIp.value = ip
  if (!ipDraft.value.includes(ip)) ipDraft.value.push(ip)
}

const saveAllowedIps = async () => {
  savingIps.value = true
  try {
    view.value = await agencyApiAccess.updateAllowedIps(ipDraft.value)
    ipDraft.value = [...view.value.allowedIps]
    notify('ok', view.value.allowedIps.length ? `Saved ${view.value.allowedIps.length} whitelisted IP(s).` : 'IP whitelist cleared (all IPs permitted).')
  } catch (err) {
    notify('error', errMsg(err))
  } finally {
    savingIps.value = false
  }
}

const quickWhitelistAndSave = async () => {
  await addMyCurrentIp()
  await saveAllowedIps()
}

const ipMatchesLikely = (ip: string, list: string[]) => list.some((entry) => entry === ip || entry.startsWith(`${ip.split('.').slice(0, 3).join('.')}.`))

const submitCreateKey = async () => {
  try {
    createdKey.value = await agencyApiAccess.createKey(newKeyLabel.value, newKeyPassword.value)
    showCreateKeyModal.value = false
    newKeyLabel.value = ''
    newKeyPassword.value = ''
    await loadOverview()
    notify('ok', 'New API key created.')
  } catch (err) {
    notify('error', errMsg(err))
  }
}

const revokeKey = async (keyId: string) => {
  if (!window.confirm(`Revoke API key ${keyId}? Calls using it will stop immediately.`)) return
  try {
    view.value = await agencyApiAccess.revokeKey(keyId, 'Revoked in AgencyWeb')
    notify('ok', `API key ${keyId} revoked.`)
  } catch (err) {
    notify('error', errMsg(err))
  }
}

const saveWebhook = async () => {
  savingWebhook.value = true
  try {
    const res = await agencyApiAccess.setWebhook(webhookUrlInput.value.trim() || null)
    view.value = res.view
    revealedWebhookSecret.value = res.secret?.secret ?? ''
    notify('ok', 'Webhook URL saved.')
  } catch (err) {
    notify('error', errMsg(err))
  } finally {
    savingWebhook.value = false
  }
}

const rotateWebhookSecret = async () => {
  if (!window.confirm('Rotate your webhook signing secret? Update your server with the new secret right away.')) return
  try {
    const res = await agencyApiAccess.rotateWebhookSecret()
    revealedWebhookSecret.value = res.secret
    await loadOverview()
    notify('ok', 'Webhook secret rotated.')
  } catch (err) {
    notify('error', errMsg(err))
  }
}

const sendTestWebhook = async () => {
  try {
    const res = await agencyApiAccess.testWebhook()
    notify('ok', `Test webhook queued (Event ID: ${res.eventId}).`)
    if (activeTab.value === 'webhooks') await loadDeliveries(1)
  } catch (err) {
    notify('error', errMsg(err))
  }
}

const saveEmail = async () => {
  try {
    view.value = await agencyApiAccess.setEmail(emailInput.value.trim() || null)
    notify('ok', 'Notification email saved.')
  } catch (err) {
    notify('error', errMsg(err))
  }
}

const saveLowBalance = async () => {
  try {
    const val = lowBalanceInput.value.trim() === '' ? null : Number(lowBalanceInput.value)
    view.value = await agencyApiAccess.setLowBalanceAlert(val)
    notify('ok', 'Low-balance alert updated.')
  } catch (err) {
    notify('error', errMsg(err))
  }
}

const loadDeliveries = async (page: number) => {
  try {
    deliveries.value = await agencyApiAccess.listDeliveries({ ...deliveryFilter, page, pageSize: 25 })
  } catch (err) {
    notify('error', errMsg(err))
  }
}

const inspectDelivery = async (id: string) => {
  try {
    deliveryDetail.value = await agencyApiAccess.getDelivery(id)
  } catch (err) {
    notify('error', errMsg(err))
  }
}

const resendOne = async (id: string) => {
  try {
    await agencyApiAccess.resendDelivery(id)
    await loadDeliveries(deliveries.value.page || 1)
    notify('ok', 'Webhook delivery re-queued.')
  } catch (err) {
    notify('error', errMsg(err))
  }
}

const resendAllFailed = async () => {
  try {
    const res = await agencyApiAccess.resendFailed()
    await loadDeliveries(1)
    notify('ok', `Re-queued ${res.queued} failed webhook event(s).`)
  } catch (err) {
    notify('error', errMsg(err))
  }
}

const loadCustomers = async (page: number) => {
  try {
    customers.value = await agencyApiAccess.listCustomers({ ...custFilter, page, pageSize: 25 })
  } catch (err) {
    notify('error', errMsg(err))
  }
}

const toggleCustomerBlock = async (c: ShopApiCustomerRow) => {
  try {
    if (c.status === 'active') await agencyApiAccess.blockCustomer(c.id, 'Blocked from AgencyWeb')
    else await agencyApiAccess.unblockCustomer(c.id, 'Unblocked from AgencyWeb')
    await loadCustomers(customers.value.page || 1)
  } catch (err) {
    notify('error', errMsg(err))
  }
}

const downloadCustomersCsv = async () => {
  try {
    const blob = await agencyApiAccess.exportCustomersCsv({ ...custFilter })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'api-customers.csv'
    a.click()
    URL.revokeObjectURL(url)
  } catch (err) {
    notify('error', errMsg(err))
  }
}

const loadTickets = async (page: number) => {
  try {
    const parsedId = Number(ticketFilter.apiCustomerId)
    tickets.value = await agencyApiAccess.listTickets({
      status: ticketFilter.status || undefined,
      from: ticketFilter.from || undefined,
      to: ticketFilter.to || undefined,
      apiCustomerId: Number.isInteger(parsedId) && parsedId > 0 ? parsedId : undefined,
      page,
      pageSize: 25,
    })
  } catch (err) {
    notify('error', errMsg(err))
  }
}

const inspectCustomer = async (id: number) => {
  try {
    customerDetail.value = await agencyApiAccess.getCustomer(id)
  } catch (err) {
    notify('error', errMsg(err))
  }
}

const trackCustomerTickets = async (c: ShopApiCustomerRow) => {
  ticketFilter.apiCustomerId = String(c.id)
  ticketFilter.customerLabel = `${c.firstName} ${c.lastName} (#${c.id})${c.externalReference ? ` · ${c.externalReference}` : ''}`
  activeTab.value = 'tickets'
  await loadTickets(1)
}

const trackCustomerBySummary = async (c: NonNullable<ShopIntegrationTicketSummary['customer']>) => {
  ticketFilter.apiCustomerId = String(c.id)
  ticketFilter.customerLabel = `${c.name || 'Customer'} (#${c.id})${c.externalReference ? ` · ${c.externalReference}` : ''}`
  await loadTickets(1)
}

const clearTrackedCustomer = async () => {
  ticketFilter.apiCustomerId = ''
  ticketFilter.customerLabel = ''
  await loadTickets(1)
}

const inspectTicket = async (ticketId: number) => {
  try {
    ticketDetail.value = await agencyApiAccess.getTicket(ticketId)
  } catch (err) {
    notify('error', errMsg(err))
  }
}

const loadAudit = async (page: number) => {
  try {
    audit.value = await agencyApiAccess.listAudit({ page, pageSize: 25 })
  } catch (err) {
    notify('error', errMsg(err))
  }
}

const useCreatedKeyInPlayground = () => {
  if (!createdKey.value) return
  pg.apiKey = createdKey.value.keyId
  pg.apiSecret = createdKey.value.secret
  activeTab.value = 'docs'
}

const applyPreset = (p: (typeof presets)[number]) => {
  pg.method = p.method
  pg.path = p.path
  pg.body = p.method === 'POST' && p.path.endsWith('/tickets') ? p.body.replace(/try-\d+/, `try-${Date.now()}`) : p.body
}

const playgroundLogin = async () => {
  pg.running = true
  try {
    const res = await agencyApiAccess.runPlaygroundAttempt({
      method: 'POST',
      path: '/api/integration/v1/login',
      body: { apiKey: pg.apiKey.trim(), apiSecret: pg.apiSecret },
    })
    pg.result = res
    const d = res.data as { accessToken?: string }
    if (res.status >= 200 && res.status < 300 && d?.accessToken) {
      pg.token = d.accessToken
      notify('ok', 'Authenticated! Bearer token loaded for playground calls.')
    }
  } finally {
    pg.running = false
  }
}

const runAttempt = async () => {
  pg.running = true
  try {
    let parsed: unknown = undefined
    if (pg.method !== 'GET' && pg.body.trim()) {
      try {
        parsed = JSON.parse(pg.body)
      } catch {
        notify('error', 'Request body is not valid JSON.')
        return
      }
    }
    pg.result = await agencyApiAccess.runPlaygroundAttempt({
      method: pg.method,
      path: pg.path.trim(),
      token: pg.token,
      body: parsed,
    })
  } finally {
    pg.running = false
  }
}

const formatJson = (v: unknown) => {
  try {
    return JSON.stringify(v, null, 2)
  } catch {
    return String(v)
  }
}

const money = (n: number) => `₦${Number(n || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
const fmtDate = (iso?: string | null) => (iso ? new Date(iso).toLocaleString() : '—')

const statusLabel = (s: string) => (s === 'active' ? 'Active' : s === 'inactive' ? 'Disabled' : 'Not enabled')
const statusClass = (s: string) =>
  s === 'active'
    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
    : s === 'inactive'
      ? 'bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300'
      : 'bg-gray-100 text-gray-600 dark:bg-navy-700 dark:text-navy-300'

const deliveryStatusClass = (s: string) =>
  s === 'delivered'
    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
    : s === 'failed'
      ? 'bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300'
      : 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300'

onMounted(loadOverview)
</script>
