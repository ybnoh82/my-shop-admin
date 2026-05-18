import { registry, z } from "@/lib/openapi/registry";

import {
  productDetailSchema,
  productInputSchema,
  productListResponseSchema,
} from "./schema";

const ProductDetailSchema = registry.register(
  "ProductDetail",
  productDetailSchema,
);
const ProductInputSchema = registry.register(
  "ProductInput",
  productInputSchema,
);
const ProductListResponseSchema = registry.register(
  "ProductListResponse",
  productListResponseSchema,
);

const errorRef = { $ref: "#/components/schemas/Error" } as const;
const jsonOk = <T extends z.ZodTypeAny>(schema: T) => ({
  "application/json": { schema: z.object({ data: schema }) },
});
const jsonErr = { "application/json": { schema: errorRef } };

registry.registerPath({
  method: "get",
  path: "/api/products",
  tags: ["Product"],
  summary: "상품 목록 조회 (필터/페이지네이션)",
  request: {
    query: z.object({
      q: z.string().optional(),
      status: z.enum(["draft", "active", "inactive"]).optional(),
      brandId: z.string().optional(),
      page: z.coerce.number().int().min(1).optional(),
      pageSize: z.coerce.number().int().min(1).max(100).optional(),
    }),
  },
  responses: {
    200: { description: "OK", content: jsonOk(ProductListResponseSchema) },
  },
});

registry.registerPath({
  method: "post",
  path: "/api/products",
  tags: ["Product"],
  summary: "상품 등록",
  request: {
    body: { content: { "application/json": { schema: ProductInputSchema } } },
  },
  responses: {
    201: {
      description: "Created",
      content: jsonOk(z.object({ id: z.string() })),
    },
    400: { description: "Validation Error", content: jsonErr },
    409: { description: "Conflict (duplicate slug)", content: jsonErr },
  },
});

registry.registerPath({
  method: "get",
  path: "/api/products/{id}",
  tags: ["Product"],
  summary: "상품 단건 조회 (자식 포함)",
  request: { params: z.object({ id: z.string() }) },
  responses: {
    200: { description: "OK", content: jsonOk(ProductDetailSchema) },
    404: { description: "Not Found", content: jsonErr },
  },
});

registry.registerPath({
  method: "patch",
  path: "/api/products/{id}",
  tags: ["Product"],
  summary: "상품 수정 (자식 컬렉션 통째 교체)",
  request: {
    params: z.object({ id: z.string() }),
    body: { content: { "application/json": { schema: ProductInputSchema } } },
  },
  responses: {
    200: {
      description: "OK",
      content: jsonOk(z.object({ id: z.string() })),
    },
    400: { description: "Validation Error", content: jsonErr },
    404: { description: "Not Found", content: jsonErr },
    409: { description: "Conflict", content: jsonErr },
  },
});

registry.registerPath({
  method: "delete",
  path: "/api/products/{id}",
  tags: ["Product"],
  summary: "상품 삭제 (소프트)",
  request: { params: z.object({ id: z.string() }) },
  responses: {
    204: { description: "No Content" },
    404: { description: "Not Found", content: jsonErr },
  },
});
