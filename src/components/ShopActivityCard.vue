<template>
  <!-- Days without sales: closed after the number of days MaxiLotto sets; nothing shows while the rule is off -->
  <section
    v-if="status && look"
    class="rounded-3xl border p-4 sm:p-5"
    :class="look.box"
    :role="look.urgent ? 'alert' : 'status'"
    aria-label="Agency activity"
    :data-level="status.level"
  >
    <div class="flex items-start gap-3 sm:gap-4">
      <span class="grid size-11 shrink-0 place-items-center rounded-2xl" :class="look.iconBox">
        <AppIcon :name="look.icon" class="size-6" :class="[look.iconColour, status.level === 'lastDay' ? 'animate-pulse' : '']" />
      </span>

      <div class="min-w-0 flex-1">
        <div class="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h2 class="font-bold" :class="look.heading">{{ agencyWords(status.title, [status.shopName]) }}</h2>
          <span class="rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide" :class="look.chip">{{ look.label }}</span>
        </div>
        <p class="mt-1 text-sm" :class="look.text">{{ agencyWords(status.message, [status.shopName]) }}</p>

        <!-- One segment a day of the allowance; the used ones in the level's colour -->
        <div v-if="showMeter" class="mt-3">
          <div
            v-if="allowed <= 31"
            class="flex gap-1"
            role="img"
            :aria-label="`${used} of ${allowed} days without sales`"
          >
            <span
              v-for="day in allowed"
              :key="day"
              class="h-2 min-w-0 flex-1 rounded-full"
              :class="day <= used ? look.meterOn : look.meterOff"
            />
          </div>
          <div v-else class="h-2 overflow-hidden rounded-full" :class="look.meterOff" role="img" :aria-label="`${used} of ${allowed} days without sales`">
            <div class="h-full rounded-full" :class="look.meterOn" :style="{ width: `${Math.min(100, (used / allowed) * 100)}%` }" />
          </div>
          <div class="mt-2 flex flex-wrap justify-between gap-x-4 gap-y-1 text-xs font-semibold" :class="look.text">
            <span>Last sale: {{ lastSaleText }}</span>
            <span v-if="closesText">{{ closesText }}</span>
            <span v-else>{{ used }} of {{ allowed }} days without sales</span>
          </div>
        </div>

        <p v-else-if="closedText" class="mt-2 text-xs font-semibold" :class="look.text">{{ closedText }}</p>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import AppIcon from '@/components/AppIcon.vue'
import type { IconName } from '@/components/AppIcon.vue'
import { shortDay, startOfDay, weekDay } from '@/services/format'
import { agencyWords } from '@/services/agencyWords'
import { apiDay, fetchShopInactivity } from '@/services/shopInactivity'
import type { InactivityLevel, ShopInactivityStatus } from '@/services/shopInactivity'

interface Look {
  label: string
  icon: IconName
  urgent: boolean
  box: string
  iconBox: string
  iconColour: string
  heading: string
  text: string
  chip: string
  meterOn: string
  meterOff: string
}

// Least to most serious. Written out in full so Tailwind keeps every class.
const LOOKS: Record<Exclude<InactivityLevel, 'off'>, Look> = {
  active: {
    label: 'Active',
    icon: 'check',
    urgent: false,
    box: 'border-emerald-200 bg-emerald-50 dark:border-emerald-500/30 dark:bg-emerald-500/10',
    iconBox: 'bg-emerald-100 dark:bg-emerald-500/20',
    iconColour: 'text-emerald-600 dark:text-emerald-400',
    heading: 'text-emerald-900 dark:text-emerald-100',
    text: 'text-emerald-800 dark:text-emerald-200/80',
    chip: 'bg-emerald-600 text-white',
    meterOn: 'bg-emerald-500',
    meterOff: 'bg-emerald-200/70 dark:bg-emerald-500/20'
  },
  quiet: {
    label: 'Quiet',
    icon: 'clock',
    urgent: false,
    box: 'border-sky-200 bg-sky-50 dark:border-sky-500/30 dark:bg-sky-500/10',
    iconBox: 'bg-sky-100 dark:bg-sky-500/20',
    iconColour: 'text-sky-600 dark:text-sky-400',
    heading: 'text-sky-900 dark:text-sky-100',
    text: 'text-sky-800 dark:text-sky-200/80',
    chip: 'bg-sky-600 text-white',
    meterOn: 'bg-sky-500',
    meterOff: 'bg-sky-200/70 dark:bg-sky-500/20'
  },
  threeDaysLeft: {
    label: '3 days left',
    icon: 'warning',
    urgent: false,
    box: 'border-amber-300 bg-amber-50 dark:border-amber-500/40 dark:bg-amber-500/10',
    iconBox: 'bg-amber-100 dark:bg-amber-500/20',
    iconColour: 'text-amber-600 dark:text-amber-400',
    heading: 'text-amber-900 dark:text-amber-100',
    text: 'text-amber-800 dark:text-amber-200/80',
    chip: 'bg-amber-500 text-white',
    meterOn: 'bg-amber-500',
    meterOff: 'bg-amber-200/70 dark:bg-amber-500/20'
  },
  twoDaysLeft: {
    label: '2 days left',
    icon: 'warning',
    urgent: false,
    box: 'border-orange-300 bg-orange-50 dark:border-orange-500/40 dark:bg-orange-500/10',
    iconBox: 'bg-orange-100 dark:bg-orange-500/20',
    iconColour: 'text-orange-600 dark:text-orange-400',
    heading: 'text-orange-900 dark:text-orange-100',
    text: 'text-orange-800 dark:text-orange-200/80',
    chip: 'bg-orange-600 text-white',
    meterOn: 'bg-orange-500',
    meterOff: 'bg-orange-200/70 dark:bg-orange-500/20'
  },
  lastDay: {
    label: 'Final notice',
    icon: 'alert',
    urgent: true,
    box: 'border-red-300 bg-red-50 ring-2 ring-red-500/20 dark:border-red-500/50 dark:bg-red-500/10',
    iconBox: 'bg-red-100 dark:bg-red-500/20',
    iconColour: 'text-red-600 dark:text-red-400',
    heading: 'text-red-900 dark:text-red-100',
    text: 'text-red-800 dark:text-red-200/80',
    chip: 'bg-red-600 text-white',
    meterOn: 'bg-red-500',
    meterOff: 'bg-red-200/70 dark:bg-red-500/20'
  },
  closed: {
    label: 'Closed',
    icon: 'lock',
    urgent: true,
    box: 'border-red-800 bg-red-700 text-white dark:border-red-500/60 dark:bg-red-900/60',
    iconBox: 'bg-white/15',
    iconColour: 'text-white',
    heading: 'text-white',
    text: 'text-white/90',
    chip: 'bg-white text-red-700',
    meterOn: 'bg-white',
    meterOff: 'bg-white/25'
  },
  switchedOff: {
    label: 'Switched off',
    icon: 'lock',
    urgent: true,
    box: 'border-slate-300 bg-slate-100 dark:border-navy-600 dark:bg-navy-800',
    iconBox: 'bg-slate-200 dark:bg-navy-700',
    iconColour: 'text-slate-600 dark:text-navy-300',
    heading: 'text-slate-900 dark:text-white',
    text: 'text-slate-700 dark:text-navy-300',
    chip: 'bg-slate-700 text-white',
    meterOn: 'bg-slate-500',
    meterOff: 'bg-slate-300 dark:bg-navy-600'
  }
}

const status = ref<ShopInactivityStatus | null>(null)

const look = computed<Look | null>(() => {
  const s = status.value
  if (!s || !s.enabled || s.level === 'off') return null
  return LOOKS[s.level] ?? null
})

const allowed = computed(() => status.value?.allowedDays ?? 0)
const used = computed(() => Math.min(status.value?.daysWithoutSales ?? 0, allowed.value))
const showMeter = computed(() => !!status.value && status.value.shopActive && allowed.value > 0)

const lastSaleText = computed(() => {
  const day = apiDay(status.value?.lastSaleDate)
  if (!day) return 'none on record'
  const today = startOfDay(new Date())
  const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1)
  if (day.getTime() === yesterday.getTime()) return 'Yesterday'
  return shortDay(day, today)
})

// The closing day only matters once the warnings have started
const closesText = computed(() => {
  const s = status.value
  if (!s || !['threeDaysLeft', 'twoDaysLeft', 'lastDay'].includes(s.level)) return ''
  const closes = apiDay(s.closesOn)
  if (!closes) return ''
  return closes.getTime() <= startOfDay(new Date()).getTime() ? 'Closes at the next daily check' : `Closes ${weekDay(closes)} if nothing is sold`
})

const closedText = computed(() => {
  const s = status.value
  if (!s || s.level !== 'closed' || !s.closedAt) return ''
  return `Closed on ${weekDay(new Date(s.closedAt))}`
})

const load = async () => {
  try {
    status.value = await fetchShopInactivity()
  } catch (err) {
    // An API without the rule (or a failed call) shows nothing rather than a wrong warning
    console.error(err)
  }
}

let timer: ReturnType<typeof setInterval> | undefined
onMounted(() => {
  load()
  timer = setInterval(load, 10 * 60 * 1000)
})
onBeforeUnmount(() => clearInterval(timer))
</script>
