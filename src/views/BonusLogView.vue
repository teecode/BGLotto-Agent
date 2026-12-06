<template>
  <div class="w-full space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
    <!-- Filters Section -->
    <div class="bg-white dark:bg-navy-800 rounded-3xl p-5 lg:p-6 shadow-sm border border-gray-100 dark:border-navy-700 w-full flex flex-col lg:flex-row lg:items-center justify-between gap-5">
      <div class="flex-shrink-0">
        <h2 class="text-xl lg:text-2xl font-bold text-navy-700 dark:text-white">Bonus Log</h2>
        <p class="text-navy-400 font-medium mt-1 text-sm lg:text-base">Review bonuses earned by cashiers</p>
      </div>
      
      <div class="flex flex-col sm:flex-row flex-wrap lg:flex-nowrap items-center gap-4 w-full lg:w-auto mt-2 lg:mt-0">
        
        <!-- Cashier Dropdown -->
        <div class="w-full sm:w-[200px]">
          <!-- Always a picker: while the names load it says so, instead of the header jumping around a spinner -->
          <select v-model="cashierName" :disabled="loading" aria-label="Cashier" class="w-full px-4 py-2.5 bg-gray-50 dark:bg-navy-900 border border-gray-200 dark:border-navy-700 rounded-xl text-sm text-navy-700 dark:text-white focus:ring-2 focus:ring-brand-500/20 transition-all outline-none cursor-pointer disabled:opacity-60">
            <option value="">{{ loading ? 'Loading cashiers...' : 'All cashiers' }}</option>
            <option v-for="cashier in cashierDets" :key="cashier.id" :value="cashier.username">
              {{ cashier.username }}
            </option>
          </select>
        </div>
        
        <!-- Zero Bonuses Filter -->
        <div class="flex items-center gap-2 px-2 w-full sm:w-auto justify-start">
            <input type="checkbox" id="filterZero" v-model="filterZeroBonuses" class="w-4 h-4 text-brand-600 bg-gray-100 border-gray-300 rounded focus:ring-brand-500 dark:focus:ring-brand-600 dark:ring-offset-gray-800 focus:ring-2 dark:bg-gray-700 dark:border-gray-600 cursor-pointer">
            <label for="filterZero" class="text-sm font-medium text-navy-700 dark:text-white cursor-pointer select-none">Hide Zero Bonuses</label>
        </div>

        <!-- Date Picker -->
        <div class="w-full sm:w-auto">
            <date-picker
            v-model:value="date"
            type="date"
            range
            placeholder="Select date range"
            value-type="format"
            format="YYYY-MM-DD"
            @change="updateDateFilter"
            class="custom-datepicker w-full"
            ></date-picker>
        </div>

      </div>
    </div>

    <!-- Headline figures: the totals of the rows below -->
    <FigureGrid :figures="figures" :loading="loading2 && !loadedOnce" />

    <!-- Content Card -->
    <div class="bg-white dark:bg-navy-800 rounded-3xl p-4 lg:p-6 shadow-sm border border-gray-100 dark:border-navy-700 w-full overflow-hidden">
        <div class="flex items-center justify-between mb-4">
            <h3 class="font-bold text-navy-700 dark:text-white">Bonus Log</h3>
            <div class="px-3 py-1 bg-brand-50 dark:bg-brand-900/20 text-brand-600 dark:text-brand-400 font-semibold rounded-lg text-sm">
                {{ startDate }} to {{ endDate }}
            </div>
        </div>
        
      <AppTable
        :header="bonusTableHeader"
        :fields="filteredBonuses"
        :loading="loading2"
        :empty="error"
      >
        <template #item-dateTo="{ dateTo }">{{ formatDateTime(dateTo) }}</template>
        <template #item-percentage="{ percentage }">{{ percentage }}%</template>
        <template #item-amount="{ amount }">{{ moneyExact(amount) }}</template>
        <template #item-stake="{ stake }">{{ moneyExact(stake) }}</template>
        <template #item-totalSales="row">
          <div>
            <span>{{ moneyExact(row.totalSales) }}</span>
            <span v-if="row.minimumSales > 0" class="block text-[10px] text-navy-400">Min {{ moneyExact(row.minimumSales) }}</span>
          </div>
        </template>
        <template #item-gameTypes="{ gameTypes }">{{ describeGameTypes(gameTypes) }}</template>
        <template #item-status="row">
          <span
            v-if="row.isApplied"
            class="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-700"
          >
            Credited
          </span>
          <span
            v-else-if="row.isFailed"
            :title="row.failedReason || 'Credit failed'"
            class="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-rose-100 text-rose-700"
          >
            Failed
          </span>
          <span
            v-else-if="!row.bonusApplicable"
            class="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-gray-100 text-gray-600"
          >
            Not Qualified
          </span>
          <span
            v-else
            class="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-100 text-amber-700"
          >
            Pending
          </span>
        </template>
      </AppTable>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, watchEffect, computed } from 'vue'
