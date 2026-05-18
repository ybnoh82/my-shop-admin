import { z } from "@/lib/zod";

const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const productStatusSchema = z.enum(["draft", "active", "inactive"]);
export type ProductStatus = z.infer<typeof productStatusSchema>;

const optionValueInputSchema = z.object({
  /** 클라이언트가 부여한 임시 키 (RHF id 또는 uuid). variants가 이 키로 옵션값을 참조 */
  key: z.string().min(1),
  value: z
    .string()
    .trim()
    .min(1, "옵션값을 입력해주세요.")
    .max(100, "옵션값은 100자 이내로 입력해주세요."),
  sortOrder: z.number().int().min(0).max(99999),
});

const optionGroupInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "옵션 그룹명을 입력해주세요.")
    .max(100, "옵션 그룹명은 100자 이내로 입력해주세요."),
  sortOrder: z.number().int().min(0).max(99999),
  values: z
    .array(optionValueInputSchema)
    .min(1, "옵션값을 1개 이상 추가해주세요."),
});

const variantInputSchema = z.object({
  /** optionGroups의 순서대로, 각 그룹에서 선택된 optionValue.key */
  optionValueKeys: z.array(z.string().min(1)),
  sku: z
    .string()
    .trim()
    .min(1, "SKU를 입력해주세요.")
    .max(100, "SKU는 100자 이내로 입력해주세요."),
  price: z.number().min(0, "가격은 0 이상이어야 합니다."),
  stock: z.number().int().min(0, "재고는 0 이상이어야 합니다."),
  isActive: z.boolean(),
});

const imageInputSchema = z.object({
  url: z.url("올바른 URL이 아닙니다."),
  alt: z.string().max(200, "ALT는 200자 이내로 입력해주세요."),
  sortOrder: z.number().int().min(0).max(99999),
  isThumbnail: z.boolean(),
});

export const productInputSchema = z
  .object({
    brandId: z.string(), // "" = null
    name: z
      .string()
      .trim()
      .min(1, "상품명을 입력해주세요.")
      .max(200, "상품명은 200자 이내로 입력해주세요."),
    slug: z
      .string()
      .trim()
      .min(1, "슬러그를 입력해주세요.")
      .max(200, "슬러그는 200자 이내로 입력해주세요.")
      .regex(slugRegex, "영소문자/숫자/하이픈만 사용해주세요."),
    description: z.string().max(5000, "설명은 5000자 이내로 입력해주세요."),
    status: productStatusSchema,
    basePrice: z.number().min(0, "가격은 0 이상이어야 합니다."),
    stock: z.number().int().min(0, "재고는 0 이상이어야 합니다."),
    isFeatured: z.boolean(),
    categoryIds: z.array(z.string()),
    images: z.array(imageInputSchema),
    optionGroups: z.array(optionGroupInputSchema),
    variants: z.array(variantInputSchema),
  })
  .superRefine((data, ctx) => {
    // 썸네일은 최대 1개
    const thumbnails = data.images.filter((i) => i.isThumbnail).length;
    if (thumbnails > 1) {
      ctx.addIssue({
        code: "custom",
        path: ["images"],
        message: "썸네일은 1개만 지정할 수 있습니다.",
      });
    }

    // variants 검증: optionGroups가 있을 때만
    if (data.optionGroups.length > 0) {
      const validKeysPerGroup = data.optionGroups.map(
        (g) => new Set(g.values.map((v) => v.key)),
      );

      const seenCombos = new Set<string>();
      for (let i = 0; i < data.variants.length; i++) {
        const v = data.variants[i];
        if (v.optionValueKeys.length !== data.optionGroups.length) {
          ctx.addIssue({
            code: "custom",
            path: ["variants", i, "optionValueKeys"],
            message: "옵션 그룹 개수와 옵션값 개수가 일치하지 않습니다.",
          });
          continue;
        }
        for (let g = 0; g < v.optionValueKeys.length; g++) {
          if (!validKeysPerGroup[g].has(v.optionValueKeys[g])) {
            ctx.addIssue({
              code: "custom",
              path: ["variants", i, "optionValueKeys", g],
              message: "유효하지 않은 옵션값입니다.",
            });
          }
        }
        const combo = v.optionValueKeys.join("|");
        if (seenCombos.has(combo)) {
          ctx.addIssue({
            code: "custom",
            path: ["variants", i, "optionValueKeys"],
            message: "동일한 옵션 조합이 중복되었습니다.",
          });
        }
        seenCombos.add(combo);
      }

      // SKU 중복
      const skus = new Set<string>();
      for (let i = 0; i < data.variants.length; i++) {
        const sku = data.variants[i].sku;
        if (skus.has(sku)) {
          ctx.addIssue({
            code: "custom",
            path: ["variants", i, "sku"],
            message: "동일한 SKU가 중복되었습니다.",
          });
        }
        skus.add(sku);
      }
    } else if (data.variants.length > 0) {
      ctx.addIssue({
        code: "custom",
        path: ["variants"],
        message: "옵션 그룹이 없는 상품은 variants를 가질 수 없습니다.",
      });
    }
  });

export type ProductInput = z.infer<typeof productInputSchema>;

// Output (응답) 스키마
export const productListItemSchema = z.object({
  id: z.string(),
  brandId: z.string().nullable(),
  brandName: z.string().nullable(),
  name: z.string(),
  slug: z.string(),
  status: productStatusSchema,
  basePrice: z.number(),
  stock: z.number(),
  isFeatured: z.boolean(),
  thumbnailUrl: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type ProductListItem = z.infer<typeof productListItemSchema>;

export const productListResponseSchema = z.object({
  items: z.array(productListItemSchema),
  total: z.number(),
  page: z.number(),
  pageSize: z.number(),
});
export type ProductListResponse = z.infer<typeof productListResponseSchema>;

export const productDetailSchema = z.object({
  id: z.string(),
  brandId: z.string().nullable(),
  name: z.string(),
  slug: z.string(),
  description: z.string(),
  status: productStatusSchema,
  basePrice: z.number(),
  stock: z.number(),
  isFeatured: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
  categoryIds: z.array(z.string()),
  images: z.array(
    z.object({
      id: z.string(),
      url: z.string(),
      alt: z.string().nullable(),
      sortOrder: z.number(),
      isThumbnail: z.boolean(),
    }),
  ),
  optionGroups: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      sortOrder: z.number(),
      values: z.array(
        z.object({
          id: z.string(),
          value: z.string(),
          sortOrder: z.number(),
        }),
      ),
    }),
  ),
  variants: z.array(
    z.object({
      id: z.string(),
      sku: z.string(),
      price: z.number(),
      stock: z.number(),
      isActive: z.boolean(),
      /** optionGroups의 순서대로 매칭되는 optionValue.id 배열 */
      optionValueIds: z.array(z.string()),
    }),
  ),
});
export type ProductDetail = z.infer<typeof productDetailSchema>;

export const productListQuerySchema = z.object({
  q: z.string().optional(),
  status: productStatusSchema.optional(),
  brandId: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});
export type ProductListQuery = z.infer<typeof productListQuerySchema>;
