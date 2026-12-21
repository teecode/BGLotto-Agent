import axios from 'axios'
import { onMounted, onUnmounted, ref } from 'vue'
import type { StageRound } from './sureballStage'

// Unauthenticated client scoped exclusively to public [AllowAnonymous] Sure Balls endpoints so
// embedding the draw window on third-party sites never attaches AgencyWeb tokens or triggers 401 redirects.
const publicHttp = axios.create({
  baseURL: import.meta.env.VITE_APP_API_URL,
  timeout: 12_000,
})

export interface SureballTimeDto {
  serverTimeUtc: string
  serverTimeLocal: string
  unixTimeMs: number
}

export interface SureballPaytableTierDto {
  position: number
  multiplier: number
}

export interface SureballColourDto {
  colourId: number
  name: string
  hex: string
  balls: number[]
}

export interface SureballRulesDto {
  gameId: number
  gameCode: string
  gameName: string
  gameType: number
  isEnabled?: boolean
  jackpotCodeDigits?: number
  roundMinutes: number
  holdPercent: number
  activePaytableVersion: number
  cloverEnabled: boolean
  extra5ProbPercent: number
  yellowProbPercent: number
  jackpotContributionPct: number
  jackpotSeed: number
  jackpotMinTicketStake: number
  jackpotPoolAmount: number
  minStakePerLine: number
  maxStakePerLine: number
  minTicketStake: number
  maxTicketStake: number
  maxPayout: number
  drandOffsetSeconds: number
  revealDelaySeconds: number
  ballIntervalMs: number
  paytable: SureballPaytableTierDto[]
  colours: SureballColourDto[]
}

export interface SureballRoundSummaryDto extends StageRound {
  roundCode: string
  date: string
  startDatetime: string
  endDatetime: string
  revealAt: string
  drawCompletedAt?: string | null
  drawCompletedAtUnixMs?: number | null
  paytableVersion: number
  holdPercent: number
  isActive: boolean
  isValidated: boolean
  hasResult: boolean
  winningOrder: number[]
  extra5Balls: number[]
  cloverPositions: number[]
  isYellowScreen: boolean
  isExtra5Triggered: boolean
  jackpotCodeDrawn?: string | null
  jackpotPoolAtDraw?: number | null
  drandRound?: number | null
  source?: string | null
}

export interface SureballStateDto {
  serverTimeUtc: string
  serverTimeLocal: string
  unixTimeMs: number
  isEnabled?: boolean
  jackpotPoolAmount: number
  holdPercent: number
  activePaytableVersion: number
  ballIntervalMs: number
  revealDelaySeconds: number
  activeRound?: SureballRoundSummaryDto | null
  nextRound?: SureballRoundSummaryDto | null
  lastRevealedRound?: SureballRoundSummaryDto | null
  recentRounds: SureballRoundSummaryDto[]
}

export interface SureballHistoryResponseDto {
  page: number
  pageSize: number
  totalCount: number
  totalPages: number
  items: SureballRoundSummaryDto[]
}

export const SUREBALL_COLOURS = [
  { id: 1, name: 'Red', hex: '#E53935', dark: '#8E1411' },
  { id: 2, name: 'Green', hex: '#43A047', dark: '#1B5E20' },
  { id: 3, name: 'Blue', hex: '#1E88E5', dark: '#0D47A1' },
  { id: 4, name: 'Purple', hex: '#8E24AA', dark: '#4A148C' },
  { id: 5, name: 'Brown', hex: '#8D5524', dark: '#4E2A0B' },
  { id: 6, name: 'Yellow', hex: '#FDD835', dark: '#C49000' },
  { id: 7, name: 'Orange', hex: '#FB8C00', dark: '#B25800' },
  { id: 8, name: 'Black', hex: '#37474F', dark: '#10181C' },
]

export function getSureballColour(ball: number) {
  const idx = (ball - 1) % 8
  return SUREBALL_COLOURS[idx >= 0 && idx < 8 ? idx : 0]
}

/** Lagos has no daylight saving: a zone-less API time is always UTC+01:00. */
export function lagosTimeToMs(value?: string | null): number {
  if (!value) return 0
  const text = value.trim()
  const ms = Date.parse(/(Z|[+-]\d{2}:?\d{2})$/i.test(text) ? text : `${text}+01:00`)
  return Number.isNaN(ms) ? 0 : ms
}

export const roundStartMs = (r?: SureballRoundSummaryDto | null) => (r ? r.startUnixMs ?? lagosTimeToMs(r.startDatetime) : 0)
export const roundEndMs = (r?: SureballRoundSummaryDto | null) => (r ? r.endUnixMs ?? lagosTimeToMs(r.endDatetime) : 0)
export const roundRevealMs = (r?: SureballRoundSummaryDto | null) => (r ? r.revealAtUnixMs ?? lagosTimeToMs(r.revealAt) : 0)