import axios from 'axios'
import { useSnackbar } from 'vue3-snackbar'
import { useAuthStore } from '../stores/auth'
import DatePicker from 'vue-datepicker-next'
import 'vue-datepicker-next/index.css'
import AppTable from '@/components/AppTable.vue'
import { format, startOfMonth, endOfMonth, subMonths } from 'date-fns'
import FigureGrid from '@/components/ui/FigureGrid.vue'
import { moneyExact } from '@/services/format'

const snackbar = useSnackbar()

// which games' net sales the bonus was worked out on (codes from the retail API's ShopBonusGameTypes)
const gameTypeLabels = { '590': '5/90', ACCUMULATOR: 'Accumulator', SUREBALLS: 'Sure Balls' }
const describeGameTypes = (codes) =>
  Array.isArray(codes) && codes.length ? codes.map((code) => gameTypeLabels[code] || code).join(' + ') : '-'
const authStore = useAuthStore()

let cashierDets = ref([])

const userId = ref(Number(authStore.user.shopId))

const prevMonth = subMonths(new Date(), 1)
const startOfPrev = format(startOfMonth(prevMonth), 'yyyy-MM-dd')
const endOfPrev = format(endOfMonth(prevMonth), 'yyyy-MM-dd')

let date = ref([startOfPrev, endOfPrev])
let loading = ref(false)
let error = ref(false)
let loading2 = ref(false)
let cashierName = ref('')
let filterZeroBonuses = ref(true)
let startDate = ref(startOfPrev)
let endDate = ref(endOfPrev)
const allBonuses = ref([])

let bonusTableHeader = reactive([
  { label: 'Date', key: 'dateTo' },
  { label: 'Cashier', key: 'cashierName' },
  { label: 'Terminal', key: 'terminalSerial' },
  { label: 'Gross Stake', key: 'stake' },
  { label: 'Qualifying Net Sales', key: 'totalSales' },
  { label: 'Games', key: 'gameTypes' },
  { label: 'Bonus %', key: 'percentage' },
  { label: 'Amount', key: 'amount' },
  { label: 'Status', key: 'status' }
])

const filteredBonuses = computed(() => {
    let result = allBonuses.value;
    if (cashierName.value) {
        result = result.filter(b => b.cashierName === cashierName.value);
    }
    return result;
})

// Stays false until the first answer, so the figures show placeholders only on arrival
const loadedOnce = ref(false)

const figures = computed(() => {
    const rows = filteredBonuses.value
    const sum = (key) => rows.reduce((total, row) => total + (Number(row[key]) || 0), 0)
    const cashiers = new Set(rows.map((row) => row.cashierName).filter(Boolean)).size
    return [
        { label: 'Bonus earned', value: moneyExact(sum('amount')) },
        { label: 'Sales counted', value: moneyExact(sum('totalSales')) },
        { label: 'Bonus entries', value: rows.length.toLocaleString('en-US') },
        { label: 'Cashiers', value: cashiers.toLocaleString('en-US') }
    ]
})

const updateDateFilter = () => {
  if (date.value && date.value[0] && date.value[1]) {
    startDate.value = date.value[0]
    endDate.value = date.value[1]
  }
}

const fetchCashiers = async () => {
  try {
    loading.value = true
    const res = await axios.get(`Retail/cashiers?ShopId=${userId.value}`)
    cashierDets.value = res.data.data
    loading.value = false
  } catch (err) {
    loading.value = false
    snackbar.add({
      type: 'error',
      text: `Please contact support ${err.message}`
    })
  }
}

const getBonusLog = async () => {
  try {
    loading2.value = true
    error.value = false
    const res = await axios.get(
      `RetailFinance/shop-bonus/history?DateFrom=${startDate.value}&DateTo=${endDate.value}&IgnoreZeroBonuses=${filterZeroBonuses.value}`
    )
    allBonuses.value = res.data.data || []
    if (allBonuses.value.length === 0) {
      error.value = true
    }
    loading2.value = false
    loadedOnce.value = true
  } catch (err) {
    console.log(err)
    allBonuses.value = []
    loading2.value = false
    loadedOnce.value = true
    error.value = true
  }
}

const formatDateTime = (dateString) => {
    if (!dateString) return '';
    return format(new Date(dateString), 'MMM dd, yyyy');
}

onMounted(() => {
  fetchCashiers()
})

watchEffect(() => {
  getBonusLog()
})
</script>

<style scoped></style>
