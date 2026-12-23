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
        </div>
        <p class="mt-0.5 text-sm text-navy-400">
          Connect your own website or app to MaxiLotto: keys, webhooks, your API customers and tickets, and the full documentation.
        </p>
      </div>

      <button
        type="button"
        class="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-sm font-semibold text-navy-600 transition hover:bg-gray-50 dark:border-navy-600 dark:bg-navy-800 dark:text-navy-200 dark:hover:bg-navy-700"
        :disabled="loading"
        @click="refreshAll"
      >
        <AppIcon name="refresh" class="size-4" :class="{ 'animate-spin': loading }" />
        Refresh
      </button>
    </div>

    <!-- Not switched on / switched off -->
    <div
      v-if="view && view.status !== 'active'"
      class="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200"
    >
      <AppIcon name="warning" class="mt-0.5 size-5 shrink-0 text-amber-600 dark:text-amber-400" />
      <div>
        <p class="font-semibold">
          {{ view.status === 'none' ? 'API access is not switched on for your agency' : 'MaxiLotto has switched your API access off' }}
        </p>
        <p class="mt-0.5 opacity-90">
          <template v-if="view.status === 'none'">Ask your MaxiLotto account manager to switch it on.</template>
          <template v-else>
            {{ view.deactivatedReason ? `Reason: ${agencyWords(view.deactivatedReason)}. ` : '' }}API calls are refused until it is switched on again. Your
            customers, tickets, deliveries and history stay readable here.
          </template>
        </p>
      </div>
    </div>

    <!-- Feedback -->
    <div
      v-if="feedback"
      role="status"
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
    <div role="tablist" class="flex gap-1 overflow-x-auto rounded-2xl border border-gray-100 bg-white p-1.5 shadow-sm dark:border-navy-700 dark:bg-navy-800">
      <button
        v-for="t in tabs"
        :key="t.id"
        type="button"
        role="tab"
        :aria-selected="activeTab === t.id"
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
        <span v-if="t.id === 'webhooks' && failedEvents > 0" class="rounded-full bg-red-500 px-1.5 text-[10px] font-bold text-white">{{ failedEvents }}</span>
      </button>
    </div>

    <div v-if="loading && !view" class="rounded-2xl border border-gray-100 bg-white p-8 text-center text-sm text-navy-400 dark:border-navy-700 dark:bg-navy-800">
      Loading your API workspace…
    </div>

    <div v-else-if="!view" class="rounded-2xl border border-gray-100 bg-white p-8 text-center text-sm text-navy-400 dark:border-navy-700 dark:bg-navy-800">
      Your API details could not be loaded.
      <button type="button" class="ml-1 font-semibold text-brand-600 underline dark:text-brand-300" @click="refreshAll">Try again</button>
    </div>

    <!-- ======================== OVERVIEW ======================== -->
    <div v-else-if="activeTab === 'overview'" class="space-y-5">
      <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div class="card-box">
          <p class="eyebrow">Agency wallet</p>
          <p class="mt-2 text-2xl font-bold text-navy-700 dark:text-white">{{ money(view.money?.balance ?? 0) }}</p>
          <p class="mt-1 text-xs text-navy-400">Available to play: {{ money(view.money?.availableToPlay ?? 0) }}</p>
        </div>
        <div class="card-box">
          <p class="eyebrow">Credit limit</p>
          <p class="mt-2 text-2xl font-bold text-navy-700 dark:text-white">{{ money(view.money?.creditLimit ?? 0) }}</p>
          <p class="mt-1 text-xs" :class="view.money?.overCreditLimit ? 'font-semibold text-red-500' : 'text-navy-400'">Used: {{ money(view.money?.creditUsed ?? 0) }}</p>
        </div>
        <div class="card-box">
          <p class="eyebrow">Staked through the API today</p>
          <p class="mt-2 text-2xl font-bold text-navy-700 dark:text-white">{{ money(view.money?.stakedToday ?? 0) }}</p>
          <p class="mt-1 text-xs text-emerald-600 dark:text-emerald-400">Commission: {{ money(view.money?.commissionToday ?? 0) }}</p>
        </div>
        <div class="card-box">
          <p class="eyebrow">This month</p>
          <p class="mt-2 text-2xl font-bold text-navy-700 dark:text-white">{{ money(view.money?.stakedThisMonth ?? 0) }}</p>
          <p class="mt-1 text-xs text-navy-400">
            Won {{ money(view.money?.wonThisMonth ?? 0) }} · commission {{ money(view.money?.commissionThisMonth ?? 0) }}
          </p>
        </div>
      </div>

      <div class="grid gap-5 lg:grid-cols-3">
        <!-- Getting started -->
        <div class="card-box lg:col-span-2">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h2 class="text-base font-bold text-navy-700 dark:text-white">Getting started</h2>
            <span class="text-xs font-semibold text-navy-400">{{ setupDone }} of {{ setupSteps.length }} done</span>
          </div>
          <div class="mt-2 h-1.5 overflow-hidden rounded-full bg-gray-100 dark:bg-navy-700">
            <div class="h-full rounded-full bg-emerald-500 transition-all" :style="{ width: `${(setupDone / setupSteps.length) * 100}%` }"></div>
          </div>
          <ul class="mt-4 divide-y divide-gray-100 dark:divide-navy-700">
            <li v-for="s in setupSteps" :key="s.text" class="flex items-center gap-3 py-2.5">
              <span
                class="flex size-6 shrink-0 items-center justify-center rounded-full"
                :class="s.done ? 'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300' : 'bg-gray-100 text-navy-300 dark:bg-navy-700'"
              >
                <AppIcon :name="s.done ? 'check' : 'clock'" class="size-3.5" />
              </span>
              <div class="min-w-0 flex-1">
                <p class="text-sm font-semibold" :class="s.done ? 'text-navy-700 dark:text-white' : 'text-navy-600 dark:text-navy-200'">
                  {{ s.text }}<span v-if="s.optional" class="ml-1 text-xs font-normal text-navy-400">(recommended)</span>
                </p>
                <p class="text-xs text-navy-400">{{ s.hint }}</p>
              </div>
              <button
                v-if="!s.done && s.tab"
                type="button"
                class="shrink-0 rounded-lg bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-700 hover:bg-brand-100 dark:bg-brand-500/20 dark:text-brand-300"
                @click="switchTab(s.tab)"
              >
                {{ s.action }}
              </button>
            </li>
          </ul>
        </div>

        <!-- Webhook health -->
        <div class="card-box">
          <h2 class="text-base font-bold text-navy-700 dark:text-white">Webhooks</h2>
          <dl class="mt-3 space-y-2.5 text-sm">
            <div>
              <dt class="text-xs text-navy-400">Address</dt>
              <dd class="break-all font-mono text-xs font-semibold text-navy-700 dark:text-white">{{ view.webhookUrl || 'Not set' }}</dd>
            </div>
            <div class="flex justify-between">
              <dt class="text-navy-400">Health</dt>
              <dd class="font-semibold" :class="webhookHealth.cls">{{ webhookHealth.text }}</dd>
            </div>
            <div class="flex justify-between">
              <dt class="text-navy-400">Failed events (30 days)</dt>
              <dd class="font-semibold" :class="failedEvents > 0 ? 'text-red-600 dark:text-red-400' : 'text-navy-700 dark:text-white'">{{ failedEvents }}</dd>
            </div>
            <div class="flex justify-between">
              <dt class="text-navy-400">Events you receive</dt>
              <dd class="font-semibold text-navy-700 dark:text-white">{{ receivedEvents.length }} of {{ API_EVENTS.length }}</dd>
            </div>
            <div class="flex justify-between">
              <dt class="text-navy-400">Notices go to</dt>
              <dd class="truncate pl-3 font-semibold text-navy-700 dark:text-white">{{ view.noticesGoTo }}</dd>
            </div>
          </dl>
          <div class="mt-4 flex flex-wrap gap-2">
            <button type="button" class="rounded-xl bg-brand-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-600" @click="switchTab('webhooks')">
              See deliveries
            </button>
            <button
              type="button"
              class="rounded-xl border border-gray-200 px-3 py-1.5 text-xs font-semibold text-navy-600 hover:bg-gray-50 disabled:opacity-50 dark:border-navy-600 dark:text-navy-200 dark:hover:bg-navy-700"
              :disabled="!view.webhookUrl || view.status !== 'active'"
              @click="sendTestWebhook"
            >
              Send a test event
            </button>
          </div>
        </div>
      </div>

      <div class="grid gap-5 lg:grid-cols-2">
        <div class="card-box">
          <h2 class="text-base font-bold text-navy-700 dark:text-white">Your agency and terms</h2>
          <dl class="mt-3 divide-y divide-gray-100 text-sm dark:divide-navy-700">
            <div class="flex justify-between gap-3 py-2.5">
              <dt class="text-navy-400">Agency</dt>
              <dd class="text-right font-semibold text-navy-700 dark:text-white">{{ view.shopName }} ({{ view.shopCode }})</dd>
            </div>
            <div class="flex justify-between gap-3 py-2.5">
              <dt class="text-navy-400">Principal agent</dt>
              <dd class="text-right font-mono text-navy-700 dark:text-white">{{ view.principalAgentUsername }}</dd>
            </div>
            <div class="flex justify-between gap-3 py-2.5">
              <dt class="text-navy-400">API terminal</dt>
              <dd class="text-right font-mono text-navy-700 dark:text-white">{{ view.apiTerminalSerial || 'Made with your first ticket' }}</dd>
            </div>
            <div class="flex justify-between gap-3 py-2.5">
              <dt class="text-navy-400">Commission</dt>
              <dd class="text-right font-semibold text-emerald-600 dark:text-emerald-400">
                {{ view.commissions.lotto590Percent }}% on 5/90 · {{ view.commissions.accumulatorPercent }}% on accumulators
              </dd>
            </div>
            <div v-if="view.virtualAccount?.accountNumber" class="flex justify-between gap-3 py-2.5">
              <dt class="text-navy-400">Fund your wallet at</dt>
              <dd class="text-right font-mono font-semibold text-navy-700 dark:text-white">{{ view.virtualAccount.bank }} · {{ view.virtualAccount.accountNumber }}</dd>
            </div>
            <div v-if="view.activatedAt" class="flex justify-between gap-3 py-2.5">
              <dt class="text-navy-400">Switched on</dt>
              <dd class="text-right text-navy-700 dark:text-white">{{ fmtDate(view.activatedAt) }}</dd>
            </div>
          </dl>
        </div>

        <div class="card-box">
          <h2 class="text-base font-bold text-navy-700 dark:text-white">What MaxiLotto allows you</h2>
          <div class="mt-3 grid grid-cols-2 gap-2.5 text-sm">
            <div v-for="p in allowances" :key="p.label" class="rounded-xl bg-gray-50 p-3 dark:bg-navy-700/60">
              <p class="text-xs text-navy-400">{{ p.label }}</p>
              <p class="mt-1 font-semibold" :class="p.on ? 'text-navy-700 dark:text-white' : 'text-navy-400'">{{ p.value }}</p>
            </div>
          </div>
          <p class="mt-3 text-xs text-navy-400">To change any of these, ask your MaxiLotto account manager.</p>
        </div>
      </div>
    </div>

    <!-- ======================== KEYS & WEBHOOK ======================== -->
    <div v-else-if="activeTab === 'settings'" class="space-y-6">
      <!-- API keys -->
      <div class="card-box">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 class="text-base font-bold text-navy-700 dark:text-white">API keys</h2>
            <p class="mt-0.5 text-sm text-navy-400">
              Your server logs in with a key and its secret. Up to {{ view.maxKeys }} active keys; the secret is shown only once, when the key is made.
            </p>
          </div>
          <button
            type="button"
            class="inline-flex items-center gap-1.5 rounded-xl bg-brand-500 px-3.5 py-2 text-sm font-semibold text-white hover:bg-brand-600 disabled:opacity-50"
            :disabled="view.status !== 'active' || activeKeys >= view.maxKeys"
            @click="openKeyModal"
          >
            <AppIcon name="key" class="size-4" />
            New API key
          </button>
        </div>

        <div v-if="createdKey" class="mt-4 rounded-xl border border-emerald-300 bg-emerald-50 p-4 dark:border-emerald-500/40 dark:bg-emerald-500/10">
          <div class="flex items-center justify-between gap-2">
            <p class="text-sm font-bold text-emerald-800 dark:text-emerald-200">Copy the secret now: it cannot be shown again</p>
            <button type="button" class="text-xs font-semibold text-emerald-700 underline" @click="createdKey = null">Hide</button>
          </div>
          <div class="mt-3 grid gap-2 sm:grid-cols-2">
            <div class="flex items-center justify-between gap-2 rounded-lg bg-white p-2.5 font-mono text-xs dark:bg-navy-900">
              <span><span class="text-navy-400">apiKey</span> <span class="select-all font-semibold text-navy-800 dark:text-white">{{ createdKey.keyId }}</span></span>
              <button type="button" class="font-sans font-semibold text-brand-600" @click="copy(createdKey.keyId)">Copy</button>
            </div>
            <div class="flex items-center justify-between gap-2 rounded-lg bg-white p-2.5 font-mono text-xs dark:bg-navy-900">
              <span class="break-all"><span class="text-navy-400">apiSecret</span> <span class="select-all font-semibold text-navy-800 dark:text-white">{{ createdKey.secret }}</span></span>
              <button type="button" class="font-sans font-semibold text-brand-600" @click="copy(createdKey.secret)">Copy</button>
            </div>
          </div>
          <button type="button" class="mt-2.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700" @click="useCreatedKeyInConsole">
            Try it in the console
          </button>
        </div>

        <div class="mt-4 overflow-x-auto">
          <table class="w-full text-left text-sm">
            <thead>
              <tr class="border-b border-gray-100 text-xs uppercase text-navy-400 dark:border-navy-700">
                <th class="py-2 pr-4">Label</th>
                <th class="py-2 pr-4">Key</th>
                <th class="py-2 pr-4">Made</th>
                <th class="py-2 pr-4">Last used</th>
                <th class="py-2 pr-4">Status</th>
                <th class="py-2 text-right"><span class="sr-only">Action</span></th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-100 dark:divide-navy-700">
              <tr v-for="k in view.keys" :key="k.keyId">
                <td class="py-3 pr-4 font-semibold text-navy-700 dark:text-white">{{ k.label }}</td>
                <td class="py-3 pr-4 font-mono text-xs text-navy-600 dark:text-navy-200">{{ k.keyId }} <span class="text-navy-400">(secret …{{ k.secretHint }})</span></td>
                <td class="py-3 pr-4 text-xs text-navy-400">{{ fmtDate(k.createdAt) }}</td>
                <td class="py-3 pr-4 text-xs text-navy-400">{{ k.lastUsedAt ? `${fmtDate(k.lastUsedAt)}${k.lastUsedIp ? ` from ${k.lastUsedIp}` : ''}` : 'Never' }}</td>
                <td class="py-3 pr-4">
                  <span
                    class="rounded-full px-2 py-0.5 text-xs font-semibold"
                    :class="k.active ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300' : 'bg-gray-100 text-gray-500 dark:bg-navy-700 dark:text-navy-300'"
                  >
                    {{ k.active ? 'Active' : `Revoked${k.revokedAt ? ` ${fmtDay(k.revokedAt)}` : ''}` }}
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
                <td colspan="6" class="py-6 text-center text-sm text-navy-400">No API keys yet.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- IP whitelist -->
      <div class="card-box">
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 class="text-base font-bold text-navy-700 dark:text-white">IP whitelist</h2>
            <p class="mt-0.5 text-sm text-navy-400">
              Only these addresses may call the API. Single addresses or ranges, e.g. <code class="font-mono">102.89.10.25</code> or
              <code class="font-mono">102.89.10.0/24</code> (up to {{ view.maxAllowedIps }}). Empty means any address may call.
            </p>
          </div>
          <button
            type="button"
            class="inline-flex items-center gap-1.5 rounded-xl border border-brand-200 bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-700 hover:bg-brand-100 dark:border-brand-500/30 dark:bg-brand-500/15 dark:text-brand-300"
            @click="addMyCurrentIp"
          >
            <AppIcon name="globe" class="size-4" />
            Add this computer's address{{ detectedIp ? ` (${detectedIp})` : '' }}
          </button>
        </div>

        <div class="mt-4 flex flex-wrap gap-2">
          <input
            v-model="newIpInput"
            type="text"
            aria-label="IP address or range"
            placeholder="e.g. 197.210.55.12 or 197.210.55.0/24"
            class="field min-w-[260px] flex-1 font-mono"
            @keydown.enter.prevent="appendIp"
          />
          <button type="button" class="btn-line" @click="appendIp">Add</button>
          <button type="button" class="btn-main" :disabled="savingIps || !ipsChanged" @click="saveAllowedIps">
            {{ savingIps ? 'Saving…' : 'Save whitelist' }}
          </button>
        </div>

        <div v-if="ipDraft.length" class="mt-3 flex flex-wrap gap-2">
          <span
            v-for="(ip, idx) in ipDraft"
            :key="ip"
            class="inline-flex items-center gap-2 rounded-lg bg-navy-50 px-3 py-1.5 font-mono text-xs font-semibold text-navy-700 dark:bg-navy-700 dark:text-navy-100"
          >
            {{ ip }}
            <button type="button" class="text-navy-400 hover:text-red-500" :aria-label="`Remove ${ip}`" @click="ipDraft.splice(idx, 1)">×</button>
          </span>
        </div>
        <p v-else class="mt-3 text-xs text-navy-400">No addresses: any address may call the API.</p>
        <p v-if="ipsChanged" class="mt-2 text-xs font-semibold text-amber-600 dark:text-amber-400">Not saved yet.</p>
      </div>

      <div class="grid gap-5 lg:grid-cols-2">
        <!-- Webhook -->
        <div class="card-box">
          <h2 class="text-base font-bold text-navy-700 dark:text-white">Webhook</h2>
          <p class="mt-0.5 text-sm text-navy-400">
            MaxiLotto POSTs events to this <code class="font-mono">https://</code> address, signed with your signing secret.
          </p>

          <label for="webhook-url" class="mt-4 block text-xs font-semibold text-navy-500">Webhook address</label>
          <div class="mt-1 flex gap-2">
            <input id="webhook-url" v-model="webhookUrlInput" type="url" placeholder="https://api.yourcompany.com/maxilotto/webhook" class="field flex-1" />
            <button type="button" class="btn-main" :disabled="savingWebhook || webhookUrlInput.trim() === (view.webhookUrl ?? '')" @click="saveWebhook">
              {{ savingWebhook ? 'Saving…' : 'Save' }}
            </button>
          </div>
          <p class="mt-1 text-xs text-navy-400">Leave it empty and save to stop webhooks.</p>

          <div class="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-gray-50 p-3 text-xs dark:bg-navy-700/60">
            <span>
              Signing secret:
              <strong class="font-mono text-navy-700 dark:text-white">{{ view.webhookSecretHint || 'made when you save an address' }}</strong>
            </span>
            <div class="flex gap-2">
              <button
                type="button"
                class="rounded-lg border border-gray-200 bg-white px-2.5 py-1 font-semibold text-navy-600 hover:bg-gray-50 disabled:opacity-50 dark:border-navy-600 dark:bg-navy-800 dark:text-navy-200"
                :disabled="!view.webhookUrl || view.status !== 'active'"
                @click="rotateWebhookSecret"
              >
                New secret
              </button>
              <button
                type="button"
                class="rounded-lg bg-brand-50 px-2.5 py-1 font-semibold text-brand-700 hover:bg-brand-100 disabled:opacity-50 dark:bg-brand-500/20 dark:text-brand-300"
                :disabled="!view.webhookUrl || view.status !== 'active'"
                @click="sendTestWebhook"
              >
                Send a test event
              </button>
            </div>
          </div>

          <div v-if="revealedWebhookSecret" class="mt-3 rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-xs text-emerald-900 dark:border-emerald-500/40 dark:bg-emerald-500/10 dark:text-emerald-200">
            <p class="font-semibold">Your signing secret (copy it now, it is shown once):</p>
            <div class="mt-1 flex items-center justify-between gap-2">
              <strong class="select-all break-all font-mono">{{ revealedWebhookSecret }}</strong>
              <button type="button" class="shrink-0 font-semibold underline" @click="copy(revealedWebhookSecret)">Copy</button>
            </div>
          </div>

          <div class="mt-4 border-t border-gray-100 pt-3 dark:border-navy-700">
            <div class="flex items-center justify-between">
              <p class="text-sm font-semibold text-navy-700 dark:text-white">Events you receive</p>
              <button type="button" class="text-xs font-semibold text-brand-600 hover:underline dark:text-brand-300" @click="switchTab('docs')">What each one means</button>
            </div>
            <div class="mt-2 flex flex-wrap gap-1.5">
              <span
                v-for="ev in API_EVENTS"
                :key="ev.type"
                class="rounded-md px-2 py-0.5 font-mono text-[11px]"
                :class="eventOn(ev.type) ? 'bg-emerald-50 font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300' : 'bg-gray-50 text-navy-300 line-through dark:bg-navy-900/60 dark:text-navy-500'"
                :title="`${ev.label}${eventOn(ev.type) ? '' : ' (off)'}`"
              >
                {{ ev.type }}
              </span>
            </div>
            <p class="mt-2 text-xs text-navy-400">MaxiLotto chooses these. To change the list, ask your MaxiLotto account manager.</p>
          </div>
        </div>

        <!-- Notices -->
        <div class="card-box">
          <h2 class="text-base font-bold text-navy-700 dark:text-white">Notices and alerts</h2>
          <p class="mt-0.5 text-sm text-navy-400">Where MaxiLotto writes when webhooks keep failing, keys change or your access changes.</p>

          <label for="notice-email" class="mt-4 block text-xs font-semibold text-navy-500">Technical email</label>
          <div class="mt-1 flex gap-2">
            <input id="notice-email" v-model="emailInput" type="email" :placeholder="view.accountEmail" class="field flex-1" />
            <button type="button" class="btn-line" :disabled="emailInput.trim() === (view.notificationEmail ?? '')" @click="saveEmail">Save</button>
          </div>
          <p class="mt-1 text-xs text-navy-400">
            Notices go to <strong class="text-navy-600 dark:text-navy-200">{{ view.noticesGoTo }}</strong>{{ view.notificationEmail ? '' : ' (your account email, as none is set)' }}.
          </p>

          <label for="low-balance" class="mt-4 block text-xs font-semibold text-navy-500">Low-balance alert (₦)</label>
          <div class="mt-1 flex gap-2">
            <input id="low-balance" v-model="lowBalanceInput" type="number" min="0" placeholder="e.g. 50000 (empty = off)" class="field flex-1" />
            <button type="button" class="btn-line" :disabled="lowBalanceText === (view.lowBalanceAlert != null ? String(view.lowBalanceAlert) : '')" @click="saveLowBalance">Save</button>
          </div>
          <p class="mt-1 text-xs text-navy-400">
            When your available-to-play amount falls below this, you get <code class="font-mono">wallet.low_balance</code>{{ eventOn('wallet.low_balance') ? '' : ' (switched off for you by MaxiLotto)' }} and an email, so you can fund the wallet before tickets fail.
          </p>
        </div>
      </div>
    </div>

    <!-- ======================== DELIVERIES ======================== -->
    <div v-else-if="activeTab === 'webhooks'" class="space-y-4">
      <div class="card-box flex flex-wrap items-center justify-between gap-3 !p-4 text-sm">
        <div class="min-w-0">
          <p class="text-xs text-navy-400">Sent to</p>
          <p class="break-all font-mono text-xs font-semibold text-navy-700 dark:text-white">{{ view.webhookUrl || 'No webhook address yet: events are kept but not sent.' }}</p>
          <p class="mt-1 text-xs" :class="webhookHealth.cls">{{ webhookHealth.text }}</p>
        </div>
        <div class="flex flex-wrap gap-2">
          <button
            type="button"
            class="rounded-xl bg-brand-50 px-3.5 py-2 text-xs font-semibold text-brand-700 hover:bg-brand-100 disabled:opacity-50 dark:bg-brand-500/20 dark:text-brand-300"
            :disabled="!view.webhookUrl || view.status !== 'active'"
            @click="sendTestWebhook"
          >
            Send a test event
          </button>
          <button
            type="button"
            class="rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-semibold text-white hover:bg-amber-600 disabled:opacity-50"
            :disabled="!view.webhookUrl || view.status !== 'active'"
            @click="resendAllFailed"
          >
            Send every failed event again
          </button>
        </div>
      </div>

      <div class="card-box !p-4">
        <div class="flex flex-wrap items-end gap-2">
          <label class="filter-label">
            Status
            <select v-model="deliveryFilter.status" class="field" @change="loadDeliveries(1)">
              <option value="">All</option>
              <option value="delivered">Delivered</option>
              <option value="pending">Waiting</option>
              <option value="retrying">Retrying</option>
              <option value="failed">Failed</option>
            </select>
          </label>
          <label class="filter-label">
            Event
            <select v-model="deliveryFilter.type" class="field" @change="loadDeliveries(1)">
              <option value="">All events</option>
              <option v-for="ev in API_EVENTS" :key="ev.type" :value="ev.type">{{ ev.label }}</option>
            </select>
          </label>
          <label class="filter-label">
            Customer id
            <input v-model="deliveryFilter.apiCustomerId" type="text" inputmode="numeric" class="field w-28" @keydown.enter="loadDeliveries(1)" />
          </label>
          <label class="filter-label">
            From
            <input v-model="deliveryFilter.from" type="date" class="field" />
          </label>
          <label class="filter-label">
            To
            <input v-model="deliveryFilter.to" type="date" class="field" />
          </label>
          <button type="button" class="btn-main" @click="loadDeliveries(1)">Show</button>
          <button v-if="deliveryFiltered" type="button" class="text-xs font-semibold text-navy-500 underline" @click="clearDeliveryFilter">Clear</button>
        </div>

        <div class="mt-4 overflow-x-auto">
          <table class="w-full text-left text-sm">
            <thead>
              <tr class="border-b border-gray-100 text-xs uppercase text-navy-400 dark:border-navy-700">
                <th class="py-2 pr-4">Event</th>
                <th class="py-2 pr-4">Made</th>
                <th class="py-2 pr-4">Status</th>
                <th class="py-2 pr-4 text-right">Tries</th>
                <th class="py-2 pr-4">Last answer</th>
                <th class="py-2 text-right"><span class="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-100 dark:divide-navy-700">
              <tr v-for="d in deliveries.data" :key="d.id">
                <td class="py-3 pr-4">
                  <p class="flex items-center gap-1.5 font-semibold text-navy-700 dark:text-white">
                    {{ eventLabel(d.type) }}
                    <span v-if="d.test" class="test-badge" title="A test notification: made-up data, &quot;test&quot;: true in the body">Test</span>
                  </p>
                  <p class="font-mono text-[11px] text-navy-400">
                    {{ d.type }}<span v-if="d.ticketId"> · ticket #{{ d.ticketId }}</span><span v-if="d.customerId"> · customer #{{ d.customerId }}</span>
                  </p>
                </td>
                <td class="whitespace-nowrap py-3 pr-4 text-xs text-navy-500">{{ fmtDate(d.createdAt) }}</td>
                <td class="py-3 pr-4">
                  <span class="rounded-full px-2 py-0.5 text-xs font-semibold" :class="deliveryStatusClass(d.status)">{{ deliveryStatusLabel(d.status) }}</span>
                  <p v-if="d.nextAttemptAt && d.status !== 'delivered' && d.status !== 'failed'" class="mt-0.5 text-[11px] text-navy-400">next try {{ fmtTime(d.nextAttemptAt) }}</p>
                  <p v-if="d.resendCount" class="mt-0.5 text-[11px] text-navy-400">sent again {{ d.resendCount }}×</p>
                </td>
                <td class="py-3 pr-4 text-right text-xs text-navy-600 dark:text-navy-200">{{ d.attempts }}</td>
                <td class="max-w-[220px] truncate py-3 pr-4 text-xs text-navy-500" :title="d.lastError ?? ''">
                  {{ d.lastStatusCode ? `HTTP ${d.lastStatusCode}` : '' }}{{ d.lastStatusCode && d.lastError ? ' · ' : '' }}{{ d.lastError || (d.lastStatusCode ? '' : '—') }}
                </td>
                <td class="whitespace-nowrap py-3 text-right">
                  <button type="button" class="text-xs font-semibold text-brand-600 hover:underline dark:text-brand-300" @click="inspectDelivery(d.id)">Open</button>
                  <button
                    v-if="view.status === 'active' && view.webhookUrl"
                    type="button"
                    class="ml-3 text-xs font-semibold text-navy-600 hover:underline dark:text-navy-200"
                    @click="resendOne(d.id)"
                  >
                    Send again
                  </button>
                </td>
              </tr>
              <tr v-if="!deliveries.data.length">
                <td colspan="6" class="py-8 text-center text-sm text-navy-400">
                  {{ deliveryFiltered ? 'No events match these filters.' : 'No events in the last 30 days.' }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <ApiPager v-bind="pagerProps(deliveries)" noun="events" @go="loadDeliveries" />
      </div>
    </div>

    <!-- ======================== CUSTOMERS ======================== -->
    <div v-else-if="activeTab === 'customers'" class="space-y-4">
      <div class="card-box !p-4">
        <div class="flex flex-wrap items-end justify-between gap-3">
          <div class="flex flex-wrap items-end gap-2">
            <label class="filter-label">
              Search
              <input v-model="custFilter.search" type="text" placeholder="Name, email or your reference" class="field min-w-[240px]" @keydown.enter="loadCustomers(1)" />
            </label>
            <label class="filter-label">
              Status
              <select v-model="custFilter.status" class="field" @change="loadCustomers(1)">
                <option value="">All</option>
                <option value="active">Active</option>
                <option value="blocked">Blocked by MaxiLotto</option>
              </select>
            </label>
            <button type="button" class="btn-main" @click="loadCustomers(1)">Search</button>
          </div>
          <button type="button" class="btn-line" @click="downloadCustomersCsv">Export CSV</button>
        </div>
        <p class="mt-3 text-xs text-navy-400">
          Your customers are recorded by your system through <code class="font-mono">POST /customers</code>. You manage them on your side; MaxiLotto only
          blocks one in rare cases and tells you with <code class="font-mono">customer.blocked</code>.
        </p>

        <div class="mt-4 overflow-x-auto">
          <table class="w-full text-left text-sm">
            <thead>
              <tr class="border-b border-gray-100 text-xs uppercase text-navy-400 dark:border-navy-700">
                <th class="py-2 pr-4">Customer</th>
                <th class="py-2 pr-4">Your reference</th>
                <th class="py-2 pr-4 text-right">Tickets</th>
                <th class="py-2 pr-4 text-right">Staked</th>
                <th class="py-2 pr-4 text-right">Won</th>
                <th class="py-2 pr-4 text-right">Commission</th>
                <th class="py-2 pr-4">Status</th>
                <th class="py-2 text-right"><span class="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-100 dark:divide-navy-700">
              <tr v-for="c in customers.data" :key="c.id">
                <td class="py-3 pr-4">
                  <button type="button" class="text-left font-semibold text-navy-700 hover:text-brand-600 hover:underline dark:text-white dark:hover:text-brand-300" @click="inspectCustomer(c.id)">
                    {{ c.firstName }} {{ c.lastName }} <span class="font-normal text-navy-400">#{{ c.id }}</span>
                  </button>
                  <p class="text-xs text-navy-400">{{ c.email }}</p>
                </td>
                <td class="py-3 pr-4 font-mono text-xs text-navy-500">{{ c.externalReference || '—' }}</td>
                <td class="py-3 pr-4 text-right">{{ c.totals.tickets.toLocaleString() }}</td>
                <td class="py-3 pr-4 text-right font-semibold">{{ money(c.totals.staked) }}</td>
                <td class="py-3 pr-4 text-right font-semibold text-emerald-600 dark:text-emerald-400">{{ money(c.totals.won) }}</td>
                <td class="py-3 pr-4 text-right text-xs">{{ money(c.totals.commission) }}</td>
                <td class="py-3 pr-4">
                  <span
                    class="rounded-full px-2 py-0.5 text-xs font-semibold"
                    :class="c.status === 'active' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300' : 'bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300'"
                    :title="c.status === 'active' ? '' : c.blockedReason ?? ''"
                  >
                    {{ c.status === 'active' ? 'Active' : 'Blocked by MaxiLotto' }}
                  </span>
                </td>
                <td class="whitespace-nowrap py-3 text-right">
                  <button type="button" class="rounded-lg bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-700 hover:bg-brand-100 dark:bg-brand-500/20 dark:text-brand-300" @click="trackCustomerTickets(c)">
                    Tickets
                  </button>
                  <button type="button" class="ml-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold text-navy-600 hover:bg-gray-50 dark:text-navy-200 dark:hover:bg-navy-700" @click="trackCustomerEvents(c.id)">
                    Events
                  </button>
                </td>
              </tr>
              <tr v-if="!customers.data.length">
                <td colspan="8" class="py-8 text-center text-sm text-navy-400">
                  {{ custFilter.search || custFilter.status ? 'No customers match.' : 'No API customers yet. They appear here once your system records them.' }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <ApiPager v-bind="pagerProps(customers)" noun="customers" @go="loadCustomers" />
      </div>
    </div>

    <!-- ======================== TICKETS ======================== -->
    <div v-else-if="activeTab === 'tickets'" class="space-y-4">
      <div class="card-box !p-4">
        <div class="flex flex-wrap items-end justify-between gap-2">
          <div class="flex flex-wrap items-end gap-2">
            <label class="filter-label">
              Customer id
              <input v-model="ticketFilter.apiCustomerId" type="text" inputmode="numeric" class="field w-28" @keydown.enter="loadTickets(1)" />
            </label>
            <label class="filter-label">
              Status
              <select v-model="ticketFilter.status" class="field" @change="loadTickets(1)">
                <option value="">All</option>
                <option value="pending">Waiting for the draw</option>
                <option value="won">Won</option>
                <option value="lost">Lost</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </label>
            <label class="filter-label">
              From
              <input v-model="ticketFilter.from" type="date" class="field" />
            </label>
            <label class="filter-label">
              To
              <input v-model="ticketFilter.to" type="date" class="field" />
            </label>
            <button type="button" class="btn-main" @click="loadTickets(1)">Show</button>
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
          class="mt-3 flex items-center justify-between rounded-xl border border-brand-200 bg-brand-50 px-3.5 py-2 text-xs text-brand-800 dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-brand-200"
        >
          <span>Tickets of <strong>{{ ticketFilter.customerLabel || `customer #${ticketFilter.apiCustomerId}` }}</strong></span>
          <button type="button" class="font-semibold underline" @click="clearTrackedCustomer">Show every API ticket</button>
        </div>

        <div class="mt-4 overflow-x-auto">
          <table class="w-full text-left text-sm">
            <thead>
              <tr class="border-b border-gray-100 text-xs uppercase text-navy-400 dark:border-navy-700">
                <th class="py-2 pr-4">Ticket</th>
                <th class="py-2 pr-4">Draw</th>
                <th class="py-2 pr-4">Customer</th>
                <th class="py-2 pr-4 text-right">Stake</th>
                <th class="py-2 pr-4 text-right">Commission</th>
                <th class="py-2 pr-4 text-right">Won</th>
                <th class="py-2 pr-4">Status</th>
                <th class="py-2 text-right"><span class="sr-only">Details</span></th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-100 dark:divide-navy-700">
              <tr v-for="t in tickets.data" :key="t.ticketId">
                <td class="py-3 pr-4">
                  <p class="font-mono text-xs font-semibold text-navy-700 dark:text-white">#{{ t.ticketId }}</p>
                  <p v-if="t.reference" class="font-mono text-[11px] text-navy-400">{{ t.reference }}</p>
                  <p class="text-[11px] text-navy-400">{{ fmtDate(t.placedAt) }}</p>
                </td>
                <td class="py-3 pr-4 text-xs">{{ t.game }}<span v-if="t.drawDate" class="text-navy-400"> · {{ t.drawDate }}</span><span v-if="t.type === 'accumulator'" class="ml-1 rounded bg-navy-50 px-1 text-[10px] font-semibold uppercase text-navy-500 dark:bg-navy-700 dark:text-navy-200">acc</span></td>
                <td class="py-3 pr-4 text-xs">
                  <button v-if="t.customer" type="button" class="text-left font-semibold text-brand-600 hover:underline dark:text-brand-300" @click="trackCustomerBySummary(t.customer)">
                    {{ t.customer.name || `Customer #${t.customer.id}` }}
                    <span v-if="t.customer.externalReference" class="block font-mono text-[11px] font-normal text-navy-400">{{ t.customer.externalReference }}</span>
                  </button>
                  <span v-else class="text-navy-400">—</span>
                </td>
                <td class="py-3 pr-4 text-right font-semibold">{{ money(t.stake) }}</td>
                <td class="py-3 pr-4 text-right text-xs" :class="t.commissionReversed > 0 ? 'text-navy-400 line-through' : 'text-emerald-600 dark:text-emerald-400'">{{ money(t.commission) }}</td>
                <td class="py-3 pr-4 text-right font-semibold">{{ t.wonAmount > 0 ? money(t.wonAmount) : '—' }}</td>
                <td class="py-3 pr-4">
                  <span class="rounded-full px-2 py-0.5 text-xs font-semibold" :class="ticketStatusClass(t.status)">
                    {{ ticketStatusLabel(t.status) }}{{ t.status === 'won' ? (t.paid ? ' · paid' : ' · not paid yet') : '' }}
                  </span>
                </td>
                <td class="py-3 text-right">
                  <button type="button" class="text-xs font-semibold text-brand-600 hover:underline dark:text-brand-300" @click="inspectTicket(t.ticketId)">Open</button>
                </td>
              </tr>
              <tr v-if="!tickets.data.length">
                <td colspan="8" class="py-8 text-center text-sm text-navy-400">No API tickets for these filters.</td>
              </tr>
            </tbody>
          </table>
        </div>
        <ApiPager v-bind="pagerProps(tickets)" noun="tickets" @go="loadTickets" />
      </div>
    </div>

    <!-- ======================== DOCUMENTATION ======================== -->
    <AgencyApiDocs v-else-if="activeTab === 'docs'" :view="view" @notify="notify" />

    <!-- ======================== TRY IT ======================== -->
    <div v-else-if="activeTab === 'try'" class="space-y-4">
      <div class="inline-flex rounded-xl bg-gray-100 p-1 dark:bg-navy-900" role="tablist" aria-label="What to try">
        <button
          v-for="m in tryModes"
          :key="m.id"
          type="button"
          role="tab"
          :aria-selected="tryMode === m.id"
          class="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-sm font-semibold"
          :class="tryMode === m.id ? 'bg-white text-brand-700 shadow-sm dark:bg-navy-700 dark:text-white' : 'text-navy-500 hover:text-navy-700 dark:text-navy-300'"
          @click="setTryMode(m.id)"
        >
          <AppIcon :name="m.icon" class="size-4" />
          {{ m.label }}
        </button>
      </div>

    <div v-if="tryMode === 'calls'" class="grid gap-5 xl:grid-cols-12">
      <div class="space-y-4 xl:col-span-5">
        <div class="card-box">
          <h2 class="text-base font-bold text-navy-700 dark:text-white">Try the API from here</h2>
          <p class="mt-1 text-sm text-navy-400">
            Calls go from this browser to <code class="break-all font-mono text-xs">{{ apiBase }}</code>, exactly as your server's calls would.
          </p>
          <div class="mt-3 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-200">
            <AppIcon name="alert" class="mt-0.5 size-4 shrink-0" />
            <span>These are real calls. A ticket placed here is charged to your agency wallet and a withdrawal really goes to your bank.</span>
          </div>
          <div
            v-if="view.allowedIps.length && detectedIp && !view.allowedIps.includes(detectedIp)"
            class="mt-3 flex items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200"
          >
            <span>This computer ({{ detectedIp }}) may not be on your IP whitelist, so calls from here can be refused with ip_not_allowed.</span>
            <button type="button" class="shrink-0 font-semibold underline" @click="quickWhitelistAndSave">Add it</button>
          </div>
        </div>

        <div class="card-box">
          <p class="eyebrow">Step 1 · Log in</p>
          <div class="mt-2 grid gap-2">
            <input v-model="pg.apiKey" type="text" aria-label="API key" placeholder="apiKey (mxk_…)" class="field font-mono" />
            <input v-model="pg.apiSecret" type="password" autocomplete="off" aria-label="API secret" placeholder="apiSecret (mxs_…)" class="field font-mono" />
          </div>
          <div class="mt-2 flex flex-wrap items-center gap-2">
            <button type="button" class="btn-main inline-flex items-center gap-1.5" :disabled="pg.running || !pg.apiKey.trim() || !pg.apiSecret" @click="playgroundLogin">
              <AppIcon name="play" class="size-3.5" />
              Log in
            </button>
            <span v-if="pg.token" class="text-xs font-semibold text-emerald-600 dark:text-emerald-400">Logged in: the token is used for the calls below.</span>
          </div>
          <p class="mt-2 text-xs text-navy-400">The secret stays in this page and is forgotten when you leave it.</p>
        </div>

        <div class="card-box">
          <p class="eyebrow">Step 2 · Pick a call</p>
          <div class="mt-2 flex flex-wrap gap-1.5">
            <button
              v-for="preset in presets"
              :key="preset.label"
              type="button"
              class="rounded-lg border px-2.5 py-1 text-xs font-semibold"
              :class="pg.path === preset.path && pg.method === preset.method ? 'border-brand-500 bg-brand-50 text-brand-700 dark:bg-brand-500/20 dark:text-brand-200' : 'border-gray-200 text-navy-600 hover:bg-gray-50 dark:border-navy-600 dark:text-navy-200 dark:hover:bg-navy-700'"
              @click="applyPreset(preset)"
            >
              {{ preset.label }}
            </button>
          </div>
          <p v-if="presetNote" class="mt-2 text-xs text-navy-400">{{ presetNote }}</p>
        </div>
      </div>

      <div class="space-y-4 xl:col-span-7">
        <div class="card-box">
          <p class="eyebrow">Step 3 · Send it</p>
          <div class="mt-2 flex gap-2">
            <select v-model="pg.method" aria-label="Method" class="field w-24 font-mono font-bold">
              <option value="GET">GET</option>
              <option value="POST">POST</option>
            </select>
            <div class="flex min-w-0 flex-1 items-center rounded-xl border border-gray-200 bg-white pl-3 dark:border-navy-600 dark:bg-navy-900">
              <span class="hidden shrink-0 font-mono text-xs text-navy-400 sm:inline">/api/integration/v1</span>
              <input v-model="pg.path" type="text" aria-label="Path" class="min-w-0 flex-1 bg-transparent px-1 py-2 font-mono text-xs text-navy-700 focus:outline-none dark:text-white" />
            </div>
            <button type="button" class="btn-main inline-flex items-center gap-1.5" :disabled="pg.running" @click="runAttempt">
              <AppIcon name="play" class="size-3.5" />
              {{ pg.running ? 'Sending…' : 'Send' }}
            </button>
          </div>

          <div v-if="pg.method === 'POST'" class="mt-3">
            <label for="pg-body" class="text-xs font-semibold text-navy-500">JSON body</label>
            <textarea id="pg-body" v-model="pg.body" rows="10" spellcheck="false" class="field mt-1 w-full font-mono text-xs"></textarea>
          </div>
        </div>

        <div v-if="pg.result" class="rounded-2xl border border-gray-200 bg-navy-900 p-4 text-gray-100 dark:border-navy-700">
          <div class="flex items-center justify-between text-xs">
            <span>
              HTTP
              <strong :class="pg.result.status === 0 ? 'text-red-400' : pg.result.status < 300 ? 'text-emerald-400' : pg.result.status < 500 ? 'text-amber-400' : 'text-red-400'">
                {{ pg.result.status || 'no answer' }}
              </strong>
              <span v-if="resultCode" class="ml-2 font-mono text-amber-300">{{ resultCode }}</span>
            </span>
            <span class="text-gray-400">{{ pg.result.durationMs }} ms</span>
          </div>
          <pre class="mt-2 max-h-[28rem] overflow-auto font-mono text-xs">{{ formatJson(pg.result.data) }}</pre>
        </div>
      </div>
    </div>

    <!-- Webhook tests -->
    <div v-else class="grid gap-5 xl:grid-cols-12">
      <div class="space-y-4 xl:col-span-5">
        <div class="card-box">
          <h2 class="text-base font-bold text-navy-700 dark:text-white">Test your webhook</h2>
          <p class="mt-1 text-sm text-navy-400">
            MaxiLotto posts a test of the event you pick to your webhook address, signed with your secret like every real event. The data is made up
            but has exactly the fields of the real event (ids are 0, references start with <code class="font-mono text-xs">test-</code>).
          </p>
          <div class="mt-3 flex items-start gap-2 rounded-xl border border-violet-200 bg-violet-50 p-3 text-xs text-violet-900 dark:border-violet-500/30 dark:bg-violet-500/10 dark:text-violet-200">
            <AppIcon name="info" class="mt-0.5 size-4 shrink-0" />
            <span>
              How to tell a test: the body has <code class="font-mono font-semibold">"test": true</code> (real events have
              <code class="font-mono">false</code>) and the header <code class="font-mono font-semibold">X-MaxiLotto-Test: true</code> is sent. Nothing changes
              in your wallet, tickets or customers.
            </span>
          </div>

          <div class="mt-3 text-xs">
            <p class="text-navy-400">Sent to</p>
            <p v-if="view.webhookUrl" class="break-all font-mono font-semibold text-navy-700 dark:text-white">{{ view.webhookUrl }}</p>
            <p v-else class="flex flex-wrap items-center gap-2 font-semibold text-amber-700 dark:text-amber-300">
              No webhook address yet.
              <button type="button" class="underline" @click="switchTab('settings')">Set it on Keys &amp; Webhook</button>
            </p>
            <p v-if="view.status !== 'active'" class="mt-1 font-semibold text-red-600 dark:text-red-400">Your API access is not on, so tests cannot be sent.</p>
          </div>

          <label class="mt-4 block text-xs font-semibold text-navy-500">
            Event to test
            <select v-model="whTest.type" class="field mt-1 w-full">
              <optgroup label="Events you receive">
                <option v-for="ev in receivedEvents" :key="ev.type" :value="ev.type">{{ ev.label }} · {{ ev.type }}</option>
              </optgroup>
              <optgroup v-if="notReceivedEvents.length" label="Not switched on for you (you can still test them)">
                <option v-for="ev in notReceivedEvents" :key="ev.type" :value="ev.type">{{ ev.label }} · {{ ev.type }}</option>
              </optgroup>
            </select>
          </label>
          <div v-if="testEventInfo" class="mt-2 rounded-xl bg-gray-50 p-3 text-xs text-navy-500 dark:bg-navy-900/60 dark:text-navy-300">
            <p>{{ testEventInfo.when }}</p>
            <p class="mt-1"><span class="font-semibold text-navy-700 dark:text-white">Your server should:</span> {{ testEventInfo.todo }}</p>
            <p v-if="!eventOn(testEventInfo.type)" class="mt-1 font-semibold text-amber-700 dark:text-amber-300">
              MaxiLotto does not send you this event yet. The test still goes, so you can build its handler first.
            </p>
          </div>

          <div class="mt-3 flex flex-wrap gap-2">
            <button type="button" class="btn-main inline-flex items-center gap-1.5" :disabled="!canTestWebhook || whTest.sending" @click="sendTypedTest">
              <AppIcon name="play" class="size-3.5" />
              {{ whTest.sending ? 'Sending…' : 'Send test' }}
            </button>
            <button type="button" class="btn-line" :disabled="!canTestWebhook || whTest.sending" @click="sendEveryTest">
              Send one of each you receive ({{ receivedEvents.length }})
            </button>
          </div>
        </div>

        <div class="card-box">
          <h2 class="text-base font-bold text-navy-700 dark:text-white">What arrives</h2>
          <pre class="mt-2 whitespace-pre-wrap break-words rounded-xl bg-navy-900 p-3 font-mono text-[11px] leading-relaxed text-gray-100">{{ testRequestPreview }}</pre>
          <p class="mt-3 text-sm font-semibold text-navy-700 dark:text-white">A test is passed when your server:</p>
          <ol class="mt-1 list-decimal space-y-1 pl-5 text-xs text-navy-500 dark:text-navy-300">
            <li>answers any 2xx within 10 seconds (the result shows here as Delivered);</li>
            <li>checks the signature before reading the body (<button type="button" class="font-semibold text-brand-600 underline dark:text-brand-300" @click="switchTab('docs')">how</button>, or the "Check a signature" call under API calls);</li>
            <li>ignores an X-MaxiLotto-Delivery id it has already handled: press "Send again" on a result and the same id comes again;</li>
            <li>sees <code class="font-mono">"test": true</code> and changes nothing on your side.</li>
          </ol>
        </div>
      </div>

      <div class="xl:col-span-7">
        <div class="card-box">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h2 class="text-base font-bold text-navy-700 dark:text-white">Results</h2>
            <div class="flex items-center gap-3 text-xs">
              <span v-if="testsWaiting" class="inline-flex items-center gap-1 text-navy-400">
                <AppIcon name="refresh" class="size-3.5 animate-spin" />
                Waiting for your server…
              </span>
              <button v-if="whTest.runs.length" type="button" class="font-semibold text-navy-500 underline" @click="clearTestRuns">Clear</button>
            </div>
          </div>
          <p v-if="!whTest.runs.length" class="mt-6 pb-6 text-center text-sm text-navy-400">
            Tests you send show here with your server's answer, usually within 10 seconds. Every test is also on the Deliveries tab, marked Test.
          </p>
          <ul v-else class="mt-3 space-y-3">
            <li v-for="run in whTest.runs" :key="run.detail.id" class="rounded-xl border border-gray-100 p-3 dark:border-navy-700">
              <div class="flex flex-wrap items-start justify-between gap-2">
                <div class="min-w-0">
                  <p class="flex flex-wrap items-center gap-1.5 text-sm font-semibold text-navy-700 dark:text-white">
                    {{ eventLabel(run.detail.type) }}
                    <span class="test-badge">Test</span>
                  </p>
                  <p class="break-all font-mono text-[11px] text-navy-400">{{ run.detail.type }} · {{ run.detail.id }}</p>
                </div>
                <div class="text-right">
                  <span class="rounded-full px-2 py-0.5 text-xs font-semibold" :class="deliveryStatusClass(run.detail.status)">{{ deliveryStatusLabel(run.detail.status) }}</span>
                  <p class="mt-0.5 text-[11px] text-navy-400">sent {{ fmtClock(run.sentAt) }}</p>
                </div>
              </div>

              <p class="mt-2 text-xs" :class="testOutcome(run).cls">{{ testOutcome(run).text }}</p>
              <p v-if="lastAttempt(run)?.responseSnippet" class="mt-1 break-all rounded-lg bg-gray-50 px-2 py-1 font-mono text-[11px] text-navy-500 dark:bg-navy-900/60 dark:text-navy-300">
                Your server said: {{ lastAttempt(run)?.responseSnippet }}
              </p>

              <div class="mt-2 flex flex-wrap gap-3 text-xs font-semibold">
                <button type="button" class="text-brand-600 hover:underline dark:text-brand-300" @click="run.showBody = !run.showBody">{{ run.showBody ? 'Hide body' : 'Body sent' }}</button>
                <button v-if="!run.polling" type="button" class="text-navy-600 hover:underline dark:text-navy-200" @click="refreshTestRun(run)">Check again</button>
                <button v-if="!run.polling && canTestWebhook" type="button" class="text-navy-600 hover:underline dark:text-navy-200" @click="resendTestRun(run)">Send again</button>
                <button type="button" class="text-navy-600 hover:underline dark:text-navy-200" @click="inspectDelivery(run.detail.id)">Every try</button>
              </div>
              <div v-if="run.showBody" class="mt-2">
                <div class="flex justify-end">
                  <button type="button" class="text-[11px] font-semibold text-brand-600 hover:underline dark:text-brand-300" @click="copy(run.detail.body)">Copy exactly as sent</button>
                </div>
                <pre class="mt-1 max-h-72 overflow-auto rounded-xl bg-navy-900 p-3 font-mono text-[11px] text-gray-100">{{ prettyBody(run.detail.body) }}</pre>
              </div>
            </li>
          </ul>
        </div>
      </div>
    </div>
    </div>

    <!-- ======================== AUDIT ======================== -->
    <div v-else-if="activeTab === 'audit'" class="card-box !p-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex gap-1">
          <button
            v-for="k in auditKinds"
            :key="k.id"
            type="button"
            class="rounded-lg px-3 py-1.5 text-xs font-semibold"
            :class="auditKind === k.id ? 'bg-brand-500 text-white' : 'bg-gray-100 text-navy-600 hover:bg-gray-200 dark:bg-navy-700 dark:text-navy-200'"
            @click="auditKind = k.id; loadAudit(1)"
          >
            {{ k.label }}
          </button>
        </div>
        <p class="text-xs text-navy-400">Every change to your API set-up, by you or by MaxiLotto.</p>
      </div>
      <div class="mt-3 overflow-x-auto">
        <table class="w-full text-left text-sm">
          <thead>
            <tr class="border-b border-gray-100 text-xs uppercase text-navy-400 dark:border-navy-700">
              <th class="py-2 pr-4">When</th>
              <th class="py-2 pr-4">Who</th>
              <th class="py-2 pr-4">What</th>
              <th class="py-2 pr-4">Details</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-100 dark:divide-navy-700">
            <tr v-for="(a, idx) in audit.data" :key="`${a.at}-${idx}`">
              <td class="whitespace-nowrap py-3 pr-4 text-xs text-navy-500">{{ fmtDate(a.at) }}</td>
              <td class="py-3 pr-4 text-xs">
                <span class="font-semibold text-navy-700 dark:text-white">{{ a.actor }}</span>
                <span class="block text-[11px] text-navy-400">{{ actorLabel(a.actorType) }}</span>
              </td>
              <td class="py-3 pr-4 text-xs font-medium text-navy-600 dark:text-navy-200">{{ agencyWords(a.description) }}</td>
              <td class="py-3 pr-4 text-xs text-navy-500">
                <div v-for="c in a.changes" :key="c.field">{{ c.field }}: {{ c.from ? `${agencyWords(c.from)} → ` : '' }}{{ agencyWords(c.to) ?? '—' }}</div>
                <div v-if="a.note" class="italic text-navy-400">{{ agencyWords(a.note) }}</div>
              </td>
            </tr>
            <tr v-if="!audit.data.length">
              <td colspan="4" class="py-8 text-center text-sm text-navy-400">Nothing recorded yet.</td>
            </tr>
          </tbody>
        </table>
      </div>
      <ApiPager v-bind="pagerProps(audit)" noun="entries" @go="loadAudit" />
    </div>

    <!-- New key -->
    <div v-if="showCreateKeyModal" class="modal-back" @click.self="showCreateKeyModal = false">
      <form class="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl dark:bg-navy-800" role="dialog" aria-modal="true" aria-labelledby="new-key-title" @submit.prevent="submitCreateKey">
        <h3 id="new-key-title" class="text-lg font-bold text-navy-700 dark:text-white">New API key</h3>
        <p class="mt-1 text-sm text-navy-400">Confirm with your sign-in password.</p>
        <div class="mt-4 space-y-3">
          <label class="block text-xs font-semibold text-navy-500">
            Name it (so you know where it is used)
            <input v-model="newKeyLabel" type="text" maxlength="60" placeholder="e.g. Main server" class="field mt-1 w-full" />
          </label>
          <label class="block text-xs font-semibold text-navy-500">
            Your sign-in password
            <input v-model="newKeyPassword" type="password" autocomplete="current-password" class="field mt-1 w-full" />
          </label>
        </div>
        <div class="mt-5 flex justify-end gap-2">
          <button type="button" class="btn-line" @click="showCreateKeyModal = false">Cancel</button>
          <button type="submit" class="btn-main" :disabled="creatingKey || !newKeyPassword">{{ creatingKey ? 'Making…' : 'Make key' }}</button>
        </div>
      </form>
    </div>

    <!-- Delivery detail -->
    <div v-if="deliveryDetail" class="modal-back" @click.self="deliveryDetail = null">
      <div class="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl dark:bg-navy-800" role="dialog" aria-modal="true">
        <div class="flex items-start justify-between gap-3">
          <div>
            <h3 class="flex items-center gap-1.5 text-base font-bold text-navy-700 dark:text-white">
              {{ eventLabel(deliveryDetail.type) }}
              <span v-if="deliveryDetail.test" class="test-badge">Test</span>
            </h3>
            <p class="font-mono text-xs text-navy-400">{{ deliveryDetail.type }} · {{ deliveryDetail.id }}</p>
          </div>
          <button type="button" class="text-sm font-semibold text-navy-400 hover:text-navy-700" @click="deliveryDetail = null">Close</button>
        </div>
        <div class="mt-3 flex flex-wrap gap-2 text-xs">
          <span class="rounded-full px-2 py-0.5 font-semibold" :class="deliveryStatusClass(deliveryDetail.status)">{{ deliveryStatusLabel(deliveryDetail.status) }}</span>
          <span class="text-navy-400">Made {{ fmtDate(deliveryDetail.createdAt) }}</span>
          <span v-if="deliveryDetail.deliveredAt" class="text-navy-400">· delivered {{ fmtDate(deliveryDetail.deliveredAt) }}</span>
          <span v-if="deliveryDetail.lastResentAt" class="text-navy-400">· sent again {{ fmtDate(deliveryDetail.lastResentAt) }}{{ deliveryDetail.lastResentBy ? ` by ${deliveryDetail.lastResentBy}` : '' }}</span>
        </div>

        <div class="mt-4 flex items-center justify-between">
          <p class="text-xs font-bold uppercase text-navy-400">Body</p>
          <button type="button" class="text-xs font-semibold text-brand-600 hover:underline dark:text-brand-300" @click="copy(deliveryDetail.body)">Copy exactly as sent</button>
        </div>
        <pre class="mt-1 max-h-64 overflow-auto rounded-xl bg-navy-900 p-3 font-mono text-xs text-gray-100">{{ prettyBody(deliveryDetail.body) }}</pre>

        <p class="mt-4 text-xs font-bold uppercase text-navy-400">Tries ({{ deliveryDetail.attemptHistory.length }})</p>
        <div class="mt-2 space-y-2">
          <div v-for="(att, idx) in deliveryDetail.attemptHistory" :key="idx" class="rounded-xl border border-gray-100 p-3 text-xs dark:border-navy-700">
            <div class="flex justify-between font-semibold">
              <span :class="att.httpStatus && att.httpStatus < 300 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'">
                {{ att.httpStatus ? `HTTP ${att.httpStatus}` : 'No answer' }} · {{ att.durationMs }} ms
              </span>
              <span class="text-navy-400">{{ fmtDate(att.at) }}</span>
            </div>
            <p v-if="att.error" class="mt-1 text-red-600 dark:text-red-400">{{ att.error }}</p>
            <p v-if="att.responseSnippet" class="mt-1 break-all font-mono text-navy-500">Your server answered: {{ att.responseSnippet }}</p>
          </div>
          <p v-if="!deliveryDetail.attemptHistory.length" class="text-xs text-navy-400">Not tried yet.</p>
        </div>
        <div v-if="view?.status === 'active' && view.webhookUrl" class="mt-4 flex justify-end">
          <button type="button" class="btn-main" @click="resendOne(deliveryDetail.id, true)">Send again</button>
        </div>
      </div>
    </div>

    <!-- Customer detail -->
    <div v-if="customerDetail" class="modal-back" @click.self="customerDetail = null">
      <div class="max-h-[85vh] w-full max-w-xl space-y-4 overflow-y-auto rounded-2xl bg-white p-6 shadow-xl dark:bg-navy-800" role="dialog" aria-modal="true">
        <div class="flex items-start justify-between gap-3">
          <div>
            <h3 class="text-lg font-bold text-navy-700 dark:text-white">{{ customerDetail.firstName }} {{ customerDetail.lastName }} <span class="font-normal text-navy-400">#{{ customerDetail.id }}</span></h3>
            <p class="text-xs text-navy-400">{{ customerDetail.email }}<span v-if="customerDetail.phone"> · {{ customerDetail.phone }}</span></p>
            <p v-if="customerDetail.externalReference" class="mt-0.5 font-mono text-xs text-navy-500">Your reference: {{ customerDetail.externalReference }}</p>
          </div>
          <button type="button" class="text-sm font-semibold text-navy-400 hover:text-navy-700" @click="customerDetail = null">Close</button>
        </div>

        <div v-if="customerDetail.status !== 'active'" class="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-200">
          Blocked by MaxiLotto{{ customerDetail.blockedAt ? ` on ${fmtDate(customerDetail.blockedAt)}` : '' }}{{ customerDetail.blockedReason ? `: ${customerDetail.blockedReason}` : '' }}.
          New tickets for this customer are refused.
        </div>

        <div>
          <p class="eyebrow">All time</p>
          <div class="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div v-for="f in totalsFigures(customerDetail.totals)" :key="f.label" class="rounded-xl bg-gray-50 p-3 dark:bg-navy-900/60">
              <p class="text-[11px] uppercase text-navy-400">{{ f.label }}</p>
              <p class="text-base font-bold" :class="f.cls">{{ f.value }}</p>
            </div>
          </div>
        </div>

        <div>
          <div class="flex flex-wrap items-end gap-2">
            <label class="filter-label">
              From
              <input v-model="customerRange.from" type="date" class="field" />
            </label>
            <label class="filter-label">
              To
              <input v-model="customerRange.to" type="date" class="field" />
            </label>
            <button type="button" class="btn-line" :disabled="!customerRange.from && !customerRange.to" @click="showCustomerPeriod">Show period</button>
          </div>
          <div v-if="customerRange.totals" class="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div v-for="f in totalsFigures(customerRange.totals)" :key="f.label" class="rounded-xl border border-gray-100 p-3 dark:border-navy-700">
              <p class="text-[11px] uppercase text-navy-400">{{ f.label }}</p>
              <p class="text-base font-bold" :class="f.cls">{{ f.value }}</p>
            </div>
          </div>
        </div>

        <div class="flex flex-wrap items-center justify-between gap-2 pt-1">
          <span class="text-xs text-navy-400">Recorded {{ fmtDate(customerDetail.createdAt) }}<span v-if="customerDetail.totals.lastPlayedAt"> · last played {{ fmtDate(customerDetail.totals.lastPlayedAt) }}</span></span>
          <div class="flex gap-2">
            <button type="button" class="btn-line" @click="trackCustomerEvents(customerDetail.id)">Events</button>
            <button type="button" class="btn-main" @click="trackCustomerTickets(customerDetail)">Tickets</button>
          </div>
        </div>
      </div>
    </div>

    <!-- Ticket detail -->
    <div v-if="ticketDetail" class="modal-back" @click.self="ticketDetail = null">
      <div class="max-h-[85vh] w-full max-w-2xl space-y-4 overflow-y-auto rounded-2xl bg-white p-6 shadow-xl dark:bg-navy-800" role="dialog" aria-modal="true">
        <div class="flex items-start justify-between gap-3">
          <div>
            <h3 class="text-lg font-bold text-navy-700 dark:text-white">Ticket #{{ ticketDetail.ticketId }} · {{ ticketDetail.game }}</h3>
            <p class="text-xs text-navy-400">
              {{ ticketDetail.drawDate }} · placed {{ fmtDate(ticketDetail.placedAt) }}<span v-if="ticketDetail.reference" class="font-mono"> · ref {{ ticketDetail.reference }}</span>
            </p>
            <p class="text-xs text-navy-400">
              Customer <strong>{{ ticketDetail.customer?.name || `#${ticketDetail.customer?.id ?? '—'}` }}</strong>
              <span v-if="ticketDetail.customer?.externalReference" class="font-mono"> ({{ ticketDetail.customer.externalReference }})</span>
            </p>
          </div>
          <button type="button" class="text-sm font-semibold text-navy-400 hover:text-navy-700" @click="ticketDetail = null">Close</button>
        </div>
        <div class="grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
          <div class="rounded-xl bg-gray-50 p-3 dark:bg-navy-900/60">
            <p class="uppercase text-navy-400">Stake</p>
            <p class="text-sm font-bold text-navy-700 dark:text-white">{{ money(ticketDetail.stake) }}</p>
          </div>
          <div class="rounded-xl bg-gray-50 p-3 dark:bg-navy-900/60">
            <p class="uppercase text-navy-400">Commission</p>
            <p class="text-sm font-bold text-emerald-600 dark:text-emerald-400">{{ money(ticketDetail.commission) }}</p>
            <p v-if="ticketDetail.commissionReversed > 0" class="text-[11px] text-navy-400">taken back {{ money(ticketDetail.commissionReversed) }}</p>
          </div>
          <div class="rounded-xl bg-gray-50 p-3 dark:bg-navy-900/60">
            <p class="uppercase text-navy-400">Won</p>
            <p class="text-sm font-bold text-navy-700 dark:text-white">{{ money(ticketDetail.wonAmount) }}</p>
            <p class="text-[11px] text-navy-400">could win {{ money(ticketDetail.possibleWin) }}</p>
          </div>
          <div class="rounded-xl bg-gray-50 p-3 dark:bg-navy-900/60">
            <p class="uppercase text-navy-400">Status</p>
            <p class="text-sm font-bold text-navy-700 dark:text-white">{{ ticketStatusLabel(ticketDetail.status) }}{{ ticketDetail.status === 'won' ? (ticketDetail.paid ? ' · paid' : ' · not paid yet') : '' }}</p>
            <p v-if="ticketDetail.settledAt" class="text-[11px] text-navy-400">{{ fmtDate(ticketDetail.settledAt) }}</p>
          </div>
        </div>
        <div v-if="ticketDetail.result?.winning?.length" class="rounded-xl bg-emerald-50 p-3 text-xs text-emerald-900 dark:bg-emerald-500/10 dark:text-emerald-200">
          Winning numbers <strong class="font-mono">{{ ticketDetail.result.winning.join(' · ') }}</strong>
          <span v-if="ticketDetail.result.machine?.length" class="ml-3">Machine <strong class="font-mono">{{ ticketDetail.result.machine.join(' · ') }}</strong></span>
        </div>
        <table class="w-full text-left text-xs">
          <thead>
            <tr class="border-b border-gray-100 uppercase text-navy-400 dark:border-navy-700">
              <th class="py-1.5 pr-3">Bet type</th>
              <th class="py-1.5 pr-3">Numbers</th>
              <th class="py-1.5 pr-3">Draw set</th>
              <th class="py-1.5 pr-3 text-right">Stake</th>
              <th class="py-1.5 text-right">Won</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-100 dark:divide-navy-700">
            <tr v-for="(b, idx) in ticketDetail.bets" :key="idx">
              <td class="py-2 pr-3 font-semibold">{{ b.betType }} <span class="font-normal text-navy-400">({{ b.lines }} line{{ b.lines === 1 ? '' : 's' }})</span></td>
              <td class="py-2 pr-3 font-mono">{{ b.numbers.join(', ') || '—' }}<span v-if="b.againstNumbers?.length"> against {{ b.againstNumbers.join(', ') }}</span></td>
              <td class="py-2 pr-3">{{ b.drawSet }}</td>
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
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppIcon, { type IconName } from '@/components/AppIcon.vue'
import AgencyApiDocs from '@/components/api/AgencyApiDocs.vue'
import ApiPager from '@/components/api/ApiPager.vue'
import { agencyWords } from '@/services/agencyWords'
import { API_EVENTS, eventLabel } from '@/services/apiEvents'
import {
  agencyApiAccess,
  partnerApiBase,
  type ShopApiAccessView,
  type ShopApiAuditEntryView,
  type ShopApiCustomerRow,
  type ShopApiKeyCreated,
  type ShopApiWebhookEventDetail,
  type ShopApiWebhookEventView,
  type ShopWebhookAttemptView,
  type ShopIntegrationCustomerDetail,
  type ShopIntegrationPage,
  type ShopIntegrationTicket,
  type ShopIntegrationTicketSummary,
} from '@/services/apiAccess'

type TabId = 'overview' | 'settings' | 'webhooks' | 'customers' | 'tickets' | 'docs' | 'try' | 'audit'

const tabs: Array<{ id: TabId; label: string; icon: IconName }> = [
  { id: 'overview', label: 'Overview', icon: 'home' },
  { id: 'settings', label: 'Keys & Webhook', icon: 'key' },
  { id: 'webhooks', label: 'Deliveries', icon: 'inbox' },
  { id: 'customers', label: 'Customers', icon: 'users' },
  { id: 'tickets', label: 'Tickets', icon: 'ticket' },
  { id: 'docs', label: 'Documentation', icon: 'book' },
  { id: 'try', label: 'Try it', icon: 'play' },
  { id: 'audit', label: 'History', icon: 'report' },
]

const route = useRoute()
const router = useRouter()
const startTab = String(route.query.tab || '')
const activeTab = ref<TabId>(tabs.some((t) => t.id === startTab) ? (startTab as TabId) : 'overview')

const loading = ref(false)
const view = ref<ShopApiAccessView | null>(null)
const detectedIp = ref('')
const feedback = ref<{ type: 'ok' | 'error'; text: string } | null>(null)
const failedEvents = ref(0)
const testDelivered = ref(false)

const ipDraft = ref<string[]>([])
const newIpInput = ref('')
const savingIps = ref(false)

const showCreateKeyModal = ref(false)
const creatingKey = ref(false)
const newKeyLabel = ref('')
const newKeyPassword = ref('')
const createdKey = ref<ShopApiKeyCreated | null>(null)

const webhookUrlInput = ref('')
const savingWebhook = ref(false)
const revealedWebhookSecret = ref('')
const emailInput = ref('')
// v-model on a number input gives a number once something is typed, so it is read through lowBalanceText
const lowBalanceInput = ref<string | number>('')
const lowBalanceText = computed(() => String(lowBalanceInput.value ?? '').trim())

const emptyPage = <T,>(): ShopIntegrationPage<T> => ({ data: [], page: 1, pageSize: 25, total: 0, hasMore: false })
const pagerProps = <T,>(p: ShopIntegrationPage<T>) => ({ page: p.page, pageSize: p.pageSize, total: p.total, hasMore: p.hasMore })

const deliveryFilter = reactive({ status: '', type: '', apiCustomerId: '', from: '', to: '' })
const deliveries = ref(emptyPage<ShopApiWebhookEventView>())
const deliveryDetail = ref<ShopApiWebhookEventDetail | null>(null)
const deliveryFiltered = computed(() => Object.values(deliveryFilter).some((v) => v !== ''))

const custFilter = reactive({ search: '', status: '' })
const customers = ref(emptyPage<ShopApiCustomerRow>())
type CustomerTotals = ShopApiCustomerRow['totals']
/** The detail call is the partner API's customer; the block details come from the agency list row */
const customerDetail = ref<(ShopIntegrationCustomerDetail & { blockedReason?: string | null; blockedAt?: string | null }) | null>(null)
const customerRange = reactive({ from: '', to: '', totals: null as CustomerTotals | null })

const ticketFilter = reactive({ status: '', from: '', to: '', apiCustomerId: '', customerLabel: '' })
const tickets = ref(emptyPage<ShopIntegrationTicketSummary>())
const ticketDetail = ref<ShopIntegrationTicket | null>(null)

const auditKinds = [
  { id: 'all', label: 'Everything' },
  { id: 'settings', label: 'Set-up' },
  { id: 'customers', label: 'Customers' },
] as const
const auditKind = ref<(typeof auditKinds)[number]['id']>('all')
const audit = ref(emptyPage<ShopApiAuditEntryView>())

// ------------------------------------------------------------------ derived

const activeKeys = computed(() => view.value?.keys.filter((k) => k.active).length ?? 0)
const ipsChanged = computed(() => JSON.stringify(ipDraft.value) !== JSON.stringify(view.value?.allowedIps ?? []))

const eventOn = (type: string) => {
  const ev = API_EVENTS.find((e) => e.type === type)
  return Boolean(ev?.always) || (view.value?.permissions?.webhookEvents ?? []).includes(type)
}
const receivedEvents = computed(() => API_EVENTS.filter((e) => eventOn(e.type)))
const notReceivedEvents = computed(() => API_EVENTS.filter((e) => !eventOn(e.type)))

const webhookHealth = computed(() => {
  const v = view.value
  if (!v?.webhookUrl) return { text: 'No address set', cls: 'text-navy-400' }
  const n = v.webhookFailuresInARow
  if (n >= 3) return { text: `Failing: last ${n} tries were refused`, cls: 'text-red-600 dark:text-red-400' }
  if (n > 0) return { text: `${n} recent ${n === 1 ? 'try' : 'tries'} refused`, cls: 'text-amber-600 dark:text-amber-400' }
  return { text: 'Working', cls: 'text-emerald-600 dark:text-emerald-400' }
})

const setupSteps = computed(() => {
  const v = view.value
  if (!v) return []
  return [
    { text: 'Make an API key', hint: 'Your server logs in with it.', done: v.keys.some((k) => k.active), tab: 'settings' as TabId, action: 'Make key' },
    { text: 'Set your webhook address', hint: 'So you hear about wins, cancellations and payouts.', done: Boolean(v.webhookUrl), tab: 'settings' as TabId, action: 'Set address' },
    { text: 'Receive a test event', hint: 'Send one and check it shows as delivered.', done: testDelivered.value, tab: 'webhooks' as TabId, action: 'Deliveries' },
    { text: 'Whitelist your server addresses', hint: 'Then only your servers can call.', done: v.allowedIps.length > 0, tab: 'settings' as TabId, action: 'Whitelist', optional: true },
    { text: 'Set a low-balance alert', hint: 'Hear before tickets start failing.', done: v.lowBalanceAlert != null, tab: 'settings' as TabId, action: 'Set alert', optional: true },
    { text: 'Record your first customer and ticket', hint: 'Follow the quick start in the documentation.', done: v.apiCustomers > 0, tab: 'docs' as TabId, action: 'Read how' },
  ]
})
const setupDone = computed(() => setupSteps.value.filter((s) => s.done).length)

const allowances = computed(() => {
  const p = view.value?.permissions
  const v = view.value
  const naira = (n?: number | null) => (n == null ? 'No limit' : money(n))
  return [
    { label: 'Record customers', value: p?.createCustomers ? 'Allowed' : 'Not allowed', on: Boolean(p?.createCustomers) },
    { label: 'Place tickets', value: p?.play ? 'Allowed' : 'Not allowed', on: Boolean(p?.play) },
    { label: 'Cancel tickets', value: p?.cancel ? `Within ${p.cancelWindowMinutes} min` : 'Not allowed', on: Boolean(p?.cancel) },
    { label: 'Withdraw through the API', value: p?.requestPayouts ? 'Allowed' : 'Not allowed', on: Boolean(p?.requestPayouts) },
    { label: 'Winnings', value: p?.autoSettleWinningsToWallet ? 'Paid in automatically' : 'Cash out each ticket', on: true },
    { label: 'Most per ticket / day', value: `${naira(p?.maxStakePerTicket)} / ${naira(p?.dailyStakeLimit)}`, on: true },
    { label: 'Requests', value: `${v?.requestsPerMinute ?? 0} a minute`, on: true },
    { label: 'Tokens last', value: `${v?.tokenMinutes ?? 0} minutes`, on: true },
  ]
})

// ------------------------------------------------------------------ helpers

const errMsg = (err: unknown) => {
  const e = err as { response?: { data?: { error?: { message?: string }; message?: string } }; message?: string }
  return agencyWords(e?.response?.data?.error?.message || e?.response?.data?.message || e?.message || 'Something went wrong. Please try again.')
}

const notify = (type: 'ok' | 'error', text: string) => {
  feedback.value = { type, text }
}

const copy = async (text: string) => {
  try {
    await navigator.clipboard.writeText(text)
    notify('ok', 'Copied.')
  } catch {
    notify('error', 'Could not copy automatically; select the text and copy it.')
  }
}

// ------------------------------------------------------------------ loading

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
    if (ov.status !== 'none') await loadDeliveryCounts()
  } catch (err) {
    notify('error', errMsg(err))
  } finally {
    loading.value = false
  }
}

