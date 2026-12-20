<template>
  <div class="w-full space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
    <!-- Filters Header -->
    <header class="bg-white dark:bg-navy-800 rounded-3xl p-6 shadow-sm border border-gray-100 dark:border-navy-700">
      <div class="flex flex-col md:flex-row items-center justify-between gap-6">
        <div>
          <h2 class="text-2xl font-bold text-navy-700 dark:text-white">Ticket History</h2>
          <p class="text-navy-400 font-medium">View and manage agency ticket records</p>
        </div>
        
        <div class="flex flex-wrap items-center gap-3 w-full md:w-auto">
          <div class="min-w-[140px]">
            <input
              v-model.trim="ticketIdQuery"
              type="search"
              inputmode="numeric"
              placeholder="Ticket ID..."
              aria-label="Search by Ticket ID"
              class="w-full px-3.5 py-2.5 bg-gray-50 dark:bg-navy-900 border-none rounded-xl text-sm text-navy-700 dark:text-white focus:ring-2 focus:ring-brand-500/20 transition-all outline-none"
            />
          </div>

          <div class="min-w-[140px]">
            <select
              v-model="selectedProduct"
              aria-label="Product"
              class="w-full px-3.5 py-2.5 bg-gray-50 dark:bg-navy-900 border-none rounded-xl text-sm text-navy-700 dark:text-white focus:ring-2 focus:ring-brand-500/20 transition-all outline-none cursor-pointer"
            >
              <option value="">All Products</option>
              <option value="1">5/90 Single</option>
              <option value="2">Accumulator</option>
              <option value="3">Sure Balls</option>
            </select>
          </div>

          <div class="min-w-[140px]">
            <select
              v-model="selectedStatus"
              aria-label="Status"
              class="w-full px-3.5 py-2.5 bg-gray-50 dark:bg-navy-900 border-none rounded-xl text-sm text-navy-700 dark:text-white focus:ring-2 focus:ring-brand-500/20 transition-all outline-none cursor-pointer"
            >
              <option value="">All Statuses</option>
              <option value="1">Undecided</option>
              <option value="2">Won (Unclaimed)</option>
              <option value="5">Paid</option>
              <option value="3">Lost</option>
              <option value="4">Cancelled</option>
            </select>
          </div>

          <div class="min-w-[170px]">
            <select 
              v-model="selectedCashier"
              aria-label="Cashier"
              class="w-full px-3.5 py-2.5 bg-gray-50 dark:bg-navy-900 border-none rounded-xl text-sm text-navy-700 dark:text-white focus:ring-2 focus:ring-brand-500/20 transition-all outline-none cursor-pointer"
            >
              <option value="">All Cashiers</option>
              <option v-for="cash in cashierDets" :key="cash.id" :value="cash.id">
                {{ cash.firstname }} {{ cash.lastname }}
              </option>
            </select>
          </div>

          <div v-if="showApiTools" class="min-w-[180px]">
            <input
              v-model.trim="apiSearchQuery"
              type="search"
              placeholder="API Player (name/email/ref)"
              aria-label="Search by API player"
              class="w-full px-3.5 py-2.5 bg-gray-50 dark:bg-navy-900 border-none rounded-xl text-sm text-navy-700 dark:text-white focus:ring-2 focus:ring-brand-500/20 transition-all outline-none"
            />
          </div>

          <label v-if="showApiTools" class="inline-flex items-center gap-2 px-3 py-2 bg-gray-50 dark:bg-navy-900 rounded-xl text-xs font-semibold text-navy-700 dark:text-white cursor-pointer">
            <input v-model="apiOnlyFilter" type="checkbox" class="rounded border-gray-300 text-brand-500 focus:ring-brand-500" />
            <span>API only</span>
          </label>

          <button
            v-if="apiCustomerIdFilter"
            type="button"
            class="inline-flex items-center gap-1 rounded-xl bg-brand-50 px-3 py-2 text-xs font-semibold text-brand-700 hover:bg-brand-100 dark:bg-brand-500/20 dark:text-brand-300"
            @click="clearApiCustomerFilter"
          >
            <span>Customer #{{ apiCustomerIdFilter }}</span>
            <span>×</span>
          </button>
          
          <div>
            <date-picker 
              v-model:value="today" 
              type="date" 
              placeholder="Select date" 
              value-type="format"
              format="YYYY-MM-DD"
              class="custom-datepicker"
            ></date-picker>
          </div>
        </div>
      </div>
    </header>

    <!-- Summary Section -->
    <FigureGrid v-if="totalData !== null" :figures="summary" />

    <!-- Content Card -->
    <div class="bg-white dark:bg-navy-800 rounded-3xl p-4 lg:p-6 shadow-sm border border-gray-100 dark:border-navy-700">
      <AppTable 
        :header="ticketsTableHeader" 
        :fields="tickets" 
        :loading="loading || loadingTickets"
        :paginated="true"
        :currentPage="page"
        @pageChange="updatePage"
        :totalPages="totalPages" 
        :pageSize="pageSize" 
        :totalRecords="totalData"
        :dataCount="tickets.length" 
        :empty="error"
        @rowClicked="openShowModal"
      >
        <template #item-gameDate="{ gameDate }">
          <span class="font-bold text-navy-700 dark:text-navy-200">
            {{ format(new Date(gameDate), 'dd MMM, yyyy') }}
          </span>
          <p class="text-[10px] text-navy-400">{{ format(new Date(gameDate), 'hh:mm a') }}</p>
        </template>
        
        <template #item-game="item">
          <div class="space-y-0.5">
            <div class="flex flex-wrap items-center gap-2">
              <div class="size-2 rounded-full bg-brand-500"></div>
              <span class="font-bold">{{ item.game?.name || '—' }}</span>
              <span
                v-if="sureballRoundNumber(item)"
                class="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-mono font-bold"
              >
                Draw #{{ String(sureballRoundNumber(item)).padStart(3, '0') }}
              </span>
            </div>
            <p v-if="item.sureballRoundCode" class="text-[11px] font-mono text-emerald-700 pl-4">{{ item.sureballRoundCode }}</p>
            <p v-if="item.sureballJackpotCode" class="text-[11px] font-mono font-semibold text-amber-600 pl-4">JP {{ item.sureballJackpotCode }}</p>
          </div>
        </template>

        <template #item-amount="{ amount }">
          <span class="font-bold">{{ moneyExact(amount) }}</span>
        </template>

        <template #item-wonAmount="{ wonAmount }">
          <span class="font-bold tabular" :class="Number(wonAmount) > 0 ? 'text-emerald-600' : 'text-navy-400'">
            {{ moneyExact(wonAmount || 0) }}
          </span>
        </template>

        <template #item-status="{ status }">
          <span
            class="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider"
            :class="statusBadgeClass(status?.name)"
          >
            {{ status?.name || '—' }}
          </span>
        </template>

        <template #item-terminalSerial="{ terminalSerial }">
          <span class="font-mono text-xs text-navy-500 dark:text-navy-300">{{ terminalSerial || '—' }}</span>
        </template>

        <template #item-playedBy="item">
          <div class="space-y-1">
            <span class="text-sm font-medium text-navy-700 dark:text-navy-100">{{ item.playedBy || '—' }}</span>
            <button
              v-if="item.apiCustomerId"
              type="button"
              class="block rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-semibold text-brand-700 hover:bg-brand-100 dark:bg-brand-500/20 dark:text-brand-300"
              @click.stop="filterByApiCustomer(item)"
            >
              API · {{ item.apiCustomerName || `#${item.apiCustomerId}` }}
            </button>
          </div>
        </template>



        <template #item-view="item">
          <button 
            @click.stop="openShowModal(item)"
            class="px-4 py-2 bg-brand-50 hover:bg-brand-100 dark:bg-navy-900 dark:hover:bg-navy-700 text-brand-500 font-bold rounded-xl text-xs transition-all active:scale-[0.95]"
          >
            View Ticket
          </button>
        </template>
      </AppTable>
    </div>

    <!-- Ticket Modal -->
    <Modal :show="showModal" @close="closeModal" maxWidth="max-w-6xl">
      <template v-slot:title>
        <div class="flex items-center justify-between">
          <h5 class="text-xl font-bold text-navy-700 dark:text-white">Ticket Details</h5>
          <button @click="closeModal" class="p-2 hover:bg-gray-100 dark:hover:bg-navy-700 rounded-full transition-colors text-navy-400">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="size-6">
              <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </template>

      <template v-slot:description>
        <div class="mt-6 space-y-6">
          <div v-if="ticketDetails" class="relative overflow-hidden flex flex-col items-center bg-white dark:bg-navy-900 p-8 rounded-sm shadow-2xl border-2 border-dashed border-gray-300 dark:border-navy-600 max-w-md mx-auto text-navy-800 dark:text-white">
            
            <div class="w-full text-center border-b-2 border-dashed border-gray-200 dark:border-navy-700 pb-6 mb-6">
               <h3 class="text-2xl font-black tracking-widest uppercase text-navy-900 dark:text-white">MaxiLotto</h3>
               <p class="text-sm font-bold text-navy-500 dark:text-navy-400 mt-1 uppercase">Official Ticket Receipt</p>
               <div class="mt-3 flex flex-wrap items-center justify-center gap-2">
                 <span class="text-xs font-bold text-navy-700 dark:text-white">{{ ticketDetails.game?.name || 'Game' }}</span>
                 <span
                   v-if="sureballRoundNumber(ticketDetails)"
                   class="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-xs font-mono font-bold"
                 >
                   Draw #{{ String(sureballRoundNumber(ticketDetails)).padStart(3, '0') }}
                 </span>
                 <span v-if="ticketDetails.status?.name" class="px-2 py-0.5 rounded bg-gray-100 text-gray-700 text-[10px] font-bold uppercase">
                   {{ ticketDetails.status.name }}
                 </span>
               </div>
               <p class="text-xs text-navy-500 dark:text-navy-400 mt-2 font-mono">
                 ID: #{{ ticketDetails.id }}
                 <span v-if="ticketDetails.sureballRoundCode"> · {{ ticketDetails.sureballRoundCode }}</span>
               </p>
               <p v-if="ticketDetails.ticketDrawTime" class="text-[11px] text-navy-400 font-mono mt-1">
                 Draw: {{ format(new Date(ticketDetails.ticketDrawTime), 'dd MMM yyyy, hh:mm a') }}
               </p>
               <p class="text-xs text-navy-500 dark:text-navy-400 font-mono mt-1">Cashier: {{ ticketDetails.playedBy }}</p>
               <p v-if="ticketDetails.apiCustomerId" class="text-xs font-semibold text-brand-600 dark:text-brand-300 font-mono mt-1">
                 API Player: {{ ticketDetails.apiCustomerName || `#${ticketDetails.apiCustomerId}` }}
                 <span v-if="ticketDetails.apiCustomerExternalReference"> ({{ ticketDetails.apiCustomerExternalReference }})</span>
                 <span v-if="Number(ticketDetails.commission) > 0"> · Comm: {{ moneyExact(ticketDetails.commission) }}</span>
               </p>
               <p v-if="ticketDetails.sureballJackpotCode" class="text-xs font-extrabold text-amber-600 font-mono mt-1">
                 Jackpot Code: {{ ticketDetails.sureballJackpotCode }}
                 <span v-if="ticketDetails.sureballJackpotWonAmount"> (Won {{ moneyExact(ticketDetails.sureballJackpotWonAmount) }})</span>
               </p>
            </div>

            <div class="w-full space-y-4">
              <div class="grid grid-cols-2 gap-4 border-b-2 border-dashed border-gray-200 dark:border-navy-700 pb-4 mb-4">
                <div>
                  <span class="block text-xs font-bold text-navy-500 dark:text-navy-400 uppercase">Total Stake</span>
                  <span class="text-2xl font-black">{{ moneyExact(ticketDetails.amount) }}</span>
                </div>
                <div class="text-right">
                  <span class="block text-xs font-bold text-navy-500 dark:text-navy-400 uppercase">Won Amount</span>
                  <span class="text-2xl font-black" :class="Number(ticketDetails.wonAmount) > 0 ? 'text-emerald-600' : 'text-navy-400'">
                    {{ moneyExact(ticketDetails.wonAmount || 0) }}
                  </span>
                </div>
              </div>
              <div class="w-full">
                 <p class="text-center text-xs font-bold text-navy-400 uppercase tracking-widest mb-4">Bet Slips</p>
                 <TicketTable :betslips="ticketDetails?.betslips"></TicketTable>
              </div>
            </div>

            <div class="w-full flex flex-col items-center mt-8 opacity-60">
               <!-- Barcode placeholder -->
               <svg class="h-12 w-full max-w-[200px]" preserveAspectRatio="none" viewBox="0 0 200 40">
                  <rect x="0" y="0" width="4" height="40" fill="currentColor" />
                  <rect x="8" y="0" width="2" height="40" fill="currentColor" />
                  <rect x="14" y="0" width="8" height="40" fill="currentColor" />
                  <rect x="26" y="0" width="4" height="40" fill="currentColor" />
                  <rect x="34" y="0" width="2" height="40" fill="currentColor" />
                  <rect x="40" y="0" width="6" height="40" fill="currentColor" />
                  <rect x="50" y="0" width="4" height="40" fill="currentColor" />
                  <rect x="58" y="0" width="8" height="40" fill="currentColor" />
                  <rect x="70" y="0" width="2" height="40" fill="currentColor" />
                  <rect x="76" y="0" width="4" height="40" fill="currentColor" />
                  <rect x="84" y="0" width="6" height="40" fill="currentColor" />
                  <rect x="94" y="0" width="2" height="40" fill="currentColor" />
                  <rect x="100" y="0" width="4" height="40" fill="currentColor" />
                  <rect x="108" y="0" width="8" height="40" fill="currentColor" />
                  <rect x="120" y="0" width="2" height="40" fill="currentColor" />
                  <rect x="126" y="0" width="4" height="40" fill="currentColor" />
                  <rect x="134" y="0" width="6" height="40" fill="currentColor" />
                  <rect x="144" y="0" width="2" height="40" fill="currentColor" />
                  <rect x="150" y="0" width="8" height="40" fill="currentColor" />
                  <rect x="162" y="0" width="4" height="40" fill="currentColor" />
                  <rect x="170" y="0" width="2" height="40" fill="currentColor" />
                  <rect x="176" y="0" width="6" height="40" fill="currentColor" />
                  <rect x="186" y="0" width="4" height="40" fill="currentColor" />
                  <rect x="194" y="0" width="6" height="40" fill="currentColor" />
               </svg>
               <p class="text-[10px] text-navy-400 font-mono mt-2 tracking-widest">{{ ticketDetails.id }}</p>
            </div>
          </div>
        </div>
      </template>

      <template v-slot:buttons>
        <div class="mt-8 flex justify-end">
          <button 
            @click="closeModal"
            class="px-8 py-3 bg-navy-100 dark:bg-navy-900 text-navy-700 dark:text-white font-bold rounded-2xl hover:bg-navy-200 dark:hover:bg-navy-700 transition-all active:scale-[0.98]"
          >
            Close Details
          </button>
        </div>
      </template>
    </Modal>
  </div>
