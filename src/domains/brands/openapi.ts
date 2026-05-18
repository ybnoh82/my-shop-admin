import { registry, z } from "@/lib/openapi/registry";

import { brandInputSchema, brandSchema } from "./schema";

const BrandSchema = registry.register("Brand", brandSchema);
const BrandInputSchema = registry.register("BrandInput", brandInputSchema);
const ErrorSchema = registry.register(
  "Error",
  z.object({
    error: z.object({
      code: z.string(),
      message: z.string(),
      fieldErrors: z.record(z.string(), z.array(z.string())).optional(),
    }),
  }),
);

const jsonOk = <T extends z.ZodTypeAny>(schema: T) => ({
  "application/json": { schema: z.object({ data: schema }) },
});
const jsonErr = { "application/json": { schema: ErrorSchema } };

registry.registerPath({
  method: "get",
  path: "/api/brands",
  tags: ["Brand"],
  summary: "브랜드 목록 조회",
  responses: {
    200: { description: "OK", content: jsonOk(z.array(BrandSchema)) },
  },
});

registry.registerPath({
  method: "post",
  path: "/api/brands",
  tags: ["Brand"],
  summary: "브랜드 등록",
  request: {
    body: { content: { "application/json": { schema: BrandInputSchema } } },
  },
  responses: {
    201: { description: "Created", content: jsonOk(BrandSchema) },
    400: { description: "Validation Error", content: jsonErr },
    409: { description: "Conflict (duplicate slug)", content: jsonErr },
  },
});

registry.registerPath({
  method: "get",
  path: "/api/brands/{id}",
  tags: ["Brand"],
  summary: "브랜드 단건 조회",
  request: { params: z.object({ id: z.string() }) },
  responses: {
    200: { description: "OK", content: jsonOk(BrandSchema) },
    404: { description: "Not Found", content: jsonErr },
  },
});

registry.registerPath({
  method: "patch",
  path: "/api/brands/{id}",
  tags: ["Brand"],
  summary: "브랜드 수정",
  request: {
    params: z.object({ id: z.string() }),
    body: { content: { "application/json": { schema: BrandInputSchema } } },
  },
  responses: {
    200: { description: "OK", content: jsonOk(BrandSchema) },
    400: { description: "Validation Error", content: jsonErr },
    404: { description: "Not Found", content: jsonErr },
    409: { description: "Conflict", content: jsonErr },
  },
});

registry.registerPath({
  method: "delete",
  path: "/api/brands/{id}",
  tags: ["Brand"],
  summary: "브랜드 삭제 (소프트)",
  request: { params: z.object({ id: z.string() }) },
  responses: {
    204: { description: "No Content" },
    404: { description: "Not Found", content: jsonErr },
  },
});