export async function fetchSureballTime(): Promise<SureballTimeDto> {
  const res = await publicHttp.get<SureballTimeDto>('sureballs/time')
  return res.data
}

export async function fetchSureballState(): Promise<SureballStateDto> {
  const res = await publicHttp.get<SureballStateDto>('sureballs/state')
  return res.data
}

export async function fetchSureballRules(): Promise<SureballRulesDto> {
  const res = await publicHttp.get<SureballRulesDto>('sureballs/rules')
  return res.data
}

export async function fetchSureballHistory(page = 1, pageSize = 10, date?: string): Promise<SureballHistoryResponseDto> {
  const res = await publicHttp.get<SureballHistoryResponseDto>('sureballs/history', {
    params: { page, pageSize, ...(date ? { date } : {}) },
  })
  return res.data
}

export async function fetchSureballRound(roundCode: string): Promise<SureballRoundSummaryDto> {
  const res = await publicHttp.get<SureballRoundSummaryDto>(`sureballs/round/${encodeURIComponent(roundCode)}`)
  return res.data
}

/**
 * Clock-synced live polling loop matching MaxiLotto Online Web & POS TV:
 * syncs /time every 60s (corrected by half RTT), ticks serverNowMs at 250ms,
 * and polls /state every 2s around active draws or 5s while idle.
 */
export function useSureballPublicLive() {
  const state = ref<SureballStateDto | null>(null)
  const serverNowMs = ref(Date.now())
  const loaded = ref(false)
  const failed = ref(false)

  let offsetMs = 0
  let stopped = false
  let pollTimer: number | undefined
  let syncTimer: number | undefined
  let tickTimer: number | undefined

  async function syncClock() {
    try {
      const t0 = Date.now()
      const t = await fetchSureballTime()
      const t1 = Date.now()
      const roundTrip = t1 - t0
      if (roundTrip < 5_000) offsetMs = t.unixTimeMs + roundTrip / 2 - t1
    } catch {
      // Keep last known offset until next sync attempt
    }
  }

  function nextPollMs(): number {
    const s = state.value
    if (!s) return 3_000
    const drawing =
      s.lastRevealedRound?.phase === 'DRAWING' ||
      s.recentRounds?.some((r) => r.phase === 'DRAWING' || r.phase === 'BETTING_CLOSED')
    if (drawing) return 2_000
    const closeMs = roundEndMs(s.activeRound)
    if (closeMs && closeMs - (Date.now() + offsetMs) <= 15_000) return 2_000
    return 5_000
  }

  async function poll() {
    try {
      state.value = await fetchSureballState()
      failed.value = false
    } catch {
      if (!state.value) failed.value = true
    } finally {
      loaded.value = true
    }
    if (!stopped) pollTimer = window.setTimeout(poll, nextPollMs())
  }

  async function refresh() {
    window.clearTimeout(pollTimer)
    await syncClock()
    await poll()
  }

  function onVisibilityChange() {
    if (document.visibilityState === 'visible' && !stopped) {
      void refresh()
    }
  }

  onMounted(() => {
    void syncClock()
    syncTimer = window.setInterval(syncClock, 60_000)
    tickTimer = window.setInterval(() => {
      serverNowMs.value = Date.now() + offsetMs
    }, 250)
    document.addEventListener('visibilitychange', onVisibilityChange)
    void poll()
  })

  onUnmounted(() => {
    stopped = true
    window.clearTimeout(pollTimer)
    window.clearInterval(syncTimer)
    window.clearInterval(tickTimer)
    document.removeEventListener('visibilitychange', onVisibilityChange)
  })

  return { state, serverNowMs, loaded, failed, refresh }
}

/** The round the stage shows: drawing now, just closed, brief post-draw cooldown, else OPEN round. */
export function stageRoundOf(state: SureballStateDto | null | undefined, serverNowMs = Date.now()): SureballRoundSummaryDto | null {
  if (!state) return null
  const latest = state.lastRevealedRound
  if (latest && (latest.phase === 'DRAWING' || !latest.hasResult)) return latest
  if (state.activeRound?.phase === 'BETTING_CLOSED') return state.activeRound
  if (latest?.hasResult) {
    const completedMs =
      latest.drawCompletedAtUnixMs ??
      (latest.revealAtUnixMs ? latest.revealAtUnixMs + 35 * (state.ballIntervalMs ?? 2000) : 0)
    if (completedMs && serverNowMs - completedMs < 20_000) return latest
  }
  return state.activeRound ?? latest ?? null
}
