<template>
  <div class="w-full space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
    <!-- Header + Date Range -->
    <header class="card p-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
      <div>
        <div class="flex flex-wrap items-center gap-2.5">
          <h2 class="text-2xl font-bold text-navy-700 dark:text-white">Sure Balls Report</h2>
          <span
            v-if="report"
            class="rounded-full bg-emerald-100 px-3 py-0.5 text-xs font-bold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300"
          >
            Your commission: {{ report.sureballCommissionRate }}%
          </span>
        </div>
        <p class="mt-1 text-sm font-medium text-navy-400">
          Plain summary of Sure Balls sales, commission, cashouts and live draw results for your agency.
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-3">
        <date-picker
          v-model:value="dateRange"
          type="date"
          range
          placeholder="Select date range"
          value-type="format"
          format="YYYY-MM-DD"
          @change="onDateChange"
          class="custom-datepicker w-full sm:w-auto"
        />
        <button type="button" class="btn-quiet px-3" :disabled="loading" aria-label="Refresh Sure Balls report" @click="loadAll">
          <AppIcon name="refresh" class="size-5" :class="loading ? 'animate-spin' : ''" />
        </button>
      </div>
    </header>

    <!-- Live Round & Jackpot Pool Strip -->
    <section
      v-if="liveState"
      class="rounded-3xl bg-gradient-to-r from-emerald-600 to-teal-700 p-5 text-white shadow-sm sm:p-6"
      aria-label="Current Sure Balls Round"
    >
      <div class="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div class="space-y-1">
          <p class="text-xs font-bold uppercase tracking-wider text-emerald-100">Live Sure Balls Draw</p>
          <div class="flex flex-wrap items-center gap-2.5">
            <h3 class="text-xl font-bold sm:text-2xl">
              <span v-if="currentRound">Draw #{{ String(currentRound.roundNumber || 0).padStart(3, '0') }}</span>
              <span v-else>Draws Scheduled Daily</span>
            </h3>
            <span v-if="currentRound?.roundCode" class="rounded-lg bg-white/15 px-2.5 py-0.5 font-mono text-xs font-bold">
              {{ currentRound.roundCode }}
            </span>
            <span
              v-if="currentRound?.phase"
              class="rounded-full bg-white px-2.5 py-0.5 text-xs font-bold text-emerald-800"
            >
              {{ formatPhase(currentRound.phase) }}
            </span>
          </div>
          <p v-if="currentRound?.endDatetime" class="text-sm text-emerald-50">
            Betting closes {{ clockTime(currentRound.endDatetime) }}
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-4">
          <div class="rounded-2xl bg-white/15 px-4 py-3 backdrop-blur-sm">
            <p class="text-[11px] font-bold uppercase tracking-wider text-emerald-100">Live Jackpot Pool</p>
            <p class="tabular mt-0.5 text-2xl font-bold">{{ moneyExact(liveState.jackpotPoolAmount ?? 0) }}</p>
            <p v-if="liveState.minJackpotStake" class="text-[11px] text-emerald-100">
              Qualifies on tickets ≥ {{ moneyExact(liveState.minJackpotStake) }}
            </p>
          </div>
          <RouterLink
            to="/dashboard/tickets?product=sureballs"
            class="btn bg-white text-emerald-800 hover:bg-emerald-50"
          >
            View Sure Balls Tickets
          </RouterLink>
        </div>
      </div>
    </section>

    <!-- Plain-English Agency Statement (Waterfall) -->
    <section class="card p-5 sm:p-6 space-y-5">
      <div class="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h3 class="text-lg font-bold text-navy-700 dark:text-white">Your Sure Balls Statement</h3>
          <p class="text-sm text-navy-400">
            How your agency balance is worked out for {{ fromDate }} to {{ toDate }}
          </p>
        </div>
        <span class="rounded-lg bg-brand-50 px-3 py-1 text-xs font-bold text-brand-600 dark:bg-brand-900/20 dark:text-brand-300">
          {{ fromDate }} to {{ toDate }}
        </span>
      </div>

      <div v-if="loading && !report" class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <span v-for="n in 6" :key="n" class="skeleton h-24 w-full rounded-2xl"></span>
      </div>

      <div v-else-if="reportError" class="rounded-2xl bg-red-50 p-4 text-sm font-semibold text-red-700 dark:bg-red-500/10 dark:text-red-300">
        {{ reportError }}
      </div>

      <template v-else-if="report">
        <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-6">
          <div class="rounded-2xl border border-gray-100 bg-gray-50/70 p-4 dark:border-navy-700 dark:bg-navy-900/50">
            <p class="eyebrow">1. Tickets Sold (Gross)</p>
            <p class="tabular mt-1 text-xl font-bold text-navy-700 dark:text-white">{{ moneyExact(report.grossSales) }}</p>
            <p class="mt-1 text-xs text-navy-400">{{ count(report.totalTickets) }} tickets booked</p>
          </div>

          <div class="rounded-2xl border border-gray-100 bg-gray-50/70 p-4 dark:border-navy-700 dark:bg-navy-900/50">
            <p class="eyebrow">2. Less Cancelled / Void</p>
            <p class="tabular mt-1 text-xl font-bold text-navy-700 dark:text-white">{{ moneyExact(report.cancelledAmount) }}</p>
            <p class="mt-1 text-xs text-navy-400">{{ count(report.cancelledTickets) }} refunded</p>
          </div>

          <div class="rounded-2xl border border-brand-200 bg-brand-50/60 p-4 dark:border-brand-500/30 dark:bg-brand-500/10">
            <p class="eyebrow text-brand-700 dark:text-brand-300">3. Net Sales</p>
            <p class="tabular mt-1 text-xl font-bold text-navy-700 dark:text-white">{{ moneyExact(report.netSales) }}</p>
            <p class="mt-1 text-xs text-navy-500 dark:text-navy-300">Gross minus cancelled</p>
          </div>

          <div class="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 dark:border-emerald-500/30 dark:bg-emerald-500/10">
            <p class="eyebrow text-emerald-700 dark:text-emerald-300">4. Less Your Commission</p>
            <p class="tabular mt-1 text-xl font-bold text-emerald-700 dark:text-emerald-300">{{ moneyExact(report.commissionEarned) }}</p>
            <p class="mt-1 text-xs text-emerald-700/80 dark:text-emerald-300/80">{{ report.sureballCommissionRate }}% of net sales</p>
          </div>

          <div class="rounded-2xl border border-gray-100 bg-gray-50/70 p-4 dark:border-navy-700 dark:bg-navy-900/50">
            <p class="eyebrow">5. Less Prizes Paid</p>
            <p class="tabular mt-1 text-xl font-bold text-navy-700 dark:text-white">{{ moneyExact(report.paidOutAmount) }}</p>
            <p class="mt-1 text-xs text-navy-400">
              {{ count(report.paidTickets) }} paid · Won {{ moneyExact(report.totalWonAmount) }}
            </p>
          </div>

          <div
            class="rounded-2xl border p-4"
            :class="report.netPayableToCompany < 0
              ? 'border-amber-300 bg-amber-50 dark:border-amber-500/40 dark:bg-amber-500/10'
              : 'border-navy-200 bg-navy-900 text-white dark:border-navy-600 dark:bg-navy-950'"
          >
            <p class="text-[11px] font-bold uppercase tracking-wider opacity-80">6. Net Payable</p>
            <p class="tabular mt-1 text-xl font-bold">{{ moneyExact(report.netPayableToCompany) }}</p>
            <p class="mt-1 text-xs opacity-85">
              {{ report.netPayableToCompany < 0 ? 'MaxiLotto owes your agency' : 'Due from agency after comm. & payouts' }}
            </p>
          </div>
        </div>

        <!-- Unclaimed & Jackpot Notice Strip -->
        <div
          v-if="report.unclaimedAmount > 0 || report.jackpotWonAmount > 0"
          class="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-sm dark:border-amber-500/30 dark:bg-amber-500/10"
        >
          <div class="flex flex-wrap items-center gap-4">
            <span v-if="report.unclaimedAmount > 0" class="font-semibold text-amber-900 dark:text-amber-200">
              Won &amp; Unclaimed at your agency:
              <strong class="tabular">{{ moneyExact(report.unclaimedAmount) }}</strong>
              ({{ count(Math.max(0, report.wonTickets - report.paidTickets)) }} ticket{{ Math.max(0, report.wonTickets - report.paidTickets) === 1 ? '' : 's' }} waiting for customer cashout)
            </span>
            <span v-if="report.jackpotWonAmount > 0" class="font-semibold text-emerald-800 dark:text-emerald-300">
              Jackpot Won at Agency: <strong class="tabular">{{ moneyExact(report.jackpotWonAmount) }}</strong>
            </span>
          </div>
          <RouterLink to="/dashboard/cashout" class="font-bold text-amber-800 underline dark:text-amber-200">
            Cashout winning ticket →
          </RouterLink>
        </div>
      </template>
    </section>

    <!-- Tabbed Views: By Day / By Round / Past Draw Results -->
    <section class="card p-5 sm:p-6 space-y-4">
      <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SegmentedControl v-model="activeTab" :options="TABS" label="Sure Balls view" />
        <p class="text-xs font-medium text-navy-400">
          <template v-if="activeTab === 'days'">Daily summary of Sure Balls sales at your agency</template>
          <template v-else-if="activeTab === 'rounds'">Individual 10-minute rounds where your agency booked tickets</template>
          <template v-else>Official Sure Balls draw results for verification with customers</template>
        </p>
      </div>

      <!-- Daily Breakdown -->
      <div v-if="activeTab === 'days'" class="overflow-x-auto">
        <div v-if="!report?.byDay?.length" class="py-10 text-center text-sm font-medium text-navy-400">
          No Sure Balls tickets booked at your agency between {{ fromDate }} and {{ toDate }}.
        </div>
        <table v-else class="w-full min-w-[720px] text-sm">
          <thead>
            <tr class="border-b border-gray-100 text-left text-xs font-bold uppercase tracking-wider text-navy-400 dark:border-navy-700">
              <th class="py-3 pr-4">Date</th>
              <th class="px-3 py-3 text-right">Tickets</th>
              <th class="px-3 py-3 text-right">Gross Sales</th>
              <th class="px-3 py-3 text-right">Cancelled</th>
              <th class="px-3 py-3 text-right">Net Sales</th>
              <th class="px-3 py-3 text-right">Commission</th>
              <th class="px-3 py-3 text-right">Won</th>
              <th class="px-3 py-3 text-right">Paid</th>
              <th class="px-3 py-3 text-right">Unclaimed</th>
              <th class="py-3 pl-3 text-right">Net Payable</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-100 dark:divide-navy-700">
            <tr v-for="row in report.byDay" :key="row.date">
              <td class="py-3 pr-4 font-bold text-navy-700 dark:text-white">{{ row.date }}</td>
              <td class="tabular px-3 py-3 text-right">{{ count(row.tickets) }}</td>
              <td class="tabular px-3 py-3 text-right">{{ moneyExact(row.grossSales) }}</td>
              <td class="tabular px-3 py-3 text-right text-navy-400">{{ moneyExact(row.cancelledAmount) }}</td>
              <td class="tabular px-3 py-3 text-right font-bold text-navy-700 dark:text-white">{{ moneyExact(row.netSales) }}</td>
              <td class="tabular px-3 py-3 text-right text-emerald-700 dark:text-emerald-300">{{ moneyExact(row.commissionEarned) }}</td>
              <td class="tabular px-3 py-3 text-right">{{ moneyExact(row.wonAmount) }}</td>
              <td class="tabular px-3 py-3 text-right">{{ moneyExact(row.paidAmount) }}</td>
              <td class="tabular px-3 py-3 text-right" :class="row.unclaimedAmount > 0 ? 'font-bold text-amber-600' : 'text-navy-400'">{{ moneyExact(row.unclaimedAmount) }}</td>
              <td class="tabular py-3 pl-3 text-right font-bold" :class="row.netPayableToCompany < 0 ? 'text-red-500' : 'text-navy-700 dark:text-white'">
                {{ moneyExact(row.netPayableToCompany) }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Round Breakdown -->
      <div v-else-if="activeTab === 'rounds'" class="overflow-x-auto">
        <div v-if="!report?.byRound?.length" class="py-10 text-center text-sm font-medium text-navy-400">
          No Sure Balls rounds with agency bets in this date range.
        </div>
        <table v-else class="w-full min-w-[780px] text-sm">
          <thead>
            <tr class="border-b border-gray-100 text-left text-xs font-bold uppercase tracking-wider text-navy-400 dark:border-navy-700">
              <th class="py-3 pr-4">Round</th>
              <th class="px-3 py-3">Status</th>
              <th class="px-3 py-3 text-right">Tickets</th>
              <th class="px-3 py-3 text-right">Cancelled</th>
              <th class="px-3 py-3 text-right">Net Sales</th>
              <th class="px-3 py-3 text-right">Commission</th>
              <th class="px-3 py-3 text-right">Won</th>
              <th class="px-3 py-3 text-right">Paid</th>
              <th class="py-3 pl-3 text-right">Net Payable</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-100 dark:divide-navy-700">
            <tr v-for="round in report.byRound" :key="round.dailyGameId">
              <td class="py-3 pr-4">
                <p class="font-bold text-navy-700 dark:text-white">
                  Draw #{{ String(round.roundNumber || 0).padStart(3, '0') }}
                </p>
                <p class="font-mono text-xs text-navy-400">{{ round.roundCode }} · {{ clockTime(round.drawTime) }}</p>
              </td>
              <td class="px-3 py-3">
                <span
                  class="rounded-full px-2.5 py-0.5 text-xs font-bold"
                  :class="round.isVoided
                    ? 'bg-red-100 text-red-700'
                    : round.phase === 'SETTLED'
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-gray-100 text-navy-600'"
                >
                  {{ formatPhase(round.phase) }}
                </span>
              </td>
              <td class="tabular px-3 py-3 text-right">{{ count(round.tickets) }}</td>
              <td class="tabular px-3 py-3 text-right text-navy-400">{{ moneyExact(round.cancelledAmount) }}</td>
              <td class="tabular px-3 py-3 text-right font-bold text-navy-700 dark:text-white">{{ moneyExact(round.netSales) }}</td>
              <td class="tabular px-3 py-3 text-right text-emerald-700 dark:text-emerald-300">{{ moneyExact(round.commissionEarned) }}</td>
              <td class="tabular px-3 py-3 text-right">{{ moneyExact(round.wonAmount) }}</td>
              <td class="tabular px-3 py-3 text-right">{{ moneyExact(round.paidAmount) }}</td>
              <td class="tabular py-3 pl-3 text-right font-bold" :class="round.netPayableToCompany < 0 ? 'text-red-500' : 'text-navy-700 dark:text-white'">
                {{ moneyExact(round.netPayableToCompany) }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Recent Official Results -->
      <div v-else class="space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center gap-2">
            <label for="draw-filter-date" class="text-xs font-bold uppercase tracking-wider text-navy-400">Results Date:</label>
            <input
              id="draw-filter-date"
              v-model="historyDate"
              type="date"
              class="rounded-xl border border-gray-200 bg-gray-50 px-3 py-1.5 text-sm font-semibold text-navy-700 dark:border-navy-700 dark:bg-navy-900 dark:text-white"
              @change="loadHistory"
            />
          </div>
          <span v-if="historyLoading" class="text-xs font-semibold text-navy-400">Loading draws…</span>
        </div>

        <div v-if="!historyItems.length && !historyLoading" class="py-10 text-center text-sm font-medium text-navy-400">
          No completed draws found for {{ historyDate }}.
        </div>

        <ul v-else class="divide-y divide-gray-100 dark:divide-navy-700">
          <li v-for="draw in historyItems" :key="draw.dailyGameId" class="py-3.5 space-y-2">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="flex flex-wrap items-center gap-2">
                <span class="font-bold text-navy-700 dark:text-white">Draw #{{ String(draw.roundNumber || 0).padStart(3, '0') }}</span>
                <span class="font-mono text-xs text-navy-400">{{ draw.roundCode }}</span>
                <span v-if="draw.isYellowScreen" class="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800">Yellow 2x</span>
                <span v-if="draw.isExtra5Triggered" class="rounded-full bg-purple-100 px-2 py-0.5 text-[11px] font-bold text-purple-800">+5 Balls</span>
                <span v-if="draw.jackpotCodeDrawn" class="rounded-full bg-emerald-100 px-2 py-0.5 font-mono text-[11px] font-bold text-emerald-800">
                  JP {{ draw.jackpotCodeDrawn }}
                </span>
              </div>
              <span class="text-xs font-medium text-navy-400">{{ draw.endDatetime ? clockTime(draw.endDatetime) : '' }}</span>
            </div>
            <div v-if="draw.winningOrder?.length" class="flex flex-wrap gap-1.5">
              <span
                v-for="(ball, idx) in draw.winningOrder"
                :key="`${draw.dailyGameId}-${ball}`"
                class="tabular inline-flex size-7 items-center justify-center rounded-full text-xs font-bold"
                :class="draw.cloverPositions?.includes(idx + 1)
                  ? 'bg-emerald-600 text-white ring-2 ring-emerald-300'
                  : 'bg-brand-50 text-brand-700 dark:bg-navy-900 dark:text-brand-300'"
                :title="draw.cloverPositions?.includes(idx + 1) ? `Clover at position ${idx + 1}` : `Position ${idx + 1}`"
              >
                {{ ball }}
              </span>
            </div>
          </li>
        </ul>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { format } from 'date-fns'
import DatePicker from 'vue-datepicker-next'
import 'vue-datepicker-next/index.css'
import AppIcon from '@/components/AppIcon.vue'
import SegmentedControl from '@/components/ui/SegmentedControl.vue'
import { useAuthStore } from '@/stores/auth'
import { agencyWords } from '@/services/agencyWords'
import { clockTime, count, moneyExact } from '@/services/format'
import { fetchSureballsHistory, fetchSureballsShopReport, fetchSureballsState } from '@/services/shopStats'

const authStore = useAuthStore()
const shopId = Number(authStore.user?.shopId ?? 0)

const todayStr = format(new Date(), 'yyyy-MM-dd')
const dateRange = ref<[string, string]>([todayStr, todayStr])
const fromDate = ref(todayStr)
const toDate = ref(todayStr)

const loading = ref(false)
const reportError = ref('')
const report = ref<any>(null)
const liveState = ref<any>(null)

const historyDate = ref(todayStr)
const historyItems = ref<any[]>([])
const historyLoading = ref(false)

const TABS = [
  { key: 'days', label: 'Daily Breakdown' },
  { key: 'rounds', label: 'Rounds With Bets' },
  { key: 'results', label: 'Official Draw Results' },
]
const activeTab = ref<'days' | 'rounds' | 'results'>('days')

const currentRound = computed(() => liveState.value?.currentRound ?? null)

const formatPhase = (phase?: string) => {
  switch (phase) {
    case 'OPEN': return 'Betting Open'
    case 'BETTING_CLOSED': return 'Drawing Soon'
    case 'DRAWING': return 'Drawing Live'
    case 'SETTLED': return 'Settled'
    case 'VOIDED': return 'Voided (Refunded)'
    default: return phase || 'Scheduled'
  }
}

const onDateChange = (val: unknown) => {
  if (Array.isArray(val) && val.length === 2 && val[0] && val[1]) {
    fromDate.value = String(val[0])
    toDate.value = String(val[1])
    void loadReport()
  }
}

const loadReport = async () => {
  if (!shopId || !fromDate.value || !toDate.value) return
  loading.value = true
  reportError.value = ''
  try {
    report.value = await fetchSureballsShopReport(shopId, {
      from: new Date(`${fromDate.value}T00:00:00`),
      to: new Date(`${toDate.value}T00:00:00`),
    })
  } catch (err: any) {
    reportError.value = agencyWords(err?.response?.data?.message) || err?.message || 'Could not load Sure Balls report.'
  } finally {
    loading.value = false
  }
}

const loadState = async () => {
  try {
    liveState.value = await fetchSureballsState()
  } catch {
    // Live draw card is informational; report works independently
  }
}

const loadHistory = async () => {
  historyLoading.value = true
  try {
    const res = await fetchSureballsHistory(1, 20, historyDate.value)
    historyItems.value = Array.isArray(res?.items) ? res.items : Array.isArray(res) ? res : []
  } catch {
    historyItems.value = []
  } finally {
    historyLoading.value = false
  }
}

const loadAll = async () => {
  await Promise.all([loadReport(), loadState(), loadHistory()])
}

onMounted(() => {
  void loadAll()
})
</script>
