import { useAuthStore } from '@/stores/auth'

/**
 * The agency web calls the agent's business an agency, not a shop. Text that comes from the API still says "shop":
 * error messages, notices, wallet descriptions saved with past transactions, and the Maxi University lessons and
 * quiz. Every such text goes through `agencyWords` before it is shown.
 *
 * - "shop" becomes "agency", "Shops" becomes "Agencies", "a shop" becomes "an agency", "betshop" becomes "agency",
 *   and the case of the first letter (or of the whole word) is kept.
 * - "a shop agent" becomes "an agent" rather than "an agency agent".
 * - Only the whole word changes: "shopping", "workshop" and "ShopCode" are left alone.
 * - Web addresses are left alone, and so is the agent's own agency name ("Mega Shop Ikeja"), plus any other names
 *   passed in `keep`.
 */
const AGENT = /\b([aA]\s+)?(?:bet\s?)?shop\s+(agents?)\b/gi
const WORD = /\b([aA]\s+)?((?:bet\s?)?shop)(s)?\b/gi
const ADDRESS = /(?:https?:\/\/|www\.)\S+/gi

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

function ownAgencyName(): string {
  try {
    const name = useAuthStore().user?.shopName
    return typeof name === 'string' ? name.trim() : ''
  } catch {
    return ''
  }
}

/** "a" before a word that now starts with a vowel reads "an"; the article's case and the space after it are kept */
function withArticle(article: string | undefined, word: string, shouting: boolean): string {
  if (!article) return word
  const an = article[0] === 'A' ? (shouting ? 'AN' : 'An') : 'an'
  return an + article.slice(1) + word
}

function swap(_match: string, article: string | undefined, word: string, plural: string | undefined): string {
  const shouting = word.length > 1 && word === word.toUpperCase()
  let out = plural ? 'agencies' : 'agency'
  if (shouting) out = out.toUpperCase()
  else if (word[0] === word[0].toUpperCase()) out = out[0].toUpperCase() + out.slice(1)
  return withArticle(article, out, shouting)
}

function swapAgent(_match: string, article: string | undefined, agent: string): string {
  return withArticle(article, agent, agent === agent.toUpperCase())
}

const rewrite = (text: string) => text.replace(AGENT, swapAgent).replace(WORD, swap)

export function agencyWords(text: string, keep?: Array<string | null | undefined>): string
export function agencyWords(text: string | null | undefined, keep?: Array<string | null | undefined>): string | null | undefined
export function agencyWords(text: string | null | undefined, keep: Array<string | null | undefined> = []) {
  if (typeof text !== 'string' || !/shop/i.test(text)) return text

  const names = [ownAgencyName(), ...keep]
    .map((name) => (typeof name === 'string' ? name.trim() : ''))
    // A name that is only the word itself would stop every "shop" from changing
    .filter((name) => /shop/i.test(name) && !/^(bet\s?)?shops?$/i.test(name))
    // Longest first, so "Mega Shop Ikeja 2" is kept whole rather than as "Mega Shop Ikeja"
    .sort((a, b) => b.length - a.length)

  const protectedParts = new RegExp(
    [ADDRESS.source, ...names.map(escapeRegExp)].join('|'),
    'gi'
  )

  let out = ''
  let from = 0
  for (const kept of text.matchAll(protectedParts)) {
    const at = kept.index ?? 0
    out += rewrite(text.slice(from, at)) + kept[0]
    from = at + kept[0].length
  }
  return out + rewrite(text.slice(from))
}
