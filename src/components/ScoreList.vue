<script setup lang="ts">
import { computed } from "vue";
import type { Dimension, Totals } from "@/lib/schema";

const props = defineProps<{
  dimensions: Dimension[];
  totals: Totals;
}>();

const rows = computed(() => {
  return props.dimensions.map((dimension) => {
    const value = props.totals[dimension.id] ?? 0;
    return {
      id: dimension.id,
      name: dimension.name,
      value,
      label: `${value >= 0 ? "+" : ""}${value}`,
      tendency: value > 0 ? "偏高" : value < 0 ? "偏低" : "平衡",
    };
  });
});
</script>

<template>
  <p v-if="!rows.length" class="empty">还没有可展示的维度。</p>
  <dl v-else class="score-list">
    <div v-for="row in rows" :key="row.id" class="score-item">
      <dt class="score-head">
        <span class="score-name">{{ row.name }}</span>
      </dt>
      <dd class="score-reading">
        <span>{{ row.tendency }}</span>
        <strong class="score-value">{{ row.label }}</strong>
      </dd>
    </div>
  </dl>
</template>