</template>

<script setup>
import { moneyExact } from '@/services/format'
import FigureGrid from '@/components/ui/FigureGrid.vue'
import { ref, reactive, onMounted, watch, watchEffect, computed } from 'vue';
import { useRoute } from 'vue-router';
import axios from 'axios';
import { useSnackbar } from "vue3-snackbar";
import { useAuthStore } from '@/stores/auth';
import logOut from '@/services/logout';
import { format } from 'date-fns';
import DatePicker from 'vue-datepicker-next';
import 'vue-datepicker-next/index.css';
import AppTable from '@/components/AppTable.vue';
import Modal from '@/components/Modal.vue';
import TicketTable from '@/components/TicketTable.vue'

const snackbar = useSnackbar();
const authStore = useAuthStore();
const route = useRoute();

const initialProduct = String(route.query.product || '').toLowerCase();

const userId = ref(Number(authStore.user.shopId));
const today = ref(format(new Date(), "yyyy-MM-dd"));
const tickets = ref([]);
const cashierDets = ref([]);
let loading = ref(false);
let totalData = ref(null);
let totalPages = ref(0);
let pageSize = ref(100);
// The page of tickets on screen; the pager below the list changes it
const page = ref(1);
const loadingTickets = ref(false);
let selectedCashier = ref("");
const selectedProduct = ref(initialProduct === 'sureballs' ? '3' : '');
const selectedStatus = ref("");
const ticketIdQuery = ref("");
const apiCustomerIdFilter = ref(String(route.query.apiCustomerId || ''));
const apiOnlyFilter = ref(route.query.apiOnly === '1' || !!route.query.apiCustomerId);
const apiSearchQuery = ref(String(route.query.apiSearch || ''));
const showApiTools = computed(() => Boolean(authStore.user?.hasApiAccess || apiOnlyFilter.value || apiCustomerIdFilter.value || apiSearchQuery.value));
let error = ref(false);
let showModal = ref(false);
let ticketDetails = ref([]);

