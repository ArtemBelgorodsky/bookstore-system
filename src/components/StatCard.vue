<script setup>
const accents = {
  indigo: 'bg-indigo-50',
  emerald: 'bg-emerald-50',
  amber: 'bg-amber-50',
  red: 'bg-red-50',
  sky: 'bg-sky-50',
  violet: 'bg-violet-50',
  slate: 'bg-slate-50',
}

defineProps({
  icon: { type: String, default: '📊' },
  label: { type: String, required: true },
  value: { type: [String, Number], required: true },
  accent: { type: String, default: 'indigo' },
  hint: { type: String, default: '' },
})
</script>

<template>
  <div class="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
    <div class="flex items-center gap-3">
      <div
        class="h-11 w-11 rounded-lg flex items-center justify-center text-xl shrink-0"
        :class="accents[accent] || accents.indigo"
      >
        {{ icon }}
      </div>
      <div class="min-w-0">
        <div class="text-xs font-medium text-slate-500 truncate">{{ label }}</div>
        <div class="text-xl font-semibold text-slate-900 truncate">{{ value }}</div>
        <div v-if="hint" class="text-[11px] text-slate-400 truncate">{{ hint }}</div>
      </div>
    </div>
  </div>
</template>