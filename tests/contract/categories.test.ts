import { NextRequest } from "next/server";

import { describe, expect, it } from "vitest";

import {
  DELETE,
  GET as detailGET,
  PATCH,
} from "@/app/api/categories/[id]/route";
import { GET as listGET, POST } from "@/app/api/categories/route";
import { categorySchema } from "@/domains/categories/schema";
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

const listResponse = successOf(z.array(categorySchema));
const detailResponse = successOf(categorySchema);

function makeInput(overrides: Record<string, unknown> = {}) {
  return {
    parentId: "",
    name: "테스트 카테고리",
    slug: "test-cat",
    isActive: true,
    sortOrder: 0,
    ...overrides,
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

describe("categories API contract", () => {
  it("CRUD 흐름 응답이 스키마와 일치", async () => {
    let res: Response = await listGET();
    expect(res.status).toBe(200);
    expect(listResponse.parse(await res.json()).data).toHaveLength(0);

    res = await POST(
      jsonReq("http://localhost/api/categories", "POST", makeInput()),
    );
    expect(res.status).toBe(201);
    const created = detailResponse.parse(await res.json()).data;
    expect(created.depth).toBe(0);
    expect(created.path).toBe("/test-cat");

    res = await detailGET(
      jsonReq(`http://localhost/api/categories/${created.id}`, "GET"),
      { params: Promise.resolve({ id: created.id }) },
    );
    expect(res.status).toBe(200);
    detailResponse.parse(await res.json());

    res = await PATCH(
      jsonReq(`http://localhost/api/categories/${created.id}`, "PATCH", {
        ...makeInput(),
        name: "수정됨",
      }),
      { params: Promise.resolve({ id: created.id }) },
    );
    expect(res.status).toBe(200);
    expect(detailResponse.parse(await res.json()).data.name).toBe("수정됨");

    res = await DELETE(
      jsonReq(`http://localhost/api/categories/${created.id}`, "DELETE"),
      { params: Promise.resolve({ id: created.id }) },
    );
    expect(res.status).toBe(204);
  });

  it("400 응답: 존재하지 않는 부모 → invalid_parent", async () => {
    const res = await POST(
      jsonReq(
        "http://localhost/api/categories",
        "POST",
        makeInput({ parentId: "nonexistent" }),
      ),
    );
    expect(res.status).toBe(400);
    const body = errorBody.parse(await res.json());
    expect(body.error.code).toBe("invalid_parent");
  });

  it("400 응답: 자식 있는 카테고리 삭제 → has_children", async () => {
    const parent = detailResponse.parse(
      await (
        await POST(
          jsonReq(
            "http://localhost/api/categories",
            "POST",
            makeInput({ slug: "p" }),
          ),
        )
      ).json(),
    ).data;
    await POST(
      jsonReq(
        "http://localhost/api/categories",
        "POST",
        makeInput({ parentId: parent.id, slug: "c" }),
      ),
    );

    const res = await DELETE(
      jsonReq(`http://localhost/api/categories/${parent.id}`, "DELETE"),
      { params: Promise.resolve({ id: parent.id }) },
    );
    expect(res.status).toBe(400);
    const body = errorBody.parse(await res.json());
    expect(body.error.code).toBe("has_children");
  });
});