const sureballRoundNumber = (ticket) => {
    if (ticket?.sureballRoundNumber && Number(ticket.sureballRoundNumber) > 0) {
        return Number(ticket.sureballRoundNumber);
    }
    const match = String(ticket?.sureballRoundCode || '').match(/-(\d{1,4})$/);
    return match ? Number(match[1]) : null;
};

const totalAmount = computed(() => {
    return tickets.value.reduce((sum, t) => sum + (t.amount || 0), 0);
});

const totalPaidAmount = computed(() => {
    return tickets.value
        .filter(t => t.status?.name === 'Paid')
        .reduce((sum, t) => sum + (t.wonAmount || 0), 0);
});

const totalPaidCount = computed(() => {
    return tickets.value.filter(t => t.status?.name === 'Paid').length;
});

const totalCancelledAmount = computed(() => {
    return tickets.value
        .filter(t => t.status?.name === 'Cancelled')
        .reduce((sum, t) => sum + (t.amount || 0), 0);
});

const totalUndecidedAmount = computed(() => {
    return tickets.value
        .filter(t => t.status?.name === 'Undecided')
        .reduce((sum, t) => sum + (t.amount || 0), 0);
});

const totalUnclaimedWonAmount = computed(() => {
    return tickets.value
        .filter(t => t.status?.name === 'Won')
        .reduce((sum, t) => sum + (t.wonAmount || 0), 0);
});

