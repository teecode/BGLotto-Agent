<template>
  <div
    v-if="total > 0"
    class="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-3 text-xs text-navy-500 dark:border-navy-700 dark:text-navy-300"
  >
    <span>{{ first.toLocaleString() }}–{{ last.toLocaleString() }} of {{ total.toLocaleString() }} {{ noun }}</span>
    <div v-if="total > pageSize" class="flex items-center gap-2">
      <button
        type="button"
        class="rounded-lg border border-gray-200 px-2.5 py-1 font-semibold disabled:opacity-40 dark:border-navy-600"
        :disabled="page <= 1"
        @click="emit('go', page - 1)"
      >
        Previous
      </button>
      <span>Page {{ page }} of {{ pages }}</span>
      <button
        type="button"
        class="rounded-lg border border-gray-200 px-2.5 py-1 font-semibold disabled:opacity-40 dark:border-navy-600"
        :disabled="!hasMore"
        @click="emit('go', page + 1)"
      >
        Next
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  page: number
  pageSize: number
  total: number
  hasMore: boolean
  /** What is being counted, e.g. "events" */
  noun: string
}>()
const emit = defineEmits<{ go: [page: number] }>()

const first = computed(() => (props.page - 1) * props.pageSize + 1)
const last = computed(() => Math.min(props.total, props.page * props.pageSize))
const pages = computed(() => Math.max(1, Math.ceil(props.total / props.pageSize)))
</script>
