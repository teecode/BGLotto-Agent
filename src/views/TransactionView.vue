<template>
  <div class="w-full space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
    <!-- Filters Header -->
    <header class="bg-white dark:bg-navy-800 rounded-3xl p-6 shadow-sm border border-gray-100 dark:border-navy-700">
      <div class="flex flex-col md:flex-row items-center justify-between gap-6">
        <div>
          <h2 class="text-2xl font-bold text-navy-700 dark:text-white">Wallet Transactions</h2>
          <p class="text-navy-400 font-medium">Credits and debits in your agency wallet across any date range</p>
        </div>

        <div class="flex items-center gap-4 w-full md:w-auto">
          <date-picker
            v-model:value="dateRange"
            type="date"
            range
            placeholder="Select date range"
            value-type="format"
            format="YYYY-MM-DD"
            @change="updateDateFilter"
            class="custom-datepicker w-full md:w-auto"
          ></date-picker>
        </div>
      </div>
    </header>

    <FigureGrid :figures="figures" :loading="loading && !loadedOnce" />

    <!-- Table Section -->
    <div class="bg-white dark:bg-navy-800 rounded-3xl p-4 lg:p-6 shadow-sm border border-gray-100 dark:border-navy-700">
      <AppTable
        :header="ticketsTableHeader"
        :fields="transactions"
        :loading="loading"
        :dataCount="transactions.length"
        :empty="error"
      >
        <template #item-date="{ date }">
          <div class="space-y-0.5">
            <span class="font-bold text-navy-700 dark:text-navy-200">
              {{ format(new Date(date), 'dd MMM, yyyy') }}
            </span>
            <p class="text-[10px] text-navy-400">{{ format(new Date(date), 'hh:mm a') }}</p>
          </div>
        </template>

        <template #item-amount="row">
          <span :class="isCredit(row) ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'" class="font-bold text-base tabular">
            {{ isCredit(row) ? '+' : '−' }}{{ moneyExact(Math.abs(Number(row.amount) || 0)) }}
          </span>
        </template>

        <template #item-balanceBefore="{ balanceBefore }">
          <span class="text-navy-400 font-medium tabular">{{ moneyExact(balanceBefore) }}</span>
        </template>

        <template #item-balanceAfter="{ balanceAfter }">
          <span class="text-navy-700 dark:text-white font-bold tabular">{{ moneyExact(balanceAfter) }}</span>
        </template>

        <template #item-description="{ description }">
          <span class="text-xs text-navy-500 dark:text-navy-300 max-w-[260px] block whitespace-normal">{{ description || '—' }}</span>
        </template>

        <template #item-transactionCategoryName="{ transactionCategoryName }">
          <span class="inline-flex items-center px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-gray-100 dark:bg-navy-900 text-navy-500 dark:text-navy-300">
            {{ transactionCategoryName }}
          </span>
        </template>

        <template #item-postedByFullName="{ postedByFullName }">
          <div class="flex items-center gap-2">
            <div class="size-8 rounded-full bg-brand-500/10 flex items-center justify-center text-brand-500 text-[10px] font-bold">
              {{ (postedByFullName || '?').charAt(0) }}
            </div>
            <span class="text-sm font-medium">{{ postedByFullName || 'System' }}</span>
          </div>
        </template>
      </AppTable>
    </div>
  </div>
</template>

<script setup>
import { moneyExact, count } from '@/services/format'
import { ref, reactive, computed, watchEffect } from 'vue'
import axios from 'axios'
import { useSnackbar } from 'vue3-snackbar'
import { useAuthStore } from '@/stores/auth'
import { agencyWords } from '@/services/agencyWords'
import { format } from 'date-fns'
import DatePicker from 'vue-datepicker-next'
import 'vue-datepicker-next/index.css'
import AppTable from '@/components/AppTable.vue'
import FigureGrid from '@/components/ui/FigureGrid.vue'

const snackbar = useSnackbar()
const authStore = useAuthStore()

const userId = ref(Number(authStore.user.shopId))
const todayStr = format(new Date(), 'yyyy-MM-dd')
const dateRange = ref([todayStr, todayStr])
const startDate = ref(todayStr)
const endDate = ref(todayStr)
const transactions = ref([])
const loading = ref(false)
const loadedOnce = ref(false)
const error = ref(false)

const ticketsTableHeader = reactive([
  { label: 'Date', key: 'date' },
  { label: 'Amount', key: 'amount' },
  { label: 'Balance Before', key: 'balanceBefore' },
  { label: 'Balance After', key: 'balanceAfter' },
  { label: 'Transaction type', key: 'transactionCategoryName' },
  { label: 'Description', key: 'description' },
  { label: 'Posted', key: 'postedByFullName' },
])

const isCredit = (row) => {
  const after = Number(row?.balanceAfter)
  const before = Number(row?.balanceBefore)
  if (!Number.isNaN(after) && !Number.isNaN(before) && after !== before) {
    return after > before
  }
  return Number(row?.amount) >= 0
}

const figures = computed(() => {
  const rows = transactions.value
  const credits = rows.filter(isCredit).reduce((s, r) => s + Math.abs(Number(r.amount) || 0), 0)
  const debits = rows.filter((r) => !isCredit(r)).reduce((s, r) => s + Math.abs(Number(r.amount) || 0), 0)
  const net = credits - debits
  return [
    { label: 'Entries', value: count(rows.length) },
    { label: 'Total Credits', value: moneyExact(credits) },
    { label: 'Total Debits', value: moneyExact(debits) },
    { label: 'Net Wallet Change', value: moneyExact(net), negative: net < 0 },
  ]
})

const updateDateFilter = () => {
  if (!dateRange.value || !dateRange.value[0] || !dateRange.value[1]) return
  startDate.value = dateRange.value[0]
  endDate.value = dateRange.value[1]
}

const fetchTransactions = async () => {
  try {
    loading.value = true
    error.value = false
    const res = await axios.get(
      `report/ShopWalletTransactionsReport?ShopId=${userId.value}&Date=${startDate.value}&ToDate=${endDate.value}`
    )
    const rows = Array.isArray(res.data) ? res.data : (res.data?.data ?? [])
    // Saved descriptions and type names say "shop"; rewritten here so the search matches what is shown
    transactions.value = rows.map((row) => ({
      ...row,
      description: agencyWords(row.description),
      transactionCategoryName: agencyWords(row.transactionCategoryName),
    }))
    error.value = transactions.value.length === 0
  } catch (err) {
    transactions.value = []
    error.value = true
    snackbar.add({
      type: 'error',
      text: `Please contact support ${err.message}`
    })
  } finally {
    loading.value = false
    loadedOnce.value = true
  }
}

watchEffect(() => {
  fetchTransactions()
})
</script>

<style scoped></style>
