<template>
  <div ref="rootRef" :class="rootClass" class="select-none antialiased">
    <!-- Loading skeleton before first /state response -->
    <div
      v-if="!loaded"
      class="flex min-h-[360px] w-full flex-col items-center justify-center gap-3 p-6 text-center"
      :class="isTv ? 'h-screen' : ''"
    >
      <div class="h-10 w-10 animate-spin rounded-full border-4 border-purple-500/30 border-t-amber-400" />
      <p class="text-sm font-bold tracking-wide" :class="isDark ? 'text-purple-100' : 'text-slate-700'">
        Connecting to Sure Balls Live Studio...
      </p>
    </div>

    <!-- Offline / connection error -->
    <div
      v-else-if="failed && !state"
      class="flex min-h-[360px] w-full flex-col items-center justify-center gap-3 p-6 text-center"
      :class="isTv ? 'h-screen' : ''"
    >
      <span class="rounded-full bg-red-500/15 px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-red-400">
        Stream Unavailable
      </span>
      <p class="max-w-sm text-sm" :class="isDark ? 'text-slate-300' : 'text-slate-600'">
        Could not reach the live draw feed. Check your network connection and try again.
      </p>
      <button
        type="button"
        class="rounded-full bg-purple-600 px-4 py-1.5 text-xs font-bold text-white shadow hover:bg-purple-500 transition"
        @click="refresh()"
      >
        Retry Connection
      </button>
    </div>

    <!-- Closed / disabled state -->
    <div
      v-else-if="state?.isEnabled === false"
      class="flex min-h-[360px] w-full flex-col items-center justify-center gap-2 bg-[#13072E] p-6 text-center text-white"
      :class="isTv ? 'h-screen' : 'rounded-2xl'"
    >
      <span class="rounded-full bg-amber-400 px-3 py-1 text-xs font-extrabold text-[#091E3A]">
        {{ headerBrand }}
      </span>
      <h1 class="mt-2 text-xl font-extrabold sm:text-2xl">Sure Balls Is Closed Right Now</h1>
      <p class="max-w-md text-xs text-purple-200 sm:text-sm">
        Draws will resume here automatically as soon as the next session opens.
      </p>
    </div>

    <!-- Live Embed Widget -->
    <div v-else :class="frameClass">
      <!-- Top Studio Header (hidden in pure TV mode) -->
      <header
        v-if="!isTv"
        class="flex flex-wrap items-center justify-between gap-2 px-3 py-2 border-b"
        :class="isDark ? 'bg-[#0B041B] border-purple-500/25 text-white' : 'bg-white border-slate-200 text-slate-800'"
      >
        <div class="flex flex-wrap items-center gap-2 min-w-0">
          <span class="inline-flex items-center gap-1.5 rounded-full bg-amber-400 px-2.5 py-0.5 text-[11px] font-black tracking-wide text-[#091E3A]">
            <span class="size-2 rounded-full" :class="statusDotClass" />
            {{ headerBrand }}
          </span>

          <span
            v-if="displayRound"
            class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold border"
            :class="statusBadgeClass"
          >
            {{ statusLabel }}
          </span>
        </div>

        <div class="flex items-center gap-2 text-xs">
          <div
            class="rounded-full px-2.5 py-0.5 font-extrabold tabular-nums"
            :class="isDark ? 'bg-sky-500/15 text-sky-300 border border-sky-400/30' : 'bg-sky-50 text-sky-800 border border-sky-200'"
          >
            Jackpot: {{ formatNaira(state?.jackpotPoolAmount ?? 0) }}
          </div>
          <span
            v-if="countdownText"
            class="hidden sm:inline-block font-mono text-[11px] font-bold tabular-nums"
            :class="isDark ? 'text-purple-200' : 'text-slate-600'"
          >
            {{ countdownText }}
          </span>
        </div>
      </header>

      <!-- Interactive Studio Toolbar -->
      <div
        v-if="showControls"
        class="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 border-b"
        :class="
          isTv
            ? 'bg-[#0B041B] border-purple-500/20 text-white'
            : isDark
              ? 'bg-[#12062B] border-purple-500/20 text-white'
              : 'bg-slate-50 border-slate-200 text-slate-700'
        "
      >
        <div class="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            :title="muted ? 'Turn studio sound on' : 'Mute studio sound'"
            :class="controlBtnClass(false)"
            @click="toggleMute"
          >
            <span aria-hidden="true">{{ muted ? '🔇' : '🔊' }}</span>
            <span>{{ muted ? 'Sound Off' : 'Sound On' }}</span>
          </button>

          <template v-if="canReplay">
            <button
              type="button"
              :class="controlBtnClass(replayStartedAt !== null)"
              @click="replayStartedAt !== null ? stopReplay() : startReplay()"
            >
              <span aria-hidden="true">{{ replayStartedAt !== null ? '▶' : '↺' }}</span>
              <span>{{ replayStartedAt !== null ? 'Back to Live' : replayButtonLabel }}</span>
            </button>
            <button
              type="button"
              title="Playback speed"
              :class="controlBtnClass(replaySpeed === 2)"
              @click="replaySpeed = replaySpeed === 1 ? 2 : 1"
            >
              <span>{{ replaySpeed }}x</span>
            </button>
          </template>

          <button
            v-if="!isTv"
            type="button"
            title="Highlight or track specific numbers (1-48) on the draw board"
            :class="controlBtnClass(showPicker)"
            @click="showPicker = !showPicker"
          >
            <span>My Numbers{{ highlightedBalls.length ? ` (${highlightedBalls.length})` : '' }}</span>
          </button>
        </div>

        <div class="flex items-center gap-1.5">
          <button
            v-if="showHistoryStrip && !isTv"
            type="button"
            :class="controlBtnClass(activeDrawer === 'history')"
            @click="toggleDrawer('history')"
          >
            Past Draws
          </button>
          <button
            v-if="!isTv"
            type="button"
            :class="controlBtnClass(activeDrawer === 'rules')"
            @click="toggleDrawer('rules')"
          >
            Paytable &amp; Rules
          </button>
        </div>
      </div>

      <!-- Picked / Highlighted Numbers Strip -->
      <div
        v-if="!isTv && (highlightedBalls.length > 0 || showPicker)"
        class="border-b px-3 py-2"
        :class="isDark ? 'bg-[#170936] border-purple-500/20 text-white' : 'bg-indigo-50/60 border-slate-200 text-slate-800'"
      >
        <div class="flex flex-wrap items-center gap-1.5">
          <span class="text-[11px] font-bold uppercase tracking-wide" :class="isDark ? 'text-purple-200' : 'text-slate-600'">
            Tracked Picks:
          </span>
          <span v-if="!highlightedBalls.length" class="text-[11px]" :class="isDark ? 'text-purple-300/75' : 'text-slate-500'">
            Tap numbers below (or pass <code class="font-mono">?picked=5,12,33</code>) to ring them live on the stage.
          </span>
          <span
            v-for="b in highlightedBalls"
            :key="b"
            class="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-extrabold text-white shadow-sm"
            :style="{ backgroundColor: getSureballColour(b).hex }"
          >
            <span>{{ b }}</span>
            <span v-if="revealedMainSet.has(b)" title="Drawn!" class="rounded-full bg-black/35 px-1 text-[10px]">✓</span>
            <button
              v-if="showPicker"
              type="button"
              aria-label="Remove number"
              class="ml-0.5 opacity-80 hover:opacity-100"
              @click="togglePickedBall(b)"
            >
              ×
            </button>
          </span>
          <button
            v-if="showPicker && highlightedBalls.length"
            type="button"
            class="ml-auto text-[11px] font-semibold hover:underline"
            :class="isDark ? 'text-amber-300' : 'text-indigo-700'"
            @click="highlightedBalls = []"
          >
            Clear
          </button>
        </div>

        <!-- Expandable 1..48 selector grid -->
        <div v-if="showPicker" class="mt-2 grid grid-cols-8 gap-1 sm:grid-cols-12">
          <button
            v-for="n in 48"
            :key="n"
            type="button"
            class="rounded-md py-1 text-[11px] font-bold transition"
            :class="
              highlightedBalls.includes(n)
                ? 'text-white ring-2 ring-amber-300 shadow'
                : isDark
                  ? 'bg-white/10 text-purple-100 hover:bg-white/20'
                  : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
            "
            :style="highlightedBalls.includes(n) ? { backgroundColor: getSureballColour(n).hex } : undefined"
            @click="togglePickedBall(n)"
          >
            {{ n }}
          </button>
        </div>
      </div>

      <!-- Broadcast Canvas Stage -->
      <div class="relative w-full bg-[#13072E]" :class="stageWrapperClass">
        <div ref="containerRef" class="h-full w-full">
          <canvas ref="canvasRef" class="block h-full w-full" />
        </div>

        <!-- Replay Banner Overlay -->
        <div
          v-if="replayingRound && replayStartedAt !== null"
          class="pointer-events-none absolute left-3 bottom-9 rounded-full bg-cyan-500/90 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-slate-950 shadow"
        >
          Replay · Draw #{{ String(replayingRound.roundNumber).padStart(3, '0') }} ({{ replaySpeed }}x)
        </div>
      </div>

      <!-- Compact Recent Results Strip -->
      <div
        v-if="showHistoryStrip && !isTv && settledRecentRounds.length"
        class="border-t px-3 py-2"
        :class="isDark ? 'bg-[#0B041B] border-purple-500/20 text-white' : 'bg-white border-slate-200 text-slate-800'"
      >
        <div class="flex items-center justify-between gap-2 mb-1.5">
          <p class="text-[11px] font-bold uppercase tracking-wide" :class="isDark ? 'text-purple-200' : 'text-slate-500'">
            Recent Settled Draws (Click to inspect or replay)
          </p>
          <span v-if="!isCompact" class="text-[11px]" :class="isDark ? 'text-slate-400' : 'text-slate-500'">
            Sync: {{ lastSyncLabel }}
          </span>
        </div>
        <div class="flex gap-1.5 overflow-x-auto pb-1">
          <button
            v-for="r in settledRecentRounds"
            :key="r.dailyGameId"
            type="button"
            class="flex shrink-0 items-center gap-1.5 rounded-lg border px-2 py-1 text-left transition"
            :class="
              selectedRound?.dailyGameId === r.dailyGameId
                ? 'border-amber-400 bg-amber-400/15'
                : isDark
                  ? 'border-purple-500/25 bg-white/5 hover:bg-white/10'
                  : 'border-slate-200 bg-slate-50 hover:bg-slate-100'
            "
            @click="inspectRound(r)"
          >
            <span class="font-mono text-[11px] font-bold" :class="isDark ? 'text-purple-200' : 'text-slate-700'">
              #{{ String(r.roundNumber).padStart(3, '0') }}
            </span>
            <span
              v-if="r.winningOrder?.[0]"
              class="inline-flex size-5 items-center justify-center rounded-full text-[10px] font-black text-white"
              :style="{ backgroundColor: getSureballColour(r.winningOrder[0]).hex }"
              :title="`1st ball: #${r.winningOrder[0]} (${getSureballColour(r.winningOrder[0]).name})`"
            >
              {{ r.winningOrder[0] }}
            </span>
            <span v-if="r.isYellowScreen" class="rounded bg-amber-400 px-1 text-[9px] font-black text-slate-950">2X</span>
            <span v-if="r.isExtra5Triggered" class="rounded bg-sky-500/30 px-1 text-[9px] font-black text-sky-300">+5</span>
          </button>
        </div>
      </div>

      <!-- Expanded Drawer: Past Draws OR Round Result Inspection -->
      <div
        v-if="!isTv && (selectedRound || activeDrawer === 'history')"
        class="border-t p-3 text-xs"
        :class="isDark ? 'bg-[#12062B] border-purple-500/25 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800'"
      >
        <!-- Selected round detail -->
        <div v-if="selectedRound" class="space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span class="font-mono font-black text-sm">
                Draw #{{ String(selectedRound.roundNumber).padStart(3, '0') }}
              </span>
              <span class="ml-2 text-[11px]" :class="isDark ? 'text-purple-300' : 'text-slate-500'">
                {{ selectedRound.roundCode }}
                <template v-if="selectedRound.drandRound"> · drand #{{ selectedRound.drandRound }}</template>
              </span>
            </div>
            <div class="flex items-center gap-1.5">
              <button
                type="button"
                class="rounded-full bg-purple-600 px-3 py-1 text-[11px] font-bold text-white hover:bg-purple-500 transition"
                @click="replaySpecificRound(selectedRound)"
              >
                ↺ Replay This Draw
              </button>
              <button
                type="button"
                class="rounded-full px-2.5 py-1 text-[11px] font-semibold"
                :class="isDark ? 'bg-white/10 text-white hover:bg-white/20' : 'bg-slate-200 text-slate-700 hover:bg-slate-300'"
                @click="selectedRound = null"
              >
                Close
              </button>
            </div>
          </div>

          <div class="flex flex-wrap gap-1">
            <div
              v-for="(ball, idx) in selectedRound.winningOrder"
              :key="idx"
              class="flex flex-col items-center rounded-md px-1 py-0.5"
              :class="highlightedSet.has(ball) ? 'ring-2 ring-amber-400 bg-amber-400/15' : ''"
            >
              <span class="text-[9px] font-bold opacity-65">
                {{ idx + 1 }}{{ selectedRound.cloverPositions?.includes(idx + 1) ? '★' : '' }}
              </span>
              <span
                class="mt-0.5 inline-flex size-6 items-center justify-center rounded-full text-[11px] font-black text-white shadow"
                :style="{ backgroundColor: getSureballColour(ball).hex }"
              >
                {{ ball }}
              </span>
            </div>
          </div>

          <div class="flex flex-wrap items-center gap-3 text-[11px]">
            <span v-if="selectedRound.isExtra5Triggered && selectedRound.extra5Balls?.length">
              <strong class="text-amber-400">+5 Bonus Balls:</strong>
              {{ selectedRound.extra5Balls.join(', ') }}
            </span>
            <span v-if="selectedRound.jackpotCodeDrawn">
              <strong>Jackpot Code:</strong>
              <code class="ml-1 rounded bg-black/25 px-1.5 py-0.5 font-mono text-amber-300">{{ selectedRound.jackpotCodeDrawn }}</code>
            </span>
            <span v-if="selectedRound.isYellowScreen" class="rounded bg-amber-400 px-1.5 py-0.5 font-black text-slate-950">
              Yellow Screen 2X Active
            </span>
          </div>
        </div>

        <!-- Full History List -->
        <div v-else-if="activeDrawer === 'history'" class="space-y-2">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <p class="font-bold">Past Draws Archive</p>
            <div class="flex items-center gap-2">
              <button
                type="button"
                class="rounded px-2 py-0.5 font-semibold disabled:opacity-40"
                :class="isDark ? 'bg-white/10' : 'bg-slate-200'"
                :disabled="historyPage <= 1 || historyLoading"
                @click="loadHistory(historyPage - 1)"
              >
                Prev
              </button>
              <span class="font-mono text-[11px]">{{ historyPage }} / {{ Math.max(1, historyTotalPages) }}</span>
              <button
                type="button"
                class="rounded px-2 py-0.5 font-semibold disabled:opacity-40"
                :class="isDark ? 'bg-white/10' : 'bg-slate-200'"
                :disabled="historyPage >= historyTotalPages || historyLoading"
                @click="loadHistory(historyPage + 1)"
              >
                Next
              </button>
              <button type="button" class="font-semibold opacity-75 hover:opacity-100" @click="activeDrawer = null">Close</button>
            </div>
          </div>

          <p v-if="historyLoading" class="py-2 text-[11px] opacity-75">Loading draw history...</p>
          <div v-else class="grid gap-1.5 sm:grid-cols-2">
            <button
              v-for="item in historyItems"
              :key="item.dailyGameId"
              type="button"
              class="flex items-center justify-between rounded-lg border px-2.5 py-1.5 text-left transition"
              :class="isDark ? 'border-purple-500/20 bg-white/5 hover:bg-white/10' : 'border-slate-200 bg-white hover:bg-slate-100'"
              @click="inspectRound(item)"
            >
              <div>
                <div class="font-mono font-bold">#{{ String(item.roundNumber).padStart(3, '0') }} · {{ item.roundCode }}</div>
                <div class="text-[10px] opacity-70">
                  1st: #{{ item.winningOrder?.[0] ?? '--' }} · Pre-sum: {{ (item.winningOrder ?? []).slice(0, 5).reduce((a, b) => a + b, 0) }}
                </div>
              </div>
              <span class="text-[11px] font-bold text-amber-400">View / Replay →</span>
            </button>
          </div>
        </div>
      </div>

      <!-- Rules & Paytable Drawer -->
      <div
        v-if="!isTv && activeDrawer === 'rules'"
        class="border-t p-3 text-xs space-y-3"
        :class="isDark ? 'bg-[#12062B] border-purple-500/25 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800'"
      >
        <div class="flex items-center justify-between gap-2">
          <p class="font-bold">Sure Balls 6/48 Paytable &amp; Colour Guide</p>
          <button type="button" class="font-semibold opacity-75 hover:opacity-100" @click="activeDrawer = null">Close</button>
        </div>

        <p v-if="rulesLoading" class="opacity-75">Loading rules...</p>
        <template v-else-if="rules">
          <div class="grid gap-3 md:grid-cols-2">
            <div>
              <p class="mb-1 text-[11px] font-bold uppercase tracking-wide opacity-75">Position Multipliers (6th to 35th Ball)</p>
              <div class="grid grid-cols-5 gap-1">
                <div
                  v-for="tier in rules.paytable"
                  :key="tier.position"
                  class="rounded border px-1.5 py-1 text-center"
                  :class="isDark ? 'border-purple-500/25 bg-white/5' : 'border-slate-200 bg-white'"
                >
                  <div class="text-[10px] opacity-70">Pos {{ tier.position }}</div>
                  <div class="font-mono font-extrabold text-amber-400">{{ tier.multiplier }}x</div>
                </div>
              </div>
            </div>

            <div>
              <p class="mb-1 text-[11px] font-bold uppercase tracking-wide opacity-75">Ball Colour Groups (48 Balls)</p>
              <div class="space-y-1">
                <div v-for="c in SUREBALL_COLOURS" :key="c.id" class="flex items-center gap-2">
                  <span class="w-14 shrink-0 rounded px-1.5 py-0.5 text-center text-[10px] font-bold text-white" :style="{ backgroundColor: c.hex }">
                    {{ c.name }}
                  </span>
                  <span class="font-mono text-[11px] opacity-85">
                    {{ [0, 1, 2, 3, 4, 5].map((k) => c.id + k * 8).join(', ') }}
                  </span>
                </div>
              </div>
              <p class="mt-2 text-[11px] leading-relaxed opacity-80">
                35 balls are drawn from 1–48 every {{ rules.roundMinutes }} minutes using provably-fair drand randomness. Yellow Screen doubles wins (2x), Clover positions double the ticket when hit, and +5 gives a 1x stake-back chance.
              </p>
            </div>
          </div>
        </template>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { sureballAudio } from '../services/sureballAudio'