const totalUnclaimedWonCount = computed(() => {
    return tickets.value.filter(t => t.status?.name === 'Won').length;
});

const statusBadgeClass = (name) => {
    const key = String(name || '').toLowerCase();
    if (key === 'won') return 'bg-amber-100 text-amber-800';
    if (key === 'paid') return 'bg-emerald-100 text-emerald-700';
    if (key === 'lost') return 'bg-rose-100 text-rose-700';
    if (key === 'cancelled') return 'bg-gray-200 text-gray-700';
    return 'bg-gray-100 text-gray-600 dark:bg-navy-900 dark:text-navy-300';
};

let ticketsTableHeader = reactive([
    { label: "Date", key: "gameDate" },
    { label: "Ticket Id", key: "id" },
    { label: "Cashier", key: "playedBy" },
    { label: "Terminal", key: "terminalSerial" },
    { label: "Game", key: "game" },
    { label: "Amount", key: "amount" },
    { label: "Won", key: "wonAmount" },
    { label: "Status", key: "status" },
    { label: "View Ticket", key: "view" }
]);


// The figures above the list. All but the first cover only the tickets on the page being shown.
const summary = computed(() => [
    { label: 'Tickets found', value: Number(totalData.value ?? 0).toLocaleString('en-US') },
    { label: 'Stake (this page)', value: moneyExact(totalAmount.value) },
    { label: 'Won (unclaimed)', value: moneyExact(totalUnclaimedWonAmount.value), note: `${totalUnclaimedWonCount.value} ticket${totalUnclaimedWonCount.value !== 1 ? 's' : ''}` },
    { label: 'Paid (this page)', value: moneyExact(totalPaidAmount.value), note: `${totalPaidCount.value} ticket${totalPaidCount.value !== 1 ? 's' : ''} claimed` },
    { label: 'Cancelled (this page)', value: moneyExact(totalCancelledAmount.value) },
]);

