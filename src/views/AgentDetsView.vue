<template>
  <div class="w-full space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
    <!-- Header Card -->
    <header class="bg-white dark:bg-navy-800 rounded-3xl p-6 shadow-sm border border-gray-100 dark:border-navy-700 w-full flex flex-col md:flex-row items-center justify-between gap-6 relative overflow-hidden">
      <!-- Decorative background glow -->
      <div class="absolute -right-20 -top-20 size-64 bg-brand-500/10 blur-3xl rounded-full pointer-events-none"></div>
      
      <div class="flex items-center gap-6 z-10 w-full">
        <!-- Initial Bubble -->
        <div class="size-20 lg:size-24 rounded-2xl bg-gradient-to-br from-brand-400 to-brand-600 flex items-center justify-center text-white text-3xl font-bold shadow-xl shadow-brand-500/30 shrink-0">
          {{ user?.accountName ? user.accountName.charAt(0) : 'A' }}
        </div>
        
        <div class="flex-1">
          <h2 class="text-2xl lg:text-3xl font-bold text-navy-700 dark:text-white">{{ user.accountName || 'Agency Profile' }}</h2>
          <div class="flex items-center gap-2 mt-2">
            <span class="px-3 py-1 bg-brand-50 dark:bg-navy-900 text-brand-500 dark:text-brand-300 text-xs font-bold rounded-full uppercase tracking-wider">Active Agent</span>
            <span class="text-navy-400 font-medium text-sm">{{ user.shopCode || 'N/A' }}</span>
          </div>
        </div>
      </div>
    </header>

    <!-- Grid Container -->
    <div v-if="loading" class="flex justify-center p-12">
      <Spinner />
    </div>
    
    <div v-else class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 w-full">
      
      <!-- Personal Info Card -->
      <div class="bg-white dark:bg-navy-800 rounded-3xl p-6 shadow-sm border border-gray-100 dark:border-navy-700 flex flex-col">
        <div class="flex items-center gap-3 mb-6 pb-4 border-b border-gray-100 dark:border-navy-700">
          <div class="p-2.5 rounded-xl bg-blue-50 text-blue-500 dark:bg-navy-900">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="size-6">
              <path stroke-linecap="round" stroke-linejoin="round" d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z" />
            </svg>
          </div>
          <h3 class="text-lg font-bold text-navy-700 dark:text-white">Personal Info</h3>
        </div>
        
        <div class="space-y-4 flex-1">
          <div class="flex flex-col gap-1">
            <label class="text-[11px] font-bold text-navy-400 uppercase tracking-widest">Full Name</label>
            <p class="font-bold text-navy-700 dark:text-white">{{ user.accountName || '-' }}</p>
          </div>
          <div class="flex flex-col gap-1">
            <label class="text-[11px] font-bold text-navy-400 uppercase tracking-widest">Email Address</label>
            <p class="font-bold text-navy-700 dark:text-white">{{ user.agentEmail || '-' }}</p>
          </div>
          <div class="flex flex-col gap-1">
            <label class="text-[11px] font-bold text-navy-400 uppercase tracking-widest">Phone Number</label>
            <p class="font-bold text-navy-700 dark:text-white">{{ user.agentPhone || '-' }}</p>
          </div>
          <div class="flex flex-col gap-1">
            <label class="text-[11px] font-bold text-navy-400 uppercase tracking-widest">Address</label>
            <p class="font-bold text-navy-700 dark:text-white">{{ user.address || '-' }}</p>
          </div>
        </div>
      </div>

      <!-- Agency Details Card -->
      <div class="bg-white dark:bg-navy-800 rounded-3xl p-6 shadow-sm border border-gray-100 dark:border-navy-700 flex flex-col">
        <div class="flex items-center gap-3 mb-6 pb-4 border-b border-gray-100 dark:border-navy-700">
          <div class="p-2.5 rounded-xl bg-purple-50 text-brand-500 dark:bg-navy-900">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="size-6">
              <path stroke-linecap="round" stroke-linejoin="round" d="M13.5 21v-7.5a.75.75 0 0 1 .75-.75h3a.75.75 0 0 1 .75.75V21m-4.5 0H2.36m11.14 0H18m0 0h3.64m-1.39 0V9.349M3.75 21V9.349m0 0a3.001 3.001 0 0 0 3.75-.615A2.999 2.999 0 0 0 9.75 9.75c.896 0 1.7-.393 2.25-1.016a2.999 2.999 0 0 0 2.25 1.016c.896 0 1.7-.393 2.25-1.015a3.001 3.001 0 0 0 3.75.614m-16.5 0a3.004 3.004 0 0 1-.621-4.72l1.189-1.19A1.5 1.5 0 0 1 5.378 3h13.243a1.5 1.5 0 0 1 1.06.44l1.19 1.189a3 3 0 0 1-.621 4.72M6.75 18h3.75a.75.75 0 0 0 .75-.75V13.5a.75.75 0 0 0-.75-.75H6.75a.75.75 0 0 0-.75.75v3.75c0 .414.336.75.75.75Z" />
            </svg>
          </div>
          <h3 class="text-lg font-bold text-navy-700 dark:text-white">Agency Details</h3>
        </div>
        
        <div class="space-y-4 flex-1">
          <div class="flex flex-col gap-1">
            <label class="text-[11px] font-bold text-navy-400 uppercase tracking-widest">Agency Name</label>
            <p class="font-bold text-navy-700 dark:text-white">{{ user.shopName || '-' }}</p>
          </div>
          <div class="flex flex-col gap-1">
            <label class="text-[11px] font-bold text-navy-400 uppercase tracking-widest">Agency Code</label>
            <p class="font-bold text-navy-700 dark:text-white">{{ user.shopCode || '-' }}</p>
          </div>
          <div class="grid grid-cols-2 gap-4">
            <div class="flex flex-col gap-1">
              <label class="text-[11px] font-bold text-navy-400 uppercase tracking-widest">State</label>
              <p class="font-bold text-navy-700 dark:text-white">{{ user.stateName || '-' }}</p>
            </div>
            <div class="flex flex-col gap-1">
              <label class="text-[11px] font-bold text-navy-400 uppercase tracking-widest">Branch</label>
              <p class="font-bold text-navy-700 dark:text-white">{{ user.branchName || '-' }}</p>
            </div>
          </div>
          <div class="flex flex-col gap-1">
            <label class="text-[11px] font-bold text-navy-400 uppercase tracking-widest">Area Name</label>
            <p class="font-bold text-navy-700 dark:text-white">{{ user.areaName || '-' }}</p>
          </div>
        </div>
      </div>

      <!-- Credit Alerts Card -->
      <div class="bg-white dark:bg-navy-800 rounded-3xl p-6 shadow-sm border border-gray-100 dark:border-navy-700 flex flex-col">
        <div class="flex items-center justify-between gap-3 mb-6 pb-4 border-b border-gray-100 dark:border-navy-700">
          <div class="flex items-center gap-3">
            <div class="p-2.5 rounded-xl bg-amber-50 text-amber-500 dark:bg-navy-900">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="size-6">
                <path stroke-linecap="round" stroke-linejoin="round" d="M14.857 17.082a23.848 23.848 0 0 0 5.454-1.31A8.967 8.967 0 0 1 18 9.75V9A6 6 0 0 0 6 9v.75a8.967 8.967 0 0 1-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 0 1-5.714 0m5.714 0a3 3 0 1 1-5.714 0" />
              </svg>
            </div>
            <h3 class="text-lg font-bold text-navy-700 dark:text-white">Credit Alerts</h3>
          </div>
          <button @click="openCreditAlertModal" class="p-2 hover:bg-gray-100 dark:hover:bg-navy-700 rounded-full transition-colors text-navy-400">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="size-5">
              <path stroke-linecap="round" stroke-linejoin="round" d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Zm0 0L19.5 7.125" />
            </svg>
          </button>
        </div>

        <div class="space-y-4 flex-1">
          <div class="flex flex-col gap-1">
            <label class="text-[11px] font-bold text-navy-400 uppercase tracking-widest">Low-Credit SMS Alerts</label>
            <p class="font-bold" :class="user.creditLimitAlertsEnabled === false ? 'text-red-500' : 'text-green-500'">
              {{ user.creditLimitAlertsEnabled === false ? 'Disabled' : 'Enabled' }}
            </p>
          </div>
          <div class="flex flex-col gap-1">
            <label class="text-[11px] font-bold text-navy-400 uppercase tracking-widest">Notification Threshold</label>
            <p class="font-bold text-navy-700 dark:text-white">{{ money(user.creditNotificationLimit ?? 5000) }}</p>
          </div>
        </div>
      </div>

      <!-- Bank Details Card -->
      <div class="bg-white dark:bg-navy-800 rounded-3xl p-6 shadow-sm border border-gray-100 dark:border-navy-700 flex flex-col">
        <div class="flex items-center gap-3 mb-6 pb-4 border-b border-gray-100 dark:border-navy-700">
          <div class="p-2.5 rounded-xl bg-emerald-50 text-emerald-500 dark:bg-navy-900">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="size-6">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 21v-8.25M15.75 21v-8.25M8.25 21v-8.25M3 9l9-6 9 6m-1.5 12V10.332A48.36 48.36 0 0 0 12 9.75c-2.551 0-5.056.2-7.5.582V21M3 21h18M12 6.75h.008v.008H12V6.75Z" />
            </svg>
          </div>
          <h3 class="text-lg font-bold text-navy-700 dark:text-white">Bank Information</h3>
        </div>
        
        <div class="space-y-4 flex-1">
          <div class="flex flex-col gap-1">
            <label class="text-[11px] font-bold text-navy-400 uppercase tracking-widest">Primary Bank</label>
            <p class="font-bold text-navy-700 dark:text-white">{{ user.bankName || '-' }}</p>
          </div>
          <div class="flex flex-col gap-1">
            <label class="text-[11px] font-bold text-navy-400 uppercase tracking-widest">Account Number</label>
            <div class="flex items-center gap-2">
                <p class="font-bold text-navy-700 dark:text-white text-xl font-mono tracking-wider">{{ user.accountNumber || '-' }}</p>
            </div>
          </div>
          <div class="mt-4 pt-4 border-t border-gray-100 dark:border-navy-700 border-dashed space-y-4">
            <div class="flex flex-col gap-1">
                <label class="text-[11px] font-bold text-navy-400 uppercase tracking-widest">Virtual Bank</label>
                <p class="font-bold text-navy-700 dark:text-white">{{ user.virtualAccountBank || '-' }}</p>
            </div>
            <div class="flex flex-col gap-1">
                <label class="text-[11px] font-bold text-navy-400 uppercase tracking-widest">Virtual Account</label>
                <div class="flex items-center gap-2">
                    <p class="font-bold text-emerald-500 text-xl font-mono tracking-wider">{{ user.virtualAccountNumber || '-' }}</p>
                </div>
            </div>
          </div>
        </div>
      </div>
    </div>
    
    <!-- Terminal Allocation Section -->
    <div v-if="!loading" class="bg-white dark:bg-navy-800 rounded-3xl p-6 shadow-sm border border-gray-100 dark:border-navy-700 w-full flex flex-col">
      <div class="flex items-center gap-3 mb-6 pb-4 border-b border-gray-100 dark:border-navy-700">
        <div class="p-2.5 rounded-xl bg-green-50 text-brand-500 dark:bg-navy-900">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="size-6">
            <path stroke-linecap="round" stroke-linejoin="round" d="M9 17.25v1.007a3 3 0 0 1-.879 2.122L7.5 21h9l-.621-.621A3 3 0 0 1 15 18.257V17.25m6-12V15a2.25 2.25 0 0 1-2.25 2.25H5.25A2.25 2.25 0 0 1 3 15V5.25m18 0A2.25 2.25 0 0 0 18.75 3H5.25A2.25 2.25 0 0 0 3 5.25m18 0V12a2.25 2.25 0 0 1-2.25 2.25H5.25A2.25 2.25 0 0 1 3 12V5.25" />
          </svg>
        </div>
        <h3 class="text-lg font-bold text-navy-700 dark:text-white">Cashier Terminal Allocation</h3>
      </div>
      
      <AppTable
        :header="terminalTableHeader"
        :fields="terminals"
        :loading="loadingTerminals"
        :empty="terminalsError"
      >
        <template #item-isActive="{ isActive }">
          <span :class="isActive ? 'text-green-500 bg-green-50 px-2 py-1 rounded text-xs font-bold' : 'text-red-500 bg-red-50 px-2 py-1 rounded text-xs font-bold'">
            {{ isActive ? 'Active' : 'Inactive' }}
          </span>
        </template>
        <template #item-customerName="{ customerName }">
          <span class="font-medium text-navy-700 dark:text-white">{{ customerName || 'Unassigned' }}</span>
        </template>
      </AppTable>
    </div>

    <!-- Edit Credit Alert Settings Modal -->
    <Modal :show="showCreditAlertModal" @close="closeCreditAlertModal">
      <template v-slot:title>
        <div class="flex items-center justify-between">
          <h5 class="text-xl font-bold text-navy-700 dark:text-white">Credit Alert Settings</h5>
          <button @click="closeCreditAlertModal" class="p-2 hover:bg-gray-100 dark:hover:bg-navy-700 rounded-full transition-colors text-navy-400">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="size-5">
              <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </template>

      <template v-slot:description>
        <div class="mt-5 space-y-5">
          <label class="flex items-center justify-between px-4 py-3 bg-gray-50 dark:bg-navy-900 rounded-2xl border border-gray-100 dark:border-navy-700 cursor-pointer">
            <span class="text-sm font-medium text-navy-700 dark:text-navy-200">Enable low-credit SMS alerts</span>
            <input type="checkbox" v-model="editCreditAlertDets.enabled" class="w-4.5 h-4.5 rounded border-gray-300 text-brand-500 focus:ring-brand-500 cursor-pointer">
          </label>

          <div>
            <label class="block text-xs font-semibold text-navy-400 uppercase tracking-widest mb-1.5">Notification Threshold (₦)</label>
            <input type="number" v-model="editCreditAlertDets.notificationLimit"
              class="w-full px-4 py-3 bg-gray-50 dark:bg-navy-900 border border-gray-200 dark:border-navy-600 rounded-xl text-navy-700 dark:text-white focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all outline-none font-bold text-lg">
          </div>
        </div>
      </template>

      <template v-slot:buttons>
        <div class="mt-6 flex gap-3 w-full">
          <button class="flex-1 py-3 text-sm font-bold text-navy-700 dark:text-white bg-gray-100 hover:bg-gray-200 dark:bg-navy-900 dark:hover:bg-navy-700 rounded-xl transition-all"
            @click="closeCreditAlertModal">
            Cancel
          </button>
          <button @click="updateCreditAlertSettings"
            class="flex-1 py-3 text-sm font-bold text-white bg-brand-500 hover:bg-brand-600 rounded-xl transition-all shadow-lg shadow-brand-500/30">
            Save Changes
          </button>
        </div>
      </template>
    </Modal>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue';

