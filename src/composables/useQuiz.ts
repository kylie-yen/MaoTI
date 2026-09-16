import { computed, ref, shallowRef } from "vue";
import { parseQuizData, type Option, type QuizData, type Totals } from "@/lib/schema";
import { applyOption, computeMatches, createTotals } from "@/lib/scoring";

export type ViewName = "home" | "question" | "result";

const DATA_URL = "./data.json";

/**
 * 测试流程的全部状态：加载题库 -> 顺序答题 -> 距离匹配 -> 展示结果。
 * 题目和原型都来自运行时 fetch 的 data.json，换题库不需要重新构建前端。
 */
export function useQuiz() {
  const data = shallowRef<QuizData | null>(null);
  const view = ref<ViewName>("home");
  const index = ref(0);
  const totals = ref<Totals>({});
  const loading = ref(true);
  const loadError = ref("");
  /** 是否已经出过一次结果，用于首页显示「再测一次」。 */
  const hasResult = ref(false);

  const dimensions = computed(() => data.value?.dimensions ?? []);
  const questions = computed(() => data.value?.questions ?? []);
  const archetypes = computed(() => data.value?.archetypes ?? []);
  const currentQuestion = computed(() => questions.value[index.value] ?? null);
  const total = computed(() => questions.value.length);
  const isLastQuestion = computed(() => index.value >= total.value - 1);

  const statusText = computed(() => {
    if (loading.value) {
      return "正在读取题库 data.json";
    }
    if (loadError.value) {
      return "题库加载失败";
    }
    return `题库已就位：${total.value} 题，${archetypes.value.length} 个猫格原型`;
  });

  const matches = computed(() => {
    if (!data.value) {
      return [];
    }
    return computeMatches(totals.value, dimensions.value, archetypes.value);
  });

  const primaryMatch = computed(() => matches.value[0] ?? null);
  const secondaryMatch = computed(() => matches.value[1] ?? null);

  async function load() {
    loading.value = true;
    loadError.value = "";

    try {
      const response = await fetch(DATA_URL, { cache: "no-store" });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const parsed = parseQuizData(await response.json());
      data.value = parsed;
      totals.value = createTotals(parsed.dimensions);
    } catch (error) {
      data.value = null;
      loadError.value = [
        `没能读取 ${DATA_URL}。`,
        "如果是直接双击打开本地文件，浏览器会拦住 fetch，请用 npm run dev 或部署后的地址访问。",
        `错误信息：${error instanceof Error ? error.message : String(error)}`,
      ].join("\n");
    } finally {
      loading.value = false;
    }
  }

  function start() {
    if (!data.value) {
      return;
    }
    index.value = 0;
    totals.value = createTotals(data.value.dimensions);
    view.value = "question";
    scrollToTop();
  }

  function choose(option: Option) {
    if (!data.value || !currentQuestion.value) {
      return;
    }

    totals.value = applyOption(totals.value, option, data.value.dimensions);

    if (isLastQuestion.value) {
      hasResult.value = true;
      view.value = "result";
    } else {
      index.value += 1;
    }
    scrollToTop();
  }

  function goHome() {
    view.value = "home";
    scrollToTop();
  }

  return {
    // 状态
    data,
    view,
    index,
    totals,
    loading,
    loadError,
    hasResult,
    // 派生
    dimensions,
    questions,
    archetypes,
    currentQuestion,
    total,
    statusText,
    matches,
    primaryMatch,
    secondaryMatch,
    // 操作
    load,
    start,
    choose,
    goHome,
  };
}

function scrollToTop() {
  window.scrollTo({ top: 0, behavior: "smooth" });
}