/** Two one-row reads: how many events failed, and whether a test event ever arrived */
const loadDeliveryCounts = async () => {
  const [failed, test] = await Promise.all([
    agencyApiAccess.listDeliveries({ status: 'failed', page: 1, pageSize: 1 }).catch(() => null),
    agencyApiAccess.listDeliveries({ type: 'webhook.test', status: 'delivered', page: 1, pageSize: 1 }).catch(() => null),
  ])
  failedEvents.value = failed?.total ?? 0
  testDelivered.value = (test?.total ?? 0) > 0
}

const loadTab = async (tab: TabId) => {
  if (tab === 'webhooks') await loadDeliveries(1)
  else if (tab === 'customers') await loadCustomers(1)
  else if (tab === 'tickets') await loadTickets(1)
  else if (tab === 'audit') await loadAudit(1)
}

const refreshAll = async () => {
  await loadOverview()
  await loadTab(activeTab.value)
}

const switchTab = async (tab: TabId) => {
  activeTab.value = tab
  // The tab is kept in the address, so a refresh or a shared link opens the same tab
  router.replace({ query: { ...route.query, tab: tab === 'overview' ? undefined : tab, try: tab === 'try' ? route.query.try : undefined } }).catch(() => undefined)
  await loadTab(tab)
}

// ------------------------------------------------------------------ keys and settings