/** Only the answer to the latest request is shown, so a slow earlier page cannot overwrite it */
let requestId = 0;

const fetchTickets = async () => {
    // Read here, before the first await, so that watchEffect reruns this when any of them changes
    const params = new URLSearchParams();
    if (ticketIdQuery.value && /^\d+$/.test(ticketIdQuery.value)) {
        params.set('Id', ticketIdQuery.value);
    } else if (today.value) {
        params.set('Date', today.value);
    } else {
        return;
    }
    if (selectedCashier.value) params.set('CustomerId', String(selectedCashier.value));
    if (selectedProduct.value) params.set('TicketType', selectedProduct.value);
    if (selectedStatus.value) params.set('TicketStatus', selectedStatus.value);
    if (apiOnlyFilter.value) params.set('ApiOnly', 'true');
    if (apiCustomerIdFilter.value && /^\d+$/.test(apiCustomerIdFilter.value)) params.set('ApiCustomerId', apiCustomerIdFilter.value);
    if (apiSearchQuery.value) params.set('ApiSearch', apiSearchQuery.value);
    params.set('Page', String(page.value));
    params.set('PageSize', String(pageSize.value));

    const request = ++requestId;
    try {
        loadingTickets.value = true;
        const res = await axios.get(`/Ticket/registered-tickets?${params.toString()}`);
        if (request !== requestId) return;
        tickets.value = res.data.data || [];
        totalData.value = res.data.totalCount;
        totalPages.value = res.data.totalPages;
        error.value = tickets.value.length == 0;
    } catch (err) {
        if (request !== requestId) return;
        snackbar.add({
            type: 'error',
            text: `Please contact support ${err.message}`
        })
    } finally {
        if (request === requestId) loadingTickets.value = false;
    }
};

