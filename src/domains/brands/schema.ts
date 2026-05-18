import { z } from "@/lib/zod";

export const brandInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "브랜드명을 입력해주세요.")
    .max(100, "브랜드명은 100자 이내로 입력해주세요."),
  slug: z
    .string()
    .trim()
    .min(1, "슬러그를 입력해주세요.")
    .max(100, "슬러그는 100자 이내로 입력해주세요.")
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "영소문자/숫자/하이픈만 사용해주세요.",
    ),
  logoUrl: z.union([z.url("올바른 URL이 아닙니다."), z.literal("")]),
  description: z.string().max(500, "설명은 500자 이내로 입력해주세요."),
  isActive: z.boolean(),
  sortOrder: z.number().int("정수만 입력 가능합니다.").min(0).max(99999),
});

export type BrandInput = z.infer<typeof brandInputSchema>;

export const brandSchema = z.object({
  id: z.string(),
  name: z.string(),
  slug: z.string(),
  logoUrl: z.string().nullable(),
  description: z.string().nullable(),
  isActive: z.boolean(),
  sortOrder: z.number(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type Brand = z.infer<typeof brandSchema>;

export function toBrandPersistence(input: BrandInput) {
  return {
    name: input.name,
    slug: input.slug,
    logoUrl: input.logoUrl ? input.logoUrl : null,
    description: input.description ? input.description : null,
    isActive: input.isActive,
    sortOrder: input.sortOrder,
  };
}
