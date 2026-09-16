<script setup lang="ts">
import { onMounted } from "vue";
import { useQuiz } from "@/composables/useQuiz";
import HomeView from "@/components/HomeView.vue";
import QuestionView from "@/components/QuestionView.vue";
import ResultView from "@/components/ResultView.vue";

const {
  data,
  view,
  index,
  totals,
  loading,
  loadError,
  hasResult,
  dimensions,
  currentQuestion,
  total,
  statusText,
  primaryMatch,
  secondaryMatch,
  load,
  start,
  choose,
  goHome,
} = useQuiz();

onMounted(load);
</script>

<template>
  <a class="skip-link" href="#main-content">跳到主要内容</a>
  <div class="shell">
    <header class="site-header">
      <a class="brand" href="#main-content" aria-label="MaoTI 首页">
        <span class="brand-mark" aria-hidden="true">M</span>
        <span>{{ data?.project.name ?? "MaoTI" }}</span>
      </a>
      <p class="header-note">猫格观察室 · 娱乐测试</p>
    </header>

    <main id="main-content" tabindex="-1">
      <HomeView
        v-if="view === 'home'"
        :data="data"
        :loading="loading"
        :load-error="loadError"
        :status-text="statusText"
        :has-result="hasResult"
        @start="start"
      />

      <QuestionView
        v-else-if="view === 'question' && currentQuestion"
        :question="currentQuestion"
        :index="index"
        :total="total"
        :dimensions="dimensions"
        :totals="totals"
        @choose="choose"
        @quit="goHome"
      />

      <ResultView
        v-else-if="view === 'result' && primaryMatch"
        :primary="primaryMatch"
        :secondary="secondaryMatch"
        :dimensions="dimensions"
        :totals="totals"
        :disclaimer="data?.project.disclaimer ?? ''"
        :secondary-label="data?.result_logic?.secondary_type_label ?? '你也有一点像'"
        @restart="start"
        @home="goHome"
      />
    </main>
  </div>
</template>
