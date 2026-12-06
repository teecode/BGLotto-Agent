<template>
  <div class="w-full space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
    <!-- Header Card -->
    <header class="bg-white dark:bg-navy-800 rounded-3xl p-6 shadow-sm border border-gray-100 dark:border-navy-700 w-full flex flex-col xl:flex-row xl:items-center justify-between gap-4">
      <div>
        <h2 class="text-2xl font-bold text-navy-700 dark:text-white">Cashier Reports</h2>
        <p class="text-navy-400 font-medium mt-1">Sales, commission and counter payouts by cashier and terminal</p>
      </div>

      <div class="flex flex-wrap items-center gap-3 w-full xl:w-auto">
        <SegmentedControl v-model="productFilter" :options="PRODUCT_TABS" label="Product filter" />
        <div class="w-full sm:w-[180px]">
          <select v-model="cashierId" :disabled="loading" aria-label="Cashier" class="w-full px-4 py-2.5 bg-gray-50 dark:bg-navy-900 border border-gray-200 dark:border-navy-700 rounded-xl text-sm text-navy-700 dark:text-white focus:ring-2 focus:ring-brand-500/20 transition-all outline-none cursor-pointer disabled:opacity-60">
            <option value="">{{ loading ? 'Loading cashiers...' : 'All cashiers' }}</option>
            <option v-for="cashier in cashierDets" :key="cashier.id" :value="cashier.id">
              {{ cashier.username }}
            </option>
          </select>
        </div>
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

    <!-- Headline figures -->
    <FigureGrid :figures="figures" :loading="loading2 && !loadedOnce" />

    <!-- Content Card -->
    <div class="bg-white dark:bg-navy-800 rounded-3xl p-4 lg:p-6 shadow-sm border border-gray-100 dark:border-navy-700 w-full overflow-hidden">
      <div class="flex flex-wrap items-center justify-between gap-2 mb-4">
        <h3 class="font-bold text-navy-700 dark:text-white">Cashier Report</h3>
        <div class="px-3 py-1 bg-brand-50 dark:bg-brand-900/20 text-brand-600 dark:text-brand-400 font-semibold rounded-lg text-sm">
          {{ startDate }} to {{ endDate }}
        </div>
      </div>

      <AppTable
        :header="cashierTableHeader"
        :fields="filteredCashiers"
        :loading="loading2"
        :empty="filteredCashiers.length === 0 && !loading2"
      >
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
import { ref, computed, onMounted, watchEffect } from 'vue'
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

const cashierDets = ref([])
const userId = ref(Number(authStore.user.shopId))

const todayStr = format(new Date(), 'yyyy-MM-dd')
const date = ref([todayStr, todayStr])
const loading = ref(false)
const loading2 = ref(false)
const cashierId = ref('')
const productFilter = ref('all')
const startDate = ref(todayStr)
const endDate = ref(todayStr)
const selectedCashier = ref([])
const loadedOnce = ref(false)

const cashierTableHeader = computed(() =>
  buildProductTableHeader(
    [
      { label: 'Cashier', key: 'customerUsername' },
      { label: 'Terminal ID', key: 'terminal' },
    ],
    productFilter.value
  )
)

const filteredCashiers = computed(() => projectRowsForProduct(selectedCashier.value, productFilter.value))
const figures = computed(() => buildFiguresFromSummary(selectedCashier.value, productFilter.value))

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
    cashierDets.value = res.data.data || []
  } catch (err) {
    snackbar.add({ type: 'error', text: `Please contact support ${err.message}` })
  } finally {
    loading.value = false
  }
}

const getCashierDetails = async () => {
  try {
    loading2.value = true
    const res = await axios.get(
      `report/customerterminal/dailygame?fromDate=${startDate.value}&toDate=${endDate.value}&shopCode=${authStore.user.shopCode}&CashierId=${cashierId.value}`
    )
    selectedCashier.value = res.data.items || []
  } catch (err) {
    console.error(err)
    selectedCashier.value = []
  } finally {
    loading2.value = false
    loadedOnce.value = true
  }
}

onMounted(() => {
  fetchCashiers()
})

watchEffect(() => {
  getCashierDetails()
})
</script>
