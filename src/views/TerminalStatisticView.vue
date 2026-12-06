<template>
  <div class="w-full space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
    <!-- Header Card -->
    <header class="bg-white dark:bg-navy-800 rounded-3xl p-6 shadow-sm border border-gray-100 dark:border-navy-700 w-full flex flex-col lg:flex-row lg:items-center justify-between gap-4">
      <div>
        <h2 class="text-2xl font-bold text-navy-700 dark:text-white">Terminal Statistics</h2>
        <p class="text-navy-400 font-medium mt-1">Sales and cashouts broken down by terminal and game</p>
      </div>

      <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <SegmentedControl v-model="productFilter" :options="PRODUCT_TABS" label="Product filter" />
        <date-picker
          v-model:value="date"
          type="date"
          range
          placeholder="Select date range"
          value-type="format"
          format="YYYY-MM-DD"
          @change="updateDateFilter"
          class="custom-datepicker w-full sm:w-auto"
        />
      </div>
    </header>

    <!-- Terminals at risk of repossession banner -->
    <div v-if="inoperativeTerminals.length > 0" class="rounded-3xl border border-amber-300 bg-amber-50 p-4 dark:border-amber-500/40 dark:bg-amber-500/10 sm:p-5">
      <div class="flex items-start gap-3">
        <svg class="mt-0.5 size-6 text-amber-600 dark:text-amber-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/>
        </svg>
        <div class="min-w-0 flex-1">
          <h3 class="font-bold text-amber-900 dark:text-amber-200">
            {{ inoperativeTerminals.length === 1 ? '1 Inactive Terminal Flagged' : `${inoperativeTerminals.length} Inactive Terminals Flagged` }}
          </h3>
          <p class="mt-0.5 text-sm text-amber-800 dark:text-amber-200/80">
            Terminals with sales below ₦5,000 in the last 7 days are flagged for retrieval. Please ensure active sales on these devices.
          </p>
          <ul class="mt-3 flex flex-wrap gap-2">
            <li v-for="terminal in inoperativeTerminals" :key="terminal.terminalSerial" class="rounded-xl border border-amber-200 bg-white px-3 py-2 text-sm dark:border-amber-500/30 dark:bg-navy-800 shadow-sm">
              <p class="font-bold text-navy-700 dark:text-white">Terminal #{{ terminal.terminalSerial }}</p>
              <p class="text-xs text-navy-400">{{ terminal.cashierName || 'Unassigned' }} · {{ moneyExact(terminal.totalSales) }} turnover</p>
            </li>
          </ul>
        </div>
      </div>
    </div>

    <!-- Headline figures -->
    <FigureGrid :figures="figures" :loading="loading2 && !loadedOnce" />

    <!-- Content Card -->
    <div class="bg-white dark:bg-navy-800 rounded-3xl p-4 lg:p-6 shadow-sm border border-gray-100 dark:border-navy-700 w-full overflow-hidden">
      <div class="flex flex-wrap items-center justify-between gap-2 mb-4">
        <h3 class="font-bold text-navy-700 dark:text-white">Terminal &amp; Game Breakdown</h3>
        <div class="px-3 py-1 bg-brand-50 dark:bg-brand-900/20 text-brand-600 dark:text-brand-400 font-semibold rounded-lg text-sm">
          {{ startDate }} to {{ endDate }}
        </div>
      </div>

      <AppTable :header="terminalTableHeader" :fields="filteredTerminals" :loading="loading2" :empty="filteredTerminals.length === 0 && !loading2">
        <template #item-gameName="{ gameName, sureballSales }">
          <div class="flex items-center gap-2">
            <span class="font-semibold text-navy-700 dark:text-white">{{ gameName || '—' }}</span>
            <span
              v-if="Number(sureballSales) > 0 || String(gameName).toUpperCase().includes('SURE BALL')"
              class="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-800"
            >
              Sure Balls
            </span>
          </div>
        </template>
        <template #item-grossSales="{ grossSales }">{{ moneyExact(grossSales) }}</template>
        <template #item-cancelled="{ cancelled }">{{ moneyExact(cancelled) }}</template>
        <template #item-netSales="{ netSales }"><span class="font-bold">{{ moneyExact(netSales) }}</span></template>
        <template #item-commission="{ commission }">{{ moneyExact(commission) }}</template>
        <template #item-paid="{ paid }">{{ moneyExact(paid) }}</template>
        <template #item-claimedCount="{ claimedCount }">{{ claimedCount ?? 0 }}</template>
        <template #item-balance="{ balance }">
          <span :class="balance < 0 ? 'text-red-600 dark:text-red-400' : 'text-green-600 dark:text-green-400'" class="font-bold">
            {{ moneyExact(balance) }}
          </span>
        </template>
      </AppTable>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watchEffect } from 'vue'
import axios from 'axios'
import { useSnackbar } from 'vue3-snackbar'
import { useAuthStore } from '../stores/auth'
import DatePicker from 'vue-datepicker-next'
import 'vue-datepicker-next/index.css'
import AppTable from '@/components/AppTable.vue'
import SegmentedControl from '@/components/ui/SegmentedControl.vue'
import { format } from 'date-fns'
import FigureGrid from '@/components/ui/FigureGrid.vue'
import { moneyExact } from '@/services/format'
import {
  PRODUCT_TABS,
  buildFiguresFromSummary,
  buildProductTableHeader,
  projectRowsForProduct,
} from '@/services/reportProducts'

const snackbar = useSnackbar()
const authStore = useAuthStore()

const todayStr = format(new Date(), 'yyyy-MM-dd')
const date = ref([todayStr, todayStr])
const loading2 = ref(false)
const productFilter = ref('all')
const startDate = ref(todayStr)
const endDate = ref(todayStr)
const terminals = ref([])
const loadedOnce = ref(false)

const terminalTableHeader = computed(() =>
  buildProductTableHeader(
    [
      { label: 'Terminal ID', key: 'terminal' },
      { label: 'Game', key: 'gameName' },
    ],
    productFilter.value
  )
)

const filteredTerminals = computed(() => projectRowsForProduct(terminals.value, productFilter.value))

const figures = computed(() => {
  const active = new Set(filteredTerminals.value.map((row) => row.terminal)).size
  return [
    { label: 'Active terminals', value: active.toLocaleString('en-US') },
    ...buildFiguresFromSummary(terminals.value, productFilter.value),
  ]
})

const updateDateFilter = () => {
  if (date.value && date.value[0] && date.value[1]) {
    startDate.value = date.value[0]
    endDate.value = date.value[1]
  }
}

const fetchTerminalStats = async () => {
  try {
    loading2.value = true
    const res = await axios.get(`report/terminal/dailygame?fromDate=${startDate.value}&toDate=${endDate.value}&shopCode=${authStore.user.shopCode}`)
    terminals.value = res.data.items || []
  } catch (err) {
    console.error(err)
    terminals.value = []
    snackbar.add({ type: 'error', text: `Failed to load stats: ${err.message}` })
  } finally {
    loading2.value = false
    loadedOnce.value = true
  }
}

const inoperativeTerminals = ref([])

const fetchInoperativeTerminals = async () => {
  try {
    const shopId = authStore.user?.shopId || authStore.user?.shop
    if (!shopId) return
    const res = await axios.get(`report/terminals/inoperative-warning?shopId=${shopId}&days=7&threshold=5000`)
    inoperativeTerminals.value = Array.isArray(res.data) ? res.data : []
  } catch (err) {
    console.error('Error fetching inoperative terminals', err)
  }
}

watchEffect(() => {
  fetchTerminalStats()
  fetchInoperativeTerminals()
})
</script>
