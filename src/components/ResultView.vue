<script setup lang="ts">
import { computed } from "vue";
import type { Dimension, Totals } from "@/lib/schema";
import type { Match } from "@/lib/scoring";
import ScoreList from "./ScoreList.vue";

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

const secondaryText = computed(
  () =>
    props.secondary?.archetype.short_description
    || props.secondary?.archetype.full_description
    || "",
);
</script>

<template>
  <section class="result-view view active" aria-labelledby="result-heading">
    <div class="result-layout">
      <article class="card result-card">
        <div class="result-topline">
          <span class="result-kicker">匹配结果</span>
          <span class="result-distance">与猫格原型的距离值：{{ primary.distance }}</span>
        </div>

        <h1 id="result-heading" class="result-title">你是 {{ main.name }}</h1>
        <p class="result-short">{{ shortText }}</p>

        <div class="tag-list">
          <span v-for="tag in tags" :key="tag" class="tag">{{ tag }}</span>
        </div>

        <p class="result-text">{{ main.full_description ?? "" }}</p>

        <div v-if="main.share_text" class="quote">“{{ main.share_text }}”</div>

        <div class="secondary-card">
          <p class="secondary-title">{{ secondaryLabel }}</p>
          <template v-if="secondary">
            <p class="secondary-name">{{ secondary.archetype.name }}</p>
            <p class="secondary-text">{{ secondaryText }}</p>
          </template>
          <template v-else>
            <p class="secondary-name">这次只有你最像你自己</p>
            <p class="secondary-text">次类型暂时没有足够接近的匹配。</p>
          </template>
        </div>

        <div class="result-actions">
          <button class="button" type="button" @click="emit('restart')">再测一次</button>
          <button class="ghost-button" type="button" @click="emit('home')">回到首页</button>
        </div>

        <p class="footer-note">{{ disclaimer }}</p>
      </article>

      <aside class="result-aside" aria-label="六维结果说明">
        <div class="result-side-card">
          <h3 class="side-title">你的六维落点</h3>
          <ScoreList :dimensions="dimensions" :totals="totals" />
        </div>
        <div class="result-side-card">
          <h3 class="side-title">匹配说明</h3>
          <p class="side-copy">
            这一版按六个维度的总分与猫格原型画像做距离比较，差值越小，说明你越像那只猫。
          </p>
        </div>
      </aside>
    </div>
  </section>
</template>
