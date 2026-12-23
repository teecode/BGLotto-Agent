// Documentation text with code marked in backticks: each `marked` part is shown as code, so field names, values,
// paths and error codes stand out from the words around them. Plain text otherwise: nothing is read as HTML.

import { defineComponent, h, type PropType } from 'vue'
import type { DocValue } from '@/services/agencyApiCatalog'

export const CODE_CLASS =
  'rounded bg-gray-100 px-1 py-px font-mono text-[0.92em] font-semibold text-navy-800 ring-1 ring-inset ring-gray-200 dark:bg-navy-700 dark:text-white dark:ring-navy-600'

/** Splits on backticks: odd parts are code */
export const docTextParts = (text: string) =>
  text.split(/(`[^`]+`)/g).filter(Boolean).map((part) =>
    part.length > 2 && part.startsWith('`') && part.endsWith('`') ? { code: true, text: part.slice(1, -1) } : { code: false, text: part }
  )

export const DocText = defineComponent({
  name: 'DocText',
  props: { text: { type: String, default: '' } },
  setup(p) {
    return () => h('span', docTextParts(p.text).map((part) => (part.code ? h('code', { class: CODE_CLASS }, part.text) : part.text)))
  }
})

/** The values a field takes, one a line: the value as code, the default marked, then what it means */
export const DocValues = defineComponent({
  name: 'DocValues',
  props: { values: { type: Array as PropType<DocValue[]>, default: () => [] } },
  setup(p) {
    return () =>
      p.values.length
        ? h(
            'ul',
            { class: 'mt-1.5 space-y-0.5' },
            p.values.map((v) =>
              // inline, so a long meaning wraps under its value instead of dropping to a line of its own
              h('li', { key: v.value, class: 'leading-relaxed' }, [
                h('code', { class: CODE_CLASS }, v.value),
                v.isDefault
                  ? h('span', { class: 'ml-1.5 rounded bg-emerald-50 px-1 align-middle text-[10px] font-bold uppercase tracking-wide text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300' }, 'default')
                  : null,
                v.about ? h('span', { class: 'ml-1.5' }, [h(DocText, { text: v.about })]) : null
              ])
            )
          )
        : null
  }
})
