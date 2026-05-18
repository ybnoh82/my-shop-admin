import { z } from "@/lib/zod";

export const categoryInputSchema = z.object({
  parentId: z.string(), // "" = 루트
  name: z
    .string()
    .trim()
    .min(1, "이름을 입력해주세요.")
    .max(100, "이름은 100자 이내로 입력해주세요."),
  slug: z
    .string()
    .trim()
    .min(1, "슬러그를 입력해주세요.")
    .max(100, "슬러그는 100자 이내로 입력해주세요.")
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "영소문자/숫자/하이픈만 사용해주세요.",
    ),
  isActive: z.boolean(),
  sortOrder: z.number().int("정수만 입력 가능합니다.").min(0).max(99999),
});

export type CategoryInput = z.infer<typeof categoryInputSchema>;

export const categorySchema = z.object({
  id: z.string(),
  parentId: z.string().nullable(),
  name: z.string(),
  slug: z.string(),
  depth: z.number(),
  path: z.string(),
  isActive: z.boolean(),
  sortOrder: z.number(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type Category = z.infer<typeof categorySchema>;

export function normalizeParentId(input: CategoryInput): string | null {
  return input.parentId ? input.parentId : null;
}
