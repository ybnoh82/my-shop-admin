import { registry, z } from "@/lib/openapi/registry";

import { categoryInputSchema, categorySchema } from "./schema";

const CategorySchema = registry.register("Category", categorySchema);
const CategoryInputSchema = registry.register(
  "CategoryInput",
  categoryInputSchema,
);

// Error 스키마는 brands에서 이미 등록됨 — 재사용
const errorRef = { $ref: "#/components/schemas/Error" } as const;
const jsonOk = <T extends z.ZodTypeAny>(schema: T) => ({
  "application/json": { schema: z.object({ data: schema }) },
});
const jsonErr = { "application/json": { schema: errorRef } };

registry.registerPath({
  method: "get",
  path: "/api/categories",
  tags: ["Category"],
  summary: "카테고리 목록 조회 (트리 평면)",
  responses: {
    200: { description: "OK", content: jsonOk(z.array(CategorySchema)) },
  },
});

registry.registerPath({
  method: "post",
  path: "/api/categories",
  tags: ["Category"],
  summary: "카테고리 등록",
  request: {
    body: { content: { "application/json": { schema: CategoryInputSchema } } },
  },
  responses: {
    201: { description: "Created", content: jsonOk(CategorySchema) },
    400: { description: "Validation/Invalid Parent", content: jsonErr },
    409: { description: "Conflict (duplicate slug)", content: jsonErr },
  },
});

registry.registerPath({
  method: "get",
  path: "/api/categories/{id}",
  tags: ["Category"],
  summary: "카테고리 단건 조회",
  request: { params: z.object({ id: z.string() }) },
  responses: {
    200: { description: "OK", content: jsonOk(CategorySchema) },
    404: { description: "Not Found", content: jsonErr },
  },
});

registry.registerPath({
  method: "patch",
  path: "/api/categories/{id}",
  tags: ["Category"],
  summary: "카테고리 수정 (자손 path 일괄 갱신)",
  request: {
    params: z.object({ id: z.string() }),
    body: { content: { "application/json": { schema: CategoryInputSchema } } },
  },
  responses: {
    200: { description: "OK", content: jsonOk(CategorySchema) },
    400: { description: "Validation/Invalid Parent", content: jsonErr },
    404: { description: "Not Found", content: jsonErr },
    409: { description: "Conflict", content: jsonErr },
  },
});

registry.registerPath({
  method: "delete",
  path: "/api/categories/{id}",
  tags: ["Category"],
  summary: "카테고리 삭제 (소프트, 자식 있으면 거부)",
  request: { params: z.object({ id: z.string() }) },
  responses: {
    204: { description: "No Content" },
    400: { description: "Has Children", content: jsonErr },
    404: { description: "Not Found", content: jsonErr },
  },
});