const openKeyModal = () => {
  newKeyLabel.value = ''
  newKeyPassword.value = ''
  showCreateKeyModal.value = true
}

const submitCreateKey = async () => {
  creatingKey.value = true
  try {
    createdKey.value = await agencyApiAccess.createKey(newKeyLabel.value.trim(), newKeyPassword.value)
    showCreateKeyModal.value = false
    newKeyPassword.value = ''
    await loadOverview()
    notify('ok', 'Key made. Copy the secret now.')
  } catch (err) {
    notify('error', errMsg(err))
  } finally {
    creatingKey.value = false
  }
}

const revokeKey = async (keyId: string) => {
  if (!window.confirm(`Revoke key ${keyId}? Anything still using it stops working at once.`)) return
  try {
    view.value = await agencyApiAccess.revokeKey(keyId, 'Revoked on the agency web')
    notify('ok', `Key ${keyId} revoked.`)
  } catch (err) {
    notify('error', errMsg(err))
  }
}

const appendIp = () => {
  const val = newIpInput.value.trim()
  if (!val) return
  if (!ipDraft.value.includes(val)) ipDraft.value.push(val)
  newIpInput.value = ''
}

const addMyCurrentIp = async () => {
  const ip = detectedIp.value || (await agencyApiAccess.myIp().catch(() => ''))
  if (!ip) return notify('error', "Could not find this computer's address.")
  detectedIp.value = ip
  if (!ipDraft.value.includes(ip)) ipDraft.value.push(ip)
}

