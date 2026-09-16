<script setup lang="ts">
import { computed } from "vue";
import type { Dimension, Totals } from "@/lib/schema";
import type { Match } from "@/lib/scoring";
import ScoreList from "./ScoreList.vue";

const resultImages = import.meta.glob("../../design/*.png", {
  eager: true,
  import: "default",
  query: "?url",
}) as Record<string, string>;

const props = defineProps<{
  primary: Match;
  secondary: Match | null;
  dimensions: Dimension[];
  totals: Totals;
  disclaimer: string;
  secondaryLabel: string;
}>();

const emit = defineEmits<{
  restart: [];
  home: [];
}>();

const main = computed(() => props.primary.archetype);

const shortText = computed(
  () => main.value.short_description || `${main.value.cat_type ?? "这只猫"}大概已经把你看透了。`,
);

const tags = computed(() => (main.value.tags ?? []).slice(0, 3));

const resultImage = computed(() => {
  const id = main.value.id;
  const key = Object.keys(resultImages).find((path) => path.includes(`/${id}_`));
  return key ? resultImages[key] : "";
});

const secondaryText = computed(
  () =>
    props.secondary?.archetype.short_description
    || props.secondary?.archetype.full_description
    || "",
);
</script>

<template>
  <section class="result-view view active" aria-labelledby="result-heading">
    <article class="result-feature">
      <div v-if="resultImage" class="result-artwork">
        <img :src="resultImage" :alt="`${main.cat_type ?? '猫'}原型插画：${main.name}`" />
      </div>

      <div class="result-intro">
        <div class="result-topline">
          <p class="result-kicker">本次测试结果</p>
          <p class="result-distance">匹配距离 {{ primary.distance }}</p>
        </div>

        <h1 id="result-heading" class="result-title">你是 {{ main.name }}</h1>
        <p class="result-short">{{ shortText }}</p>

        <div class="tag-list">
          <span v-for="tag in tags" :key="tag" class="tag">{{ tag }}</span>
        </div>

        <p class="result-text">{{ main.full_description ?? "" }}</p>

        <div v-if="main.share_text" class="quote">“{{ main.share_text }}”</div>
      </div>
    </article>

    <div class="result-details">
      <section class="result-panel result-score-panel" aria-labelledby="scores-heading">
        <div class="panel-heading">
          <div>
            <p class="result-kicker">你的回答画像</p>
            <h2 id="scores-heading">六维落点</h2>
          </div>
          <p class="panel-note">数值显示你在每个维度的倾向。</p>
        </div>
        <ScoreList :dimensions="dimensions" :totals="totals" />
      </section>

      <section class="result-panel result-secondary-panel" aria-labelledby="secondary-heading">
        <p id="secondary-heading" class="secondary-title">{{ secondaryLabel }}</p>
        <div class="secondary-content">
          <template v-if="secondary">
            <p class="secondary-name">{{ secondary.archetype.name }}</p>
            <p class="secondary-text">{{ secondaryText }}</p>
          </template>
          <template v-else>
            <p class="secondary-name">这次只有你最像你自己</p>
            <p class="secondary-text">次类型暂时没有足够接近的匹配。</p>
          </template>
        </div>
        <p class="match-method">以六个维度的总分与原型画像比较，距离越小，匹配越接近。</p>
      </section>
    </div>

    <div class="result-footer">
      <div class="result-actions">
        <button class="button" type="button" @click="emit('restart')">再测一次</button>
        <button class="ghost-button" type="button" @click="emit('home')">回到首页</button>
      </div>

      <p class="footer-note">{{ disclaimer }}</p>
    </div>
  </section>
</template>
