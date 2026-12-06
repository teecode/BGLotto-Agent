<template>
  <div class="w-full space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
    <!-- Header Card -->
    <header class="bg-white dark:bg-navy-800 rounded-3xl p-6 shadow-sm border border-gray-100 dark:border-navy-700 w-full flex flex-col lg:flex-row lg:items-center justify-between gap-4">
      <div>
        <h2 class="text-2xl font-bold text-navy-700 dark:text-white">Game Statistics</h2>
        <p class="mt-1 text-sm font-medium text-navy-400">
          Performance by game · {{ yesterday }} to {{ today }}
        </p>
      </div>

      <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <SegmentedControl v-model="productFilter" :options="PRODUCT_TABS" label="Product filter" />
        <date-picker
          @change="updateDate"
          v-model:value="setNewDate"
          type="date"
          placeholder="Select date range"
          range
          value-type="format"
          format="YYYY-MM-DD"
          class="custom-datepicker w-full sm:w-auto"
        />
      </div>
    </header>

    <!-- Headline figures -->
    <FigureGrid :figures="figures" :loading="loading && !loadedOnce" />

    <!-- Content Card -->
    <div class="bg-white dark:bg-navy-800 rounded-3xl p-4 lg:p-6 shadow-sm border border-gray-100 dark:border-navy-700 w-full overflow-hidden">
      <div class="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div>
          <h3 class="font-bold text-navy-700 dark:text-white">Game Breakdown</h3>
          <p class="text-xs text-navy-400">All games including Sure Balls across the selected date range</p>
        </div>
        <div class="px-3 py-1 bg-brand-50 dark:bg-brand-900/20 text-brand-600 dark:text-brand-400 font-semibold rounded-lg text-sm">
          {{ yesterday }} to {{ today }}
        </div>
      </div>

      <AppTable
        :header="tableHeader"
        :fields="filteredRows"
        :loading="loading"
        :empty="filteredRows.length === 0 && !loading"
      >
        <template #item-gameName="{ gameName, sureballSales }">
          <div class="flex items-center gap-2">
            <span class="font-bold text-navy-700 dark:text-white">{{ gameName }}</span>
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
          <span :class="balance < 0 ? 'text-red-500' : 'text-green-600 dark:text-green-400'" class="font-bold">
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
import { useAuthStore } from '@/stores/auth'
import { format } from 'date-fns'
import DatePicker from 'vue-datepicker-next'
import 'vue-datepicker-next/index.css'
import AppTable from '@/components/AppTable.vue'
import FigureGrid from '@/components/ui/FigureGrid.vue'
import SegmentedControl from '@/components/ui/SegmentedControl.vue'
import { moneyExact } from '@/services/format'
import {
  PRODUCT_TABS,
  buildFiguresFromSummary,
  buildProductTableHeader,
  projectRowsForProduct,
} from '@/services/reportProducts'

const authStore = useAuthStore()
const snackbar = useSnackbar()
const todayStr = format(new Date(), 'yyyy-MM-dd')
const today = ref(todayStr)
const yesterday = ref(todayStr)
const setNewDate = ref([todayStr, todayStr])

const loading = ref(false)
const loadedOnce = ref(false)
const productFilter = ref('all')

const shopStats = ref({})
const rawRows = ref([])
const userCode = ref(authStore.user.shopCode)

const tableHeader = computed(() =>
  buildProductTableHeader([{ label: 'Game', key: 'gameName' }], productFilter.value)
)

const filteredRows = computed(() => projectRowsForProduct(rawRows.value, productFilter.value))

const figures = computed(() =>
  buildFiguresFromSummary(rawRows.value, productFilter.value, productFilter.value === 'all' ? shopStats.value : undefined)
)

const updateDate = () => {
  if (setNewDate.value && setNewDate.value.length === 2) {
    yesterday.value = setNewDate.value[0]
    today.value = setNewDate.value[1]
  }
}

const fetchStats = async () => {
  try {
    loading.value = true
    const res = await axios.get(
      `report/DailyGameReportByShop?FromDate=${yesterday.value}&ToDate=${today.value}&ShopCode=${userCode.value}`
    )
    shopStats.value = res.data || {}
    rawRows.value = Array.isArray(res.data?.items) ? res.data.items : []
  } catch (err) {
    console.error(err)
    snackbar.add({ type: 'error', text: `Failed to load stats: ${err.message}` })
  } finally {
    loading.value = false
    loadedOnce.value = true
  }
}

watchEffect(() => {
  fetchStats()
})
</script>