import axios from 'axios';
import { useSnackbar } from "vue3-snackbar";
import { useAuthStore } from '../stores/auth';
import logOut from '../services/logout';
import Spinner from '../components/Spinner.vue';
import AppTable from '@/components/AppTable.vue';
import Modal from '@/components/Modal.vue';
import { money } from '@/services/format';
const snackbar = useSnackbar();
const authStore = useAuthStore();

// let user = reactive({}) as Record<string, any>;

// const user:Ref<User | string >  = ref("");

const user = ref([]);

const userId = ref(Number(authStore.user.shopId));
let loading = ref()

let loadingTerminals = ref(false)
let terminalsError = ref(false)
let terminals = ref([])

let terminalTableHeader = reactive([
  { label: 'Terminal ID', key: 'terminalId' },
  { label: 'Cashier Name', key: 'customerName' },
  { label: 'Status', key: 'isActive' }
])

let showCreditAlertModal = ref(false);
let editCreditAlertDets = reactive({ enabled: true, notificationLimit: 5000 });

const openCreditAlertModal = () => {
  editCreditAlertDets.enabled = user.value.creditLimitAlertsEnabled !== false;
  editCreditAlertDets.notificationLimit = user.value.creditNotificationLimit ?? 5000;
  showCreditAlertModal.value = true;
};

