<script setup lang="ts">
import { computed } from "vue";
import type { Dimension, Option, Question, Totals } from "@/lib/schema";
import ScoreList from "./ScoreList.vue";

const props = defineProps<{
  question: Question;
  index: number;
  total: number;
  dimensions: Dimension[];
  totals: Totals;
}>();

const emit = defineEmits<{
  choose: [option: Option];
  quit: [];
}>();

const current = computed(() => props.index + 1);
const progressPercent = computed(() =>
  props.total ? (current.value / props.total) * 100 : 0,
);
</script>

<template>
  <section class="question-view view active" aria-labelledby="question-heading">
    <div class="question-layout">
      <article class="card question-card">
        <div class="progress-row">
          <div class="progress-meta">
            <span class="progress-kicker">答题进度</span>
            <strong class="progress-count">第 {{ current }} / {{ total }} 题</strong>
          </div>
          <button class="text-button" type="button" @click="emit('quit')">退出测试</button>
        </div>

        <div class="progress-bar" role="progressbar" aria-label="答题进度" :aria-valuenow="current" aria-valuemin="1" :aria-valuemax="total">
          <div class="progress-fill" :style="{ width: `${progressPercent}%` }"></div>
        </div>

        <h1 id="question-heading" class="question-text">{{ question.text }}</h1>
        <p class="question-note">
          别端着。你现在不是在做心理问卷，你是在决定今晚要不要继续巡逻。
        </p>

        <div class="options" aria-label="选择一个答案">
          <button
            v-for="option in question.options"
            :key="option.id"
            class="option-button"
            type="button"
            @click="emit('choose', option)"
          >
            <span class="option-mark">{{ option.id }}</span>
            <span class="option-copy">{{ option.text }}</span>
          </button>
        </div>
      </article>

      <aside class="question-aside" aria-label="作答辅助信息">
        <div class="hint-box">
          <h3 class="side-title">作答方式</h3>
          <p class="side-copy">
            看到哪个选项最像你会做出来的反应，就按哪个。没有标准答案，只有你自己的猫脾气。
          </p>
        </div>
        <div class="score-box">
          <h3 class="side-title">六维即时摘要</h3>
          <ScoreList :dimensions="dimensions" :totals="totals" />
        </div>
      </aside>
    </div>
  </section>
</template>
