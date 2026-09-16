import type { Archetype, Dimension, Option, Totals } from "./schema";

/** 按维度 id 建一张零分表。 */
export function createTotals(dimensions: Dimension[]): Totals {
  return Object.fromEntries(dimensions.map((dimension) => [dimension.id, 0]));
}

/** 把单个选项的加减分累加进总分表，返回新对象（不改原表）。 */
export function applyOption(totals: Totals, option: Option, dimensions: Dimension[]): Totals {
  const next: Totals = { ...totals };

  for (const dimension of dimensions) {
    const delta = option.scores[dimension.id];
    next[dimension.id] += Number.isFinite(delta) ? delta : 0;
  }

  return next;
}

export interface Match {
  archetype: Archetype;
  distance: number;
}

/**
 * 与每个猫格原型做曼哈顿距离比较，距离越小越像。
 * 距离相同时按 data.json 中的顺序稳定排序。
 */
export function computeMatches(
  totals: Totals,
  dimensions: Dimension[],
  archetypes: Archetype[],
): Match[] {
  return archetypes
    .map((archetype, index) => {
      const distance = dimensions.reduce((sum, dimension) => {
        const userValue = totals[dimension.id] ?? 0;
        const targetValue = archetype.scores[dimension.id] ?? 0;
        return sum + Math.abs(userValue - targetValue);
      }, 0);

      return { archetype, distance, index };
    })
    .sort((left, right) => left.distance - right.distance || left.index - right.index)
    .map(({ archetype, distance }) => ({ archetype, distance }));
}