const closeCreditAlertModal = () => {
  showCreditAlertModal.value = false;
};

const updateCreditAlertSettings = async () => {
  try {
    const res = await axios.put('Retail/shop/credit-alert-settings', {
      enabled: editCreditAlertDets.enabled,
      notificationLimit: Number(editCreditAlertDets.notificationLimit)
    });
    if (res.status == 200) {
      user.value.creditLimitAlertsEnabled = editCreditAlertDets.enabled;
      user.value.creditNotificationLimit = Number(editCreditAlertDets.notificationLimit);
      closeCreditAlertModal();
      snackbar.add({
        type: 'success',
        text: `Credit alert settings updated`
      });
    }
  } catch (err) {
    snackbar.add({
      type: 'error',
      text: `Please contact support ${err.message}`
    });
  }
};

const fetchUserdets = async () => {
    try {
        loading.value = true;
        const res = await axios.get(`Retail/shop/GetShopById?ShopId=${userId.value}`);
        user.value = res.data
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

const fetchTerminals = async () => {
    try {
        loadingTerminals.value = true;
        terminalsError.value = false;
        const res = await axios.get(`Terminal/terminals?ShopId=${userId.value}`);
        terminals.value = res.data.data || [];
        if (terminals.value.length === 0) {
            terminalsError.value = true;
        }
        loadingTerminals.value = false;
    } catch (err) {
        console.log(err)
        terminalsError.value = true;
        loadingTerminals.value = false;
        snackbar.add({
            type: 'error',
            text: `Failed to fetch terminals: ${err.message}`
        });
    }
};

onMounted(() => {
    fetchUserdets();
    fetchTerminals();
});


</script>

<style scoped></style>