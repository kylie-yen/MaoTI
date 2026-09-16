<script setup lang="ts">
import { computed } from "vue";
import type { QuizData } from "@/lib/schema";

const props = defineProps<{
  data: QuizData | null;
  loading: boolean;
  loadError: string;
  statusText: string;
  hasResult: boolean;
}>();

const emit = defineEmits<{
  start: [];
}>();

const title = computed(() =>
  props.data ? "测测你是哪种猫格" : "你本来就是猫。",
);

const subtitle = computed(() => {
  if (!props.data) {
    return "正在确认题库气质和结果匹配逻辑，请先别急着把尾巴藏起来。";
  }
  return props.data.project.description || "不是你像猫，是你本来就是猫。";
});

const startLabel = computed(() => {
  if (props.loading) {
    return "正在叼来题目…";
  }
  return props.loadError ? "读取失败" : "开始测试";
});
</script>

<template>
  <section class="home-view view active" aria-labelledby="home-title">
    <div class="home-hero">
      <div class="home-copy">
        <p class="eyebrow">MaoTI / no. 01</p>
        <h1 id="home-title" class="title">{{ title }}</h1>
        <p class="subtitle">{{ subtitle }}</p>
        <div class="actions" aria-label="开始测试">
          <button class="button" type="button" :disabled="!data" @click="emit('start')">
            {{ startLabel }}
          </button>
          <button
            v-if="hasResult"
            class="ghost-button"
            type="button"
            @click="emit('start')"
          >
            再测一次
          </button>
        </div>
      </div>
      <div class="cat-stamp" aria-hidden="true">
        <span>CAT</span><strong>?</strong><span>TYPE</span>
      </div>
    </div>

    <div v-if="loading || loadError" class="status" aria-live="polite">
      <p class="status-title">{{ statusText }}</p>
      <p v-if="loadError" class="error" role="alert">{{ loadError }}</p>
    </div>

    <section class="home-notes" aria-label="测试说明">
      <p class="note-number">01—03 min</p>
      <p>跟着直觉选。24 道题，会沿着你的反应方式，找到最接近的一只猫。</p>
      <p>没有标准答案，也不用把自己装得很懂猫。</p>
    </section>
    <p class="footer-note">{{ data?.project.disclaimer ?? "" }}</p>
  </section>
</template>