const saveAllowedIps = async () => {
  savingIps.value = true
  try {
    view.value = await agencyApiAccess.updateAllowedIps(ipDraft.value)
    ipDraft.value = [...view.value.allowedIps]
    notify('ok', view.value.allowedIps.length ? `Whitelist saved: ${view.value.allowedIps.length} address(es).` : 'Whitelist emptied: any address may call.')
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

const saveWebhook = async () => {
  savingWebhook.value = true
  try {
    const res = await agencyApiAccess.setWebhook(webhookUrlInput.value.trim() || null)
    view.value = res.view
    webhookUrlInput.value = res.view.webhookUrl ?? ''
    if (res.secret?.secret) revealedWebhookSecret.value = res.secret.secret
    notify('ok', res.view.webhookUrl ? 'Webhook address saved.' : 'Webhook address removed: events are no longer sent.')
  } catch (err) {
    notify('error', errMsg(err))
  } finally {
    savingWebhook.value = false
  }
}

const rotateWebhookSecret = async () => {
  if (!window.confirm('Make a new signing secret? The old one stops working at once, so put the new one on your server straight away.')) return
  try {
    const res = await agencyApiAccess.rotateWebhookSecret()
    revealedWebhookSecret.value = res.secret
    await loadOverview()
    notify('ok', 'New signing secret made. Copy it now.')
  } catch (err) {
    notify('error', errMsg(err))
  }
}

const sendTestWebhook = async () => {
  try {
    const res = await agencyApiAccess.testWebhook()
    trackTestRun(res.event)
    notify('ok', `Test event ${res.eventId} is on its way. See your server's answer under Try it → Webhooks, or on the Deliveries tab.`)
    if (activeTab.value === 'webhooks') await loadDeliveries(1)
  } catch (err) {
    notify('error', errMsg(err))
  }
}

const saveEmail = async () => {
  try {
    view.value = await agencyApiAccess.setEmail(emailInput.value.trim() || null)
    emailInput.value = view.value.notificationEmail ?? ''
    notify('ok', `Notices now go to ${view.value.noticesGoTo}.`)
  } catch (err) {
    notify('error', errMsg(err))
  }
}

const saveLowBalance = async () => {
  const raw = lowBalanceText.value
  const val = raw === '' ? null : Number(raw)
  if (val != null && (!Number.isFinite(val) || val < 0)) return notify('error', 'Enter an amount of 0 or more, or leave it empty to switch the alert off.')
  try {
    view.value = await agencyApiAccess.setLowBalanceAlert(val)
    notify('ok', val == null ? 'Low-balance alert switched off.' : `You will be alerted below ${money(val)}.`)
  } catch (err) {
    notify('error', errMsg(err))
  }
}

// ------------------------------------------------------------------ deliveries

const idOrUndefined = (s: string) => {
  const n = Number(s)
  return Number.isInteger(n) && n > 0 ? n : undefined
}

const loadDeliveries = async (page: number) => {
  try {
    deliveries.value = await agencyApiAccess.listDeliveries({
      status: deliveryFilter.status || undefined,
      type: deliveryFilter.type || undefined,
      apiCustomerId: idOrUndefined(deliveryFilter.apiCustomerId),
      from: deliveryFilter.from || undefined,
      to: deliveryFilter.to || undefined,
      page,
      pageSize: 25,
    })
  } catch (err) {
    notify('error', errMsg(err))
  }
}

const clearDeliveryFilter = async () => {
  Object.assign(deliveryFilter, { status: '', type: '', apiCustomerId: '', from: '', to: '' })
  await loadDeliveries(1)
}

const inspectDelivery = async (id: string) => {
  try {
    deliveryDetail.value = await agencyApiAccess.getDelivery(id)
  } catch (err) {
    notify('error', errMsg(err))
  }
}

const resendOne = async (id: string, fromDetail = false) => {
  try {
    await agencyApiAccess.resendDelivery(id)
    if (fromDetail) deliveryDetail.value = await agencyApiAccess.getDelivery(id)
    await loadDeliveries(deliveries.value.page || 1)
    notify('ok', 'The event is being sent again.')
  } catch (err) {
    notify('error', errMsg(err))
  }
}

const resendAllFailed = async () => {
  if (!window.confirm('Send every failed event of the last 30 days again? Do this after fixing your server.')) return
  try {
    const res = await agencyApiAccess.resendFailed()
    await Promise.all([loadDeliveries(1), loadDeliveryCounts()])
    notify('ok', res.totalFailed ? `${res.queued} of ${res.totalFailed} failed event(s) are being sent again.` : 'There are no failed events.')
  } catch (err) {
    notify('error', errMsg(err))
  }
}

const trackCustomerEvents = async (customerId: number) => {
  customerDetail.value = null
  Object.assign(deliveryFilter, { status: '', type: '', apiCustomerId: String(customerId), from: '', to: '' })
  await switchTab('webhooks')
}

// ------------------------------------------------------------------ customers and tickets

const loadCustomers = async (page: number) => {
  try {
    customers.value = await agencyApiAccess.listCustomers({
      search: custFilter.search.trim() || undefined,
      status: custFilter.status || undefined,
      page,
      pageSize: 25,
    })
  } catch (err) {
    notify('error', errMsg(err))
  }
}

const downloadCustomersCsv = async () => {
  try {
    const blob = await agencyApiAccess.exportCustomersCsv({ search: custFilter.search.trim() || undefined, status: custFilter.status || undefined })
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

const inspectCustomer = async (id: number) => {
  Object.assign(customerRange, { from: '', to: '', totals: null })
  try {
    const detail = await agencyApiAccess.getCustomer(id)
    const row = customers.value.data.find((c) => c.id === id)
    customerDetail.value = { ...detail, blockedReason: row?.blockedReason ?? null, blockedAt: row?.blockedAt ?? null }
  } catch (err) {
    notify('error', errMsg(err))
  }
}

/** The same call with from–to answers that period's totals */
const showCustomerPeriod = async () => {
  if (!customerDetail.value) return
  try {
    const period = await agencyApiAccess.getCustomer(customerDetail.value.id, customerRange.from, customerRange.to)
    customerRange.totals = period.totals
  } catch (err) {
    notify('error', errMsg(err))
  }
}

const totalsFigures = (t: CustomerTotals) => [
  { label: 'Tickets', value: t.tickets.toLocaleString(), cls: 'text-navy-700 dark:text-white' },
  { label: 'Staked', value: money(t.staked), cls: 'text-navy-700 dark:text-white' },
  { label: 'Won', value: money(t.won), cls: 'text-emerald-600 dark:text-emerald-400' },
  { label: 'Commission', value: money(t.commission), cls: 'text-brand-600 dark:text-brand-300' },
]

const loadTickets = async (page: number) => {
  try {
    tickets.value = await agencyApiAccess.listTickets({
      status: ticketFilter.status || undefined,
      from: ticketFilter.from || undefined,
      to: ticketFilter.to || undefined,
      apiCustomerId: idOrUndefined(ticketFilter.apiCustomerId),
      page,
      pageSize: 25,
    })
  } catch (err) {
    notify('error', errMsg(err))
  }
}

const trackCustomerTickets = async (c: Pick<ShopApiCustomerRow, 'id' | 'firstName' | 'lastName' | 'externalReference'>) => {
  customerDetail.value = null
  ticketFilter.apiCustomerId = String(c.id)
  ticketFilter.customerLabel = `${c.firstName} ${c.lastName} (#${c.id})${c.externalReference ? ` · ${c.externalReference}` : ''}`
  await switchTab('tickets')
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
    audit.value = await agencyApiAccess.listAudit({ page, pageSize: 25, kind: auditKind.value === 'all' ? undefined : auditKind.value })
  } catch (err) {
    notify('error', errMsg(err))
  }
}

// ------------------------------------------------------------------ try it

const apiBase = partnerApiBase()

type TryMode = 'calls' | 'webhooks'
const tryModes: Array<{ id: TryMode; label: string; icon: IconName }> = [
  { id: 'calls', label: 'API calls', icon: 'code' },
  { id: 'webhooks', label: 'Webhooks', icon: 'bell' },
]
const tryMode = ref<TryMode>(route.query.try === 'webhooks' ? 'webhooks' : 'calls')
const setTryMode = (m: TryMode) => {
  tryMode.value = m
  router.replace({ query: { ...route.query, try: m === 'calls' ? undefined : m } }).catch(() => undefined)
}

// ---- webhook tests: sent through the agency web (no API key needed), then watched until the agency's server answers

interface WebhookTestRun {
  detail: ShopApiWebhookEventDetail
  sentAt: number
  polling: boolean
  gaveUp: boolean
  showBody: boolean
}

/** How long a test is watched for its first answer. The sender tries every few seconds and waits up to 10 s for a server. */
const TEST_WATCH_MS = 60_000
const TEST_POLL_MS = 2_000

const whTest = reactive({ type: 'webhook.test', sending: false, runs: [] as WebhookTestRun[] })
let testPollTimer: ReturnType<typeof setInterval> | null = null

const canTestWebhook = computed(() => Boolean(view.value?.webhookUrl) && view.value?.status === 'active')
const testEventInfo = computed(() => API_EVENTS.find((e) => e.type === whTest.type))
const testsWaiting = computed(() => whTest.runs.some((r) => r.polling))

const testRequestPreview = computed(() =>
  [
    `POST ${view.value?.webhookUrl || 'https://your-server.example.com/maxilotto/webhooks'}`,
    'Content-Type: application/json; charset=utf-8',
    `X-MaxiLotto-Event: ${whTest.type}`,
    'X-MaxiLotto-Delivery: evt_…  (same id on every retry)',
    'X-MaxiLotto-Timestamp: 1766325731',
    'X-MaxiLotto-Signature: v1=…',
    'X-MaxiLotto-Test: true   (tests only)',
    '',
    `{ "id": "evt_…", "type": "${whTest.type}", "test": true, "createdAt": "…", "data": { … } }`,
  ].join('\n'),
)

/** The answer to the latest try. A resend sets attempts back to 0 but keeps the history, so older answers do not count then. */
const lastAttempt = (run: WebhookTestRun): ShopWebhookAttemptView | undefined =>
  run.detail.attempts > 0 || run.detail.status === 'delivered' ? run.detail.attemptHistory?.[run.detail.attemptHistory.length - 1] : undefined

const testOutcome = (run: WebhookTestRun): { text: string; cls: string } => {
  const d = run.detail
  const a = lastAttempt(run)
  if (d.status === 'delivered') {
    return { text: `Passed: your server answered${a?.httpStatus ? ` HTTP ${a.httpStatus}` : ''}${a ? ` in ${a.durationMs} ms` : ''}.`, cls: 'font-semibold text-emerald-600 dark:text-emerald-400' }
  }
  if (a) {
    // error already names the code ("Answered 500 Internal Server Error", "No answer within 10 seconds")
    const why = a.error || (a.httpStatus ? `HTTP ${a.httpStatus}` : 'no 2xx answer')
    const next = d.status === 'retrying' && d.nextAttemptAt ? ` MaxiLotto tries again at ${fmtTime(d.nextAttemptAt)}.` : ''
    return { text: `Not passed: ${why}${a.durationMs ? ` after ${a.durationMs} ms` : ''}.${next}`, cls: 'font-semibold text-red-600 dark:text-red-400' }
  }
  if (run.gaveUp) return { text: 'Not tried yet. Press "Check again" in a minute, or look on the Deliveries tab.', cls: 'text-amber-700 dark:text-amber-300' }
  return { text: 'Queued: MaxiLotto sends it within a few seconds.', cls: 'text-navy-400' }
}

const stopTestPolling = () => {
  if (testPollTimer) clearInterval(testPollTimer)
  testPollTimer = null
}

const refreshTestRun = async (run: WebhookTestRun) => {
  try {
    run.detail = await agencyApiAccess.getDelivery(run.detail.id)
  } catch {
    // keep what we have; the next poll tries again
  }
  // The first answer (good or bad) ends the watch; a retry is minutes away
  if (run.detail.status !== 'pending' || run.detail.attempts > 0) run.polling = false
  else if (Date.now() - run.sentAt > TEST_WATCH_MS) {
    run.polling = false
    run.gaveUp = true
  }
}

const pollTestRuns = async () => {
  const watched = whTest.runs.filter((r) => r.polling)
  if (!watched.length) {
    stopTestPolling()
    return
  }
  await Promise.all(watched.map(refreshTestRun))
  if (!whTest.runs.some((r) => r.polling)) stopTestPolling()
}

const trackTestRun = (detail: ShopApiWebhookEventDetail) => {
  whTest.runs.unshift({ detail, sentAt: Date.now(), polling: true, gaveUp: false, showBody: false })
  if (whTest.runs.length > 40) whTest.runs.length = 40
  if (!testPollTimer) testPollTimer = setInterval(pollTestRuns, TEST_POLL_MS)
}

const sendTestOf = async (type: string) => {
  const res = await agencyApiAccess.testWebhook(type)
  trackTestRun(res.event)
}

const sendTypedTest = async () => {
  whTest.sending = true
  try {
    await sendTestOf(whTest.type)
  } catch (err) {
    notify('error', errMsg(err))
  } finally {
    whTest.sending = false
  }
}

const sendEveryTest = async () => {
  whTest.sending = true
  try {
    for (const ev of receivedEvents.value) await sendTestOf(ev.type)
    notify('ok', `${receivedEvents.value.length} test notifications are on their way.`)
  } catch (err) {
    notify('error', errMsg(err))
  } finally {
    whTest.sending = false
  }
}

const resendTestRun = async (run: WebhookTestRun) => {
  try {
    await agencyApiAccess.resendDelivery(run.detail.id)
    run.sentAt = Date.now()
    run.gaveUp = false
    run.detail = await agencyApiAccess.getDelivery(run.detail.id)
    run.polling = true
    if (!testPollTimer) testPollTimer = setInterval(pollTestRuns, TEST_POLL_MS)
  } catch (err) {
    notify('error', errMsg(err))
  }
}

const clearTestRuns = () => {
  stopTestPolling()
  whTest.runs.splice(0)
}

onBeforeUnmount(stopTestPolling)

interface Preset {
  label: string
  method: 'GET' | 'POST'
  path: string
  body?: () => unknown
  note?: string
}

const presets: Preset[] = [
  { label: 'Account', method: 'GET', path: '/account' },
  { label: 'Balance', method: 'GET', path: '/balance' },
  { label: "Today's draws", method: 'GET', path: '/daily-games', note: "Today's 5/90 draws, as the counters list them: open ones first (isOpen: true), then closed ones. Add ?gameType=sureballs for the Sure Balls round, or ?gameType=all for both." },
  { label: 'Sure Balls round', method: 'GET', path: '/daily-games?gameType=sureballs' },
  { label: 'Bet types', method: 'GET', path: '/bet-types' },
  { label: 'Betting rules', method: 'GET', path: '/betting-rules' },
  { label: 'Sure Balls', method: 'GET', path: '/sureballs' },
  { label: 'Customers', method: 'GET', path: '/customers?page=1&pageSize=10' },
  {
    label: 'Record customer',
    method: 'POST',
    path: '/customers',
    body: () => ({ firstName: 'Test', lastName: 'Customer', email: `test.${Date.now()}@example.com`, externalReference: `test-${Date.now()}` }),
  },
  {
    label: 'Place ticket',
    method: 'POST',
    path: '/tickets',
    body: () => ({
      reference: `try-${Date.now()}`,
      customerId: 0,
      dailyGameId: 0,
      type: 'single',
      bets: [{ betTypeId: 0, numbers: [12, 34], stakePerLine: 50, drawSet: 'winning' }],
    }),
    note: "Put in a customerId from Customers, a dailyGameId from Today's draws (one with isOpen: true) and a betTypeId from Bet types first. The stake is charged to your agency wallet.",
  },
  {
    label: 'Book a bet',
    method: 'POST',
    path: '/bookings',
    body: () => ({
      reference: `try-book-${Date.now()}`,
      dailyGameId: 0,
      type: 'single',
      bets: [{ betTypeId: 0, numbers: [12, 34], stakePerLine: 50, drawSet: 'winning' }],
    }),
    note: "Put in a dailyGameId from Today's draws (one with isOpen: true) and a betTypeId from Bet types first. Nothing is charged: you get a booking code back.",
  },
  {
    label: 'Load a booking',
    method: 'GET',
    path: '/bookings/00000000',
    note: 'Put the 8-digit booking code in place of 00000000.',
  },
  {
    label: 'Place a booking',
    method: 'POST',
    path: '/bookings/00000000/place',
    body: () => ({ reference: `try-${Date.now()}`, customerId: 0 }),
    note: 'Put the booking code in place of 00000000 and a customerId from Customers. The stake is charged to your agency wallet.',
  },
  { label: 'Tickets', method: 'GET', path: '/tickets?page=1&pageSize=10' },
  { label: 'Commissions', method: 'GET', path: '/commissions' },
  { label: 'Webhook events', method: 'GET', path: '/webhooks/events?page=1&pageSize=10' },
  {
    label: 'Send test webhook',
    method: 'POST',
    path: '/webhooks/test',
    body: () => ({ type: 'ticket.won' }),
    note: 'Any event type, or {} for webhook.test. Made-up data with "test": true; nothing is charged or paid. Try it → Webhooks shows your server\'s answer.',
  },
  {
    label: 'Check a signature',
    method: 'POST',
    path: '/webhooks/verify',
    body: () => ({ timestamp: String(Math.floor(Date.now() / 1000)), signature: 'v1=paste the X-MaxiLotto-Signature header', body: 'paste the body exactly as received' }),
  },
]

const pg = reactive({
  apiKey: '',
  apiSecret: '',
  token: '',
  method: 'GET' as 'GET' | 'POST',
  path: '/account',
  body: '',
  running: false,
  result: null as { status: number; durationMs: number; data: unknown } | null,
})
const presetNote = ref('')

const resultCode = computed(() => {
  const d = pg.result?.data as { error?: { code?: string } } | null | undefined
  return d?.error?.code ?? ''
})

const applyPreset = (p: Preset) => {
  pg.method = p.method
  pg.path = p.path
  pg.body = p.body ? JSON.stringify(p.body(), null, 2) : ''
  presetNote.value = p.note ?? ''
}

const useCreatedKeyInConsole = async () => {
  if (!createdKey.value) return
  pg.apiKey = createdKey.value.keyId
  pg.apiSecret = createdKey.value.secret
  pg.token = ''
  await switchTab('try')
}

const callPartnerApi = async (method: 'GET' | 'POST', path: string, body?: unknown) => {
  const clean = path.trim().replace(/^\/+/, '')
  try {
    return await agencyApiAccess.runPlaygroundAttempt({ method, path: `api/integration/v1/${clean}`, token: pg.token, body })
  } catch (err) {
    // No answer at all: the address cannot be reached from this browser
    return { status: 0, durationMs: 0, data: { error: { code: 'no_answer', message: (err as Error)?.message || 'No answer from the API.' } } }
  }
}

const playgroundLogin = async () => {
  pg.running = true
  try {
    pg.token = ''
    const res = await callPartnerApi('POST', '/login', { apiKey: pg.apiKey.trim(), apiSecret: pg.apiSecret })
    pg.result = res
    const d = res.data as { accessToken?: string }
    if (res.status >= 200 && res.status < 300 && d?.accessToken) {
      pg.token = d.accessToken
      notify('ok', 'Logged in. Pick a call and send it.')
    }
  } finally {
    pg.running = false
  }
}

const runAttempt = async () => {
  let parsed: unknown = undefined
  if (pg.method === 'POST' && pg.body.trim()) {
    try {
      parsed = JSON.parse(pg.body)
    } catch {
      notify('error', 'The body is not valid JSON.')
      return
    }
  }
  if (!pg.token && !pg.path.trim().replace(/^\/+/, '').startsWith('login')) {
    notify('error', 'Log in first (step 1): every call except /login needs the token.')
    return
  }
  pg.running = true
  try {
    pg.result = await callPartnerApi(pg.method, pg.path, parsed)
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

const prettyBody = (body: string) => {
  try {
    return JSON.stringify(JSON.parse(body), null, 2)
  } catch {
    return body
  }
}

// ------------------------------------------------------------------ formatting

const money = (n: number) => `₦${Number(n || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
const fmtDate = (iso?: string | null) => (iso ? new Date(iso).toLocaleString() : '—')
const fmtDay = (iso?: string | null) => (iso ? new Date(iso).toLocaleDateString() : '')
const fmtTime = (iso?: string | null) => (iso ? new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '')
const fmtClock = (ms: number) => new Date(ms).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })

const statusLabel = (s: string) => (s === 'active' ? 'On' : s === 'inactive' ? 'Switched off' : 'Not switched on')
const statusClass = (s: string) =>
  s === 'active'
    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
    : s === 'inactive'
      ? 'bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300'
      : 'bg-gray-100 text-gray-600 dark:bg-navy-700 dark:text-navy-300'

const deliveryStatusLabel = (s: string) => ({ delivered: 'Delivered', failed: 'Failed', retrying: 'Retrying', pending: 'Waiting' })[s] ?? s
const deliveryStatusClass = (s: string) =>
  s === 'delivered'
    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
    : s === 'failed'
      ? 'bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300'
      : 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300'

const ticketStatusLabel = (s: string) => ({ pending: 'Waiting', won: 'Won', lost: 'Lost', cancelled: 'Cancelled' })[s] ?? s
const ticketStatusClass = (s: string) =>
  s === 'won'
    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
    : s === 'cancelled'
      ? 'bg-gray-100 text-gray-500 dark:bg-navy-700 dark:text-navy-300'
      : s === 'lost'
        ? 'bg-red-50 text-red-600 dark:bg-red-500/10 dark:text-red-300'
        : 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300'

const actorLabel = (t: string) => ({ admin: 'MaxiLotto staff', agent: 'Your agency', system: 'Automatic' })[t.toLowerCase()] ?? t

onMounted(async () => {
  await loadOverview()
  if (activeTab.value !== 'overview') await loadTab(activeTab.value)
})
</script>

<style scoped>
.test-badge {
  @apply rounded bg-violet-100 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-violet-700 dark:bg-violet-500/20 dark:text-violet-200;
}
.card-box {
  @apply rounded-2xl border border-gray-100 bg-white p-5 shadow-sm dark:border-navy-700 dark:bg-navy-800;
}
.field {
  @apply rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm font-normal normal-case tracking-normal text-navy-700 focus:border-brand-500 focus:outline-none dark:border-navy-600 dark:bg-navy-900 dark:text-white;
}
.filter-label {
  @apply flex flex-col gap-1 text-[11px] font-semibold uppercase tracking-wide text-navy-400;
}
.btn-main {
  @apply rounded-xl bg-brand-500 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-50;
}
.btn-line {
  @apply rounded-xl border border-gray-200 px-4 py-2 text-sm font-semibold text-navy-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-navy-600 dark:text-white dark:hover:bg-navy-700;
}
.modal-back {
  @apply fixed inset-0 z-50 flex items-center justify-center bg-navy-900/60 p-4 backdrop-blur-sm;
}
</style>