import { startSureballStage, type StageHandle, type StageInput } from '../services/sureballStage'
import {
  SUREBALL_COLOURS,
  fetchSureballHistory,
  fetchSureballRound,
  fetchSureballRules,
  getSureballColour,
  roundEndMs,
  roundRevealMs,
  stageRoundOf,
  useSureballPublicLive,
  type SureballRoundSummaryDto,
  type SureballRulesDto,
} from '../services/sureballPublic'

const route = useRoute()

// ------------------------------------------------------------------ Sanitized Query Config

type EmbedLayout = 'full' | 'compact' | 'tv'
type EmbedTheme = 'dark' | 'light'

const qStr = (key: string) => {
  const v = route.query[key]
  return typeof v === 'string' ? v.trim() : Array.isArray(v) && typeof v[0] === 'string' ? v[0].trim() : ''
}

const layout = computed<EmbedLayout>(() => {
  const raw = qStr('layout').toLowerCase()
  return raw === 'compact' || raw === 'tv' ? raw : 'full'
})
const theme = computed<EmbedTheme>(() => (qStr('theme').toLowerCase() === 'light' ? 'light' : 'dark'))
const isTv = computed(() => layout.value === 'tv')
const isCompact = computed(() => layout.value === 'compact')
const isDark = computed(() => isTv.value || theme.value === 'dark')