const fetchCasheirs = async () => {
    try {
        loading.value = true;
        const res = await axios.get(`Retail/cashiers?ShopId=${userId.value}`);
        cashierDets.value = res.data.data || [];
        loading.value = false;
    } catch (err) {
        console.log(err)
        if (err?.response?.status == 401) {
            console.log(`this ran`)
            logOut()
        }
        snackbar.add({
            type: 'error',
            text: `Please contact support ${err.message}`
        });
    }
};

const openShowModal = (item) => {
    showModal.value = !showModal.value;
    console.log(item)
    ticketDetails.value = item;
};

const closeModal = () => {
    showModal.value = !showModal.value
    ticketDetails.value = [];
};

const updatePage = (next) => {
    page.value = next;
};

const filterByApiCustomer = (item) => {
    if (!item?.apiCustomerId) return;
    apiOnlyFilter.value = true;
    apiCustomerIdFilter.value = String(item.apiCustomerId);
    apiSearchQuery.value = '';
};

const clearApiCustomerFilter = () => {
    apiCustomerIdFilter.value = '';
    apiSearchQuery.value = '';
};

// Tickets are loaded by the watchEffect below, which also runs once straight away
onMounted(() => {
    fetchCasheirs();
});

// Another filter starts again from the first page. Declared before the watchEffect
// so the page is already back at 1 when the tickets are asked for.
watch([today, selectedCashier, selectedProduct, selectedStatus, ticketIdQuery, apiOnlyFilter, apiCustomerIdFilter, apiSearchQuery], () => {
    page.value = 1;
});

watchEffect(() => {
    fetchTickets();
});

</script>

<style scoped></style>