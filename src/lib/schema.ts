import { z } from "zod";

/**
 * data.json 的运行时 schema。
 * 题库是手改 JSON 维护的，这里做一次校验，避免字段写错导致页面白屏。
 */

export const dimensionSchema = z.object({
  id: z.string(),
  name: z.string(),
});

export const optionSchema = z.object({
  id: z.string(),
  text: z.string(),
  scores: z.record(z.string(), z.number()),
});

export const questionSchema = z.object({
  id: z.string(),
  text: z.string(),
  dimension_primary: z.string(),
  dimension_secondary: z.string(),
  options: z.array(optionSchema).min(2),
});

export const archetypeSchema = z.object({
  id: z.string(),
  name: z.string(),
  cat_type: z.string().optional(),
  tags: z.array(z.string()).default([]),
  share_text: z.string().optional(),
  short_description: z.string().optional(),
  full_description: z.string().optional(),
  scores: z.record(z.string(), z.number()),
});

export const projectSchema = z.object({
  name: z.string(),
  version: z.string().optional(),
  language: z.string().optional(),
  description: z.string().optional(),
  disclaimer: z.string().optional(),
});

export const resultLogicSchema = z.object({
  method: z.string().optional(),
  description: z.string().optional(),
  show_secondary_type: z.boolean().default(true),
  secondary_type_label: z.string().default("你也有一点像"),
});

export const quizDataSchema = z.object({
  project: projectSchema,
  dimensions: z.array(dimensionSchema).min(1),
  archetypes: z.array(archetypeSchema).min(1),
  questions: z.array(questionSchema).min(1),
  result_logic: resultLogicSchema.optional(),
});

export type Dimension = z.infer<typeof dimensionSchema>;
export type Option = z.infer<typeof optionSchema>;
export type Question = z.infer<typeof questionSchema>;
export type Archetype = z.infer<typeof archetypeSchema>;
export type Project = z.infer<typeof projectSchema>;
export type ResultLogic = z.infer<typeof resultLogicSchema>;
export type QuizData = z.infer<typeof quizDataSchema>;

/** 六维得分表：dimension id -> 分数 */
export type Totals = Record<string, number>;

/**
 * 校验并解析题库。失败时抛出带路径的可读错误，方便直接定位到 data.json 的具体字段。
 */
export function parseQuizData(raw: unknown): QuizData {
  const result = quizDataSchema.safeParse(raw);

  if (!result.success) {
    const detail = result.error.issues
      .slice(0, 5)
      .map((issue) => `${issue.path.join(".") || "<root>"}: ${issue.message}`)
      .join("\n");
    throw new Error(`data.json 格式校验失败：\n${detail}`);
  }

  return result.data;
}
