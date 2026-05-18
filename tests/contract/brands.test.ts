import { NextRequest } from "next/server";

import { describe, expect, it } from "vitest";

import { DELETE, GET as detailGET, PATCH } from "@/app/api/brands/[id]/route";
import { GET as listGET, POST } from "@/app/api/brands/route";
import { brandSchema } from "@/domains/brands/schema";
import { z } from "@/lib/zod";

const successOf = <T extends z.ZodTypeAny>(schema: T) =>
  z.object({ data: schema });
const errorBody = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    fieldErrors: z.record(z.string(), z.array(z.string())).optional(),
  }),
});

const listResponse = successOf(z.array(brandSchema));
const detailResponse = successOf(brandSchema);

function makeInput() {
  return {
    name: "테스트 브랜드",
    slug: "test-brand",
    logoUrl: "",
    description: "",
    isActive: true,
    sortOrder: 0,
  };
}

function jsonReq(url: string, method: string, body?: unknown) {
  return new NextRequest(url, {
    method,
    body: body !== undefined ? JSON.stringify(body) : undefined,
    headers:
      body !== undefined ? { "Content-Type": "application/json" } : undefined,
  });
}

describe("brands API contract", () => {
  it("CRUD 흐름 응답이 스키마와 일치 (list → create → detail → update → delete)", async () => {
    // 1. list (empty)
    let res: Response = await listGET();
    expect(res.status).toBe(200);
    expect(listResponse.parse(await res.json()).data).toHaveLength(0);

    // 2. create
    res = await POST(
      jsonReq("http://localhost/api/brands", "POST", makeInput()),
    );
    expect(res.status).toBe(201);
    const created = detailResponse.parse(await res.json()).data;

    // 3. detail
    res = await detailGET(
      jsonReq(`http://localhost/api/brands/${created.id}`, "GET"),
      { params: Promise.resolve({ id: created.id }) },
    );
    expect(res.status).toBe(200);
    detailResponse.parse(await res.json());

    // 4. update
    res = await PATCH(
      jsonReq(`http://localhost/api/brands/${created.id}`, "PATCH", {
        ...makeInput(),
        name: "수정됨",
      }),
      { params: Promise.resolve({ id: created.id }) },
    );
    expect(res.status).toBe(200);
    expect(detailResponse.parse(await res.json()).data.name).toBe("수정됨");

    // 5. delete (204 no body)
    res = await DELETE(
      jsonReq(`http://localhost/api/brands/${created.id}`, "DELETE"),
      { params: Promise.resolve({ id: created.id }) },
    );
    expect(res.status).toBe(204);

    // 6. list again (empty)
    res = await listGET();
    expect(res.status).toBe(200);
    expect(listResponse.parse(await res.json()).data).toHaveLength(0);
  });

  it("409 응답: 슬러그 중복 시 { error: { code: duplicate_slug } }", async () => {
    await POST(jsonReq("http://localhost/api/brands", "POST", makeInput()));
    const res = await POST(
      jsonReq("http://localhost/api/brands", "POST", makeInput()),
    );
    expect(res.status).toBe(409);
    const body = errorBody.parse(await res.json());
    expect(body.error.code).toBe("duplicate_slug");
  });

  it("400 응답: zod 검증 실패 시 { error: { code: validation_error, fieldErrors } }", async () => {
    const res = await POST(
      jsonReq("http://localhost/api/brands", "POST", { name: "" }),
    );
    expect(res.status).toBe(400);
    const body = errorBody.parse(await res.json());
    expect(body.error.code).toBe("validation_error");
    expect(body.error.fieldErrors).toBeDefined();
  });

  it("404 응답: 없는 id detail 조회 시 { error: { code: not_found } }", async () => {
    const res = await detailGET(
      jsonReq("http://localhost/api/brands/nonexistent", "GET"),
      { params: Promise.resolve({ id: "nonexistent" }) },
    );
    expect(res.status).toBe(404);
    const body = errorBody.parse(await res.json());
    expect(body.error.code).toBe("not_found");
  });
});
