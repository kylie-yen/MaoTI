<script setup lang="ts">
import { computed } from "vue";
import type { Dimension, Totals } from "@/lib/schema";

const props = defineProps<{
  dimensions: Dimension[];
  totals: Totals;
}>();

const MIN_BAR_PERCENT = 8;

const rows = computed(() => {
  const values = props.dimensions.map((dimension) => props.totals[dimension.id] ?? 0);
  const maxAbs = Math.max(2, ...values.map((value) => Math.abs(value)));

  return props.dimensions.map((dimension) => {
    const value = props.totals[dimension.id] ?? 0;
    return {
      id: dimension.id,
      name: dimension.name,
      value,
      label: `${value >= 0 ? "+" : ""}${value}`,
      percent: Math.max(MIN_BAR_PERCENT, Math.round((Math.abs(value) / maxAbs) * 100)),
    };
  });
});
</script>

<template>
  <p v-if="!rows.length" class="empty">还没有可展示的维度。</p>
  <div v-else class="score-list">
    <div v-for="row in rows" :key="row.id" class="score-item">
      <div class="score-head">
        <span class="score-name">{{ row.name }}</span>
        <span class="score-value">{{ row.label }}</span>
      </div>
      <div class="score-bar">
        <span :style="{ width: `${row.percent}%` }"></span>
      </div>
    </div>
  </div>
</template>