const showControls = computed(() => qStr('controls') !== '0')
const showHistoryStrip = computed(() => {
  const raw = qStr('history')
  if (raw === '0') return false
  if (raw === '1') return true
  return !isTv.value
})

const headerBrand = computed(() => {
  const raw = qStr('brand')
    .replace(/[\u0000-\u001F\u007F<>"'&]/g, '')
    .trim()
    .slice(0, 32)
  return raw ? `${raw} · SURE BALLS` : 'SURE BALLS 6/48'
})

function parseBalls(input: unknown): number[] {
  const arr = Array.isArray(input)
    ? input.map((n) => Number(n))
    : String(input ?? '')
        .split(',')
        .map((s) => Number(s.trim()))
  const clean: number[] = []
  for (const n of arr) {
    if (Number.isInteger(n) && n >= 1 && n <= 48 && !clean.includes(n)) {
      clean.push(n)
      if (clean.length >= 20) break
    }
  }
  return clean
}

const highlightedBalls = ref<number[]>(parseBalls(qStr('picked') || qStr('highlight')))
const highlightedSet = computed(() => new Set(highlightedBalls.value))

// ------------------------------------------------------------------ Live State & Stage Setup

const { state, serverNowMs, loaded, failed, refresh } = useSureballPublicLive()

const rootRef = ref<HTMLDivElement | null>(null)
const containerRef = ref<HTMLDivElement | null>(null)
const canvasRef = ref<HTMLCanvasElement | null>(null)

const muted = ref(sureballAudio.isMuted())
const replaySpeed = ref<1 | 2>(qStr('speed') === '2' ? 2 : 1)
const replayStartedAt = ref<number | null>(null)
const replayingRound = ref<SureballRoundSummaryDto | null>(null)

const showPicker = ref(false)
const activeDrawer = ref<'history' | 'rules' | null>(null)
const selectedRound = ref<SureballRoundSummaryDto | null>(null)

const rules = ref<SureballRulesDto | null>(null)
const rulesLoading = ref(false)
const historyItems = ref<SureballRoundSummaryDto[]>([])
const historyPage = ref(1)
const historyTotalPages = ref(1)
const historyLoading = ref(false)

let stageHandle: StageHandle | null = null
let resizeObserver: ResizeObserver | null = null
let lastEmittedHeight = 0

const liveStageRound = computed(() => stageRoundOf(state.value, serverNowMs.value))
const activeStageRound = computed(() => (replayStartedAt.value !== null && replayingRound.value ? replayingRound.value : liveStageRound.value))
const displayRound = computed(() => activeStageRound.value ?? state.value?.activeRound ?? state.value?.lastRevealedRound ?? null)

const canReplay = computed(() => Boolean(replayingRound.value?.hasResult || liveStageRound.value?.hasResult || state.value?.lastRevealedRound?.hasResult))
const replayButtonLabel = computed(() => (liveStageRound.value?.hasResult ? 'Replay' : 'Replay Last'))

const settledRecentRounds = computed(() => (state.value?.recentRounds ?? []).filter((r) => r.hasResult && r.winningOrder?.length).slice(0, 8))

const revealedMainSet = computed(() => {
  const r = activeStageRound.value
  if (!r?.hasResult || !r.winningOrder?.length) return new Set<number>()
  const count = currentRevealedCount(r)
  return new Set(r.winningOrder.slice(0, count))
})

function currentRevealedCount(r: SureballRoundSummaryDto): number {
  const allLen = (r.winningOrder?.length ?? 0) + (r.isExtra5Triggered ? r.extra5Balls?.length ?? 0 : 0)
  if (allLen === 0) return 0
  const intervalMs = state.value?.ballIntervalMs ?? 2000
  if (replayStartedAt.value !== null) {
    const elapsed = (performance.now() - replayStartedAt.value) * replaySpeed.value
    return Math.min(allLen, Math.max(1, Math.floor(elapsed / intervalMs) + 1))
  }
  const revealMs = roundRevealMs(r)
  const elapsed = serverNowMs.value - revealMs
  if (elapsed < 0) return 0
  return Math.min(allLen, Math.max(1, Math.floor(elapsed / intervalMs) + 1))
}

const stageInput = (): StageInput => {
  const r =
    replayStartedAt.value !== null
      ? replayingRound.value ?? state.value?.lastRevealedRound ?? liveStageRound.value
      : liveStageRound.value
  return {
    round: r,
    nextRound: state.value?.nextRound ?? state.value?.activeRound ?? null,
    jackpotPoolAmount: state.value?.jackpotPoolAmount ?? 10000,
    serverNowMs: serverNowMs.value,
    ballIntervalMs: state.value?.ballIntervalMs ?? 2000,
    highlightedBalls: highlightedBalls.value,
    replaySpeed: replaySpeed.value,
    replayStartedAt: replayStartedAt.value,
  }
}

function mountStageIfReady() {
  if (stageHandle || !containerRef.value || !canvasRef.value) return
  stageHandle = startSureballStage(canvasRef.value, containerRef.value, stageInput, sureballAudio)
}

watch([loaded, () => state.value?.isEnabled, containerRef, canvasRef], () => {
  if (loaded.value && state.value && state.value.isEnabled !== false) {
    mountStageIfReady()
  }
})

// ------------------------------------------------------------------ Styling & Labels

const rootClass = computed(() => (isDark.value ? 'min-h-full bg-[#090316] text-white' : 'min-h-full bg-slate-100 text-slate-900'))

const frameClass = computed(() =>
  isTv.value
    ? 'flex h-screen w-full flex-col overflow-hidden bg-[#13072E]'
    : isDark.value
      ? 'flex w-full flex-col overflow-hidden rounded-2xl border border-purple-500/30 bg-[#13072E] shadow-xl'
      : 'flex w-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lg',
)

const stageWrapperClass = computed(() => {
  if (isTv.value) return 'flex-1 min-h-0'
  if (isCompact.value) return 'aspect-[4/4.35] sm:aspect-[16/10] max-h-[440px]'
  return 'aspect-[4/4.35] sm:aspect-[16/10] max-h-[560px]'
})

const controlBtnClass = (active: boolean) =>
  active
    ? 'inline-flex items-center gap-1 rounded-full bg-amber-400 px-2.5 py-1 text-[11px] font-bold text-[#091E3A] shadow transition'
    : isDark.value
      ? 'inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-white/20 transition'
      : 'inline-flex items-center gap-1 rounded-full border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 transition'

const statusLabel = computed(() => {
  if (replayStartedAt.value !== null) return 'REPLAY MODE'
  const r = displayRound.value
  if (!r) return 'STANDBY'
  if (r.isVoided || r.phase === 'VOIDED') return 'VOIDED'
  if (r.phase === 'DRAWING') return `DRAWING · #${String(r.roundNumber).padStart(3, '0')}`
  if (r.phase === 'BETTING_CLOSED') return `CLOSED · #${String(r.roundNumber).padStart(3, '0')}`
  if (r.phase === 'SETTLED') return `SETTLED · #${String(r.roundNumber).padStart(3, '0')}`
  return `OPEN · #${String(r.roundNumber).padStart(3, '0')}`
})

const statusDotClass = computed(() => {
  if (replayStartedAt.value !== null) return 'bg-cyan-700'
  const p = displayRound.value?.phase
  if (p === 'DRAWING') return 'bg-fuchsia-600 animate-ping'
  if (p === 'BETTING_CLOSED') return 'bg-amber-700'
  if (p === 'OPEN') return 'bg-emerald-600 animate-pulse'
  return 'bg-slate-700'
})

const statusBadgeClass = computed(() => {
  if (replayStartedAt.value !== null) return 'border-cyan-400/50 bg-cyan-500/20 text-cyan-200'
  const p = displayRound.value?.phase
  if (p === 'DRAWING') return 'border-fuchsia-400/50 bg-fuchsia-500/20 text-fuchsia-200'
  if (p === 'BETTING_CLOSED') return 'border-amber-400/50 bg-amber-500/20 text-amber-200'
  if (p === 'OPEN') {
    return isDark.value ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200' : 'border-emerald-300 bg-emerald-50 text-emerald-800'
  }
  return isDark.value ? 'border-white/20 bg-white/10 text-slate-200' : 'border-slate-300 bg-slate-100 text-slate-700'
})

const countdownText = computed(() => {
  const open = state.value?.activeRound
  if (!open || open.phase !== 'OPEN') return ''
  const remSec = Math.max(0, Math.floor((roundEndMs(open) - serverNowMs.value) / 1000))
  const m = String(Math.floor(remSec / 60)).padStart(2, '0')
  const s = String(remSec % 60).padStart(2, '0')
  return `Closes in ${m}:${s}`
})

const lastSyncLabel = computed(() =>
  new Date(serverNowMs.value).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
)

const formatNaira = (v: number) => `₦${Math.round(v).toLocaleString('en-NG')}`

// ------------------------------------------------------------------ Actions

function toggleMute() {
  const next = !muted.value
  sureballAudio.setMuted(next)
  muted.value = next
}

function startReplay(target?: SureballRoundSummaryDto | null) {
  const roundToPlay = target ?? replayingRound.value ?? (liveStageRound.value?.hasResult ? liveStageRound.value : state.value?.lastRevealedRound ?? null)
  if (!roundToPlay?.hasResult) return
  replayingRound.value = roundToPlay
  sureballAudio.unlock()
  stageHandle?.resetCues()
  replayStartedAt.value = performance.now()
}

function stopReplay() {
  replayStartedAt.value = null
  replayingRound.value = null
}

function replaySpecificRound(r: SureballRoundSummaryDto) {
  startReplay(r)
}

function inspectRound(r: SureballRoundSummaryDto) {
  selectedRound.value = selectedRound.value?.dailyGameId === r.dailyGameId ? null : r
}

function togglePickedBall(n: number) {
  if (highlightedBalls.value.includes(n)) {
    highlightedBalls.value = highlightedBalls.value.filter((b) => b !== n)
  } else if (highlightedBalls.value.length < 20) {
    highlightedBalls.value = [...highlightedBalls.value, n]
  }
}

async function loadHistory(page = 1) {
  historyLoading.value = true
  try {
    const res = await fetchSureballHistory(page, 10)
    historyItems.value = res.items
    historyPage.value = res.page
    historyTotalPages.value = res.totalPages
  } catch {
    // Non-fatal: keep existing items
  } finally {
    historyLoading.value = false
  }
}

async function toggleDrawer(drawer: 'history' | 'rules') {
  selectedRound.value = null
  if (activeDrawer.value === drawer) {
    activeDrawer.value = null
    return
  }
  activeDrawer.value = drawer
  if (drawer === 'history' && !historyItems.value.length) {
    await loadHistory(1)
  } else if (drawer === 'rules' && !rules.value) {
    rulesLoading.value = true
    try {
      rules.value = await fetchSureballRules()
    } catch {
      // Non-fatal
    } finally {
      rulesLoading.value = false
    }
  }
}

// ------------------------------------------------------------------ Parent postMessage Bridge

function postToParent(payload: Record<string, unknown>) {
  if (typeof window === 'undefined' || window.parent === window) return
  try {
    window.parent.postMessage(payload, '*')
  } catch {
    // Ignore restricted embedding contexts
  }
}

let readySent = false
let lastStateSig = ''
let closedRoundId: number | null = null
let revealTrackedRoundId: number | null = null
let lastEmittedBallPos = 0
let settledSentForRoundId: number | null = null

watch(
  () => [state.value, serverNowMs.value] as const,
  ([s]) => {
    if (!s) return

    if (!readySent) {
      readySent = true
      postToParent({
        type: 'maxilotto:sureballs:ready',
        version: 1,
        layout: layout.value,
        theme: theme.value,
        roundCode: displayRound.value?.roundCode ?? null,
        isEnabled: s.isEnabled !== false,
      })
    }

    const active = s.activeRound ?? null
    const sig = `${active?.dailyGameId ?? ''}:${active?.phase ?? ''}:${s.isEnabled !== false}:${s.jackpotPoolAmount}`
    if (sig !== lastStateSig) {
      lastStateSig = sig
      postToParent({
        type: 'maxilotto:sureballs:state',
        dailyGameId: active?.dailyGameId ?? null,
        roundCode: active?.roundCode ?? null,
        roundNumber: active?.roundNumber ?? null,
        phase: active?.phase ?? null,
        jackpotPoolAmount: s.jackpotPoolAmount,
        bettingClosesAtUnixMs: active ? roundEndMs(active) : null,
        revealAtUnixMs: active ? roundRevealMs(active) : null,
        isEnabled: s.isEnabled !== false,
      })

      if (active?.phase === 'BETTING_CLOSED' && closedRoundId !== active.dailyGameId) {
        closedRoundId = active.dailyGameId
        postToParent({
          type: 'maxilotto:sureballs:round_closed',
          dailyGameId: active.dailyGameId,
          roundCode: active.roundCode,
          roundNumber: active.roundNumber,
        })
      }
    }

    // Track live ball reveal progression on the live stage round (not replays)
    const liveR = liveStageRound.value
    if (liveR?.hasResult && liveR.winningOrder?.length) {
      const allBalls = [...liveR.winningOrder, ...(liveR.isExtra5Triggered ? liveR.extra5Balls ?? [] : [])]
      const intervalMs = s.ballIntervalMs ?? 2000
      const elapsed = serverNowMs.value - roundRevealMs(liveR)
      const revealedNow = elapsed < 0 ? 0 : Math.min(allBalls.length, Math.max(1, Math.floor(elapsed / intervalMs) + 1))

      if (revealTrackedRoundId !== liveR.dailyGameId) {
        revealTrackedRoundId = liveR.dailyGameId
        // If viewer joined mid-draw, sync index cleanly without blasting past balls
        lastEmittedBallPos = revealedNow > 1 ? revealedNow : 0
      }

      while (lastEmittedBallPos < revealedNow) {
        lastEmittedBallPos++
        const ball = allBalls[lastEmittedBallPos - 1]
        if (ball !== undefined) {
          postToParent({
            type: 'maxilotto:sureballs:ball_revealed',
            dailyGameId: liveR.dailyGameId,
            roundCode: liveR.roundCode,
            roundNumber: liveR.roundNumber,
            position: lastEmittedBallPos,
            ball,
            colour: getSureballColour(ball).name,
            isClover: liveR.cloverPositions?.includes(lastEmittedBallPos) ?? false,
            isExtra5: lastEmittedBallPos > 35,
            matchedHighlight: highlightedSet.value.has(ball),
          })
        }
      }

      if (revealedNow >= allBalls.length && settledSentForRoundId !== liveR.dailyGameId) {
        settledSentForRoundId = liveR.dailyGameId
        postToParent({
          type: 'maxilotto:sureballs:round_settled',
          dailyGameId: liveR.dailyGameId,
          roundCode: liveR.roundCode,
          roundNumber: liveR.roundNumber,
          winningOrder: liveR.winningOrder,
          extra5Balls: liveR.isExtra5Triggered ? liveR.extra5Balls ?? [] : [],
          cloverPositions: liveR.cloverPositions ?? [],
          isYellowScreen: liveR.isYellowScreen,
          isExtra5Triggered: liveR.isExtra5Triggered,
          jackpotCodeDrawn: liveR.jackpotCodeDrawn ?? null,
          jackpotPoolAtDraw: liveR.jackpotPoolAtDraw ?? null,
        })
      }
    }
  },
  { deep: false },
)

async function handleParentMessage(ev: MessageEvent) {
  const data = ev.data
  if (!data || typeof data !== 'object') return
  const msg = data as Record<string, unknown>
  const type = typeof msg.type === 'string' ? msg.type : ''

  if (type === 'maxilotto:sureballs:highlight' || type === 'setHighlight') {
    highlightedBalls.value = parseBalls(msg.balls ?? msg.picked)
  } else if (type === 'maxilotto:sureballs:live') {
    stopReplay()
  } else if (type === 'maxilotto:sureballs:mute' && typeof msg.muted === 'boolean') {
    sureballAudio.setMuted(msg.muted)
    muted.value = msg.muted
  } else if (type === 'maxilotto:sureballs:replay') {
    const code = typeof msg.roundCode === 'string' ? msg.roundCode.trim() : ''
    if (code && /^[A-Za-z0-9_-]{3,40}$/.test(code)) {
      try {
        const fetched = await fetchSureballRound(code)
        startReplay(fetched)
        return
      } catch {
        // Fallback to current/last revealed round
      }
    }
    startReplay()
  }
}

watch(
  () => liveStageRound.value?.dailyGameId,
  () => {
    if (replayStartedAt.value !== null && !replayingRound.value) {
      replayStartedAt.value = null
    }
  },
)

onMounted(async () => {
  window.addEventListener('message', handleParentMessage)

  if (qStr('sound') === '1') {
    // Web Audio requires a user gesture before playback; arm auto-unmute on first pointerdown
    const unlockOnce = () => {
      sureballAudio.setMuted(false)
      muted.value = false
      window.removeEventListener('pointerdown', unlockOnce)
    }
    window.addEventListener('pointerdown', unlockOnce, { once: true })
  }

  if (rootRef.value && typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect
      if (!rect) return
      const h = Math.round(rect.height)
      if (Math.abs(h - lastEmittedHeight) >= 2) {
        lastEmittedHeight = h
        postToParent({ type: 'maxilotto:sureballs:resize', height: h, width: Math.round(rect.width) })
      }
    })
    resizeObserver.observe(rootRef.value)
  }

  // Optional ?round=<code> query param loads & replays a specific historical draw on open
  const requestedRound = qStr('round')
  if (requestedRound && /^[A-Za-z0-9_-]{3,40}$/.test(requestedRound)) {
    try {
      const fetched = await fetchSureballRound(requestedRound)
      if (fetched.hasResult) startReplay(fetched)
    } catch {
      // Fall through cleanly to live draw
    }
  }
})

onUnmounted(() => {
  window.removeEventListener('message', handleParentMessage)
  resizeObserver?.disconnect()
  resizeObserver = null
  stageHandle?.stop()
  stageHandle = null
})
</script>
