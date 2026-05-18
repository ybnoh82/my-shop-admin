import { NextRequest } from "next/server";

import { describe, expect, it } from "vitest";

import { DELETE, GET as detailGET, PATCH } from "@/app/api/products/[id]/route";
import { GET as listGET, POST } from "@/app/api/products/route";
import { createBrand } from "@/domains/brands/mutations";
import {
  productDetailSchema,
  productListResponseSchema,
} from "@/domains/products/schema";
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

const listResponse = successOf(productListResponseSchema);
const detailResponse = successOf(productDetailSchema);
const createResponse = successOf(z.object({ id: z.string() }));

function makeInput(overrides: Record<string, unknown> = {}) {
  return {
    brandId: "",
    name: "테스트 상품",
    slug: "test-product",
    description: "",
    status: "draft" as const,
    basePrice: 10000,
    stock: 0,
    isFeatured: false,
    categoryIds: [],
    images: [],
    optionGroups: [],
    variants: [],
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

describe("products API contract", () => {
  it("CRUD 흐름 응답이 스키마와 일치 (list → create → detail → update → delete)", async () => {
    // list (empty, paginated)
    let res: Response = await listGET(
      new NextRequest("http://localhost/api/products"),
    );
    expect(res.status).toBe(200);
    const empty = listResponse.parse(await res.json()).data;
    expect(empty.items).toHaveLength(0);
    expect(empty.total).toBe(0);
    expect(empty.page).toBe(1);
    expect(empty.pageSize).toBe(20);

    // create
    res = await POST(
      jsonReq("http://localhost/api/products", "POST", makeInput()),
    );
    expect(res.status).toBe(201);
    const created = createResponse.parse(await res.json()).data;
    expect(created.id).toBeTruthy();

    // detail
    res = await detailGET(
      jsonReq(`http://localhost/api/products/${created.id}`, "GET"),
      { params: Promise.resolve({ id: created.id }) },
    );
    expect(res.status).toBe(200);
    const detail = detailResponse.parse(await res.json()).data;
    expect(detail.name).toBe("테스트 상품");

    // update
    res = await PATCH(
      jsonReq(`http://localhost/api/products/${created.id}`, "PATCH", {
        ...makeInput(),
        name: "수정됨",
      }),
      { params: Promise.resolve({ id: created.id }) },
    );
    expect(res.status).toBe(200);
    createResponse.parse(await res.json());

    // delete (204)
    res = await DELETE(
      jsonReq(`http://localhost/api/products/${created.id}`, "DELETE"),
      { params: Promise.resolve({ id: created.id }) },
    );
    expect(res.status).toBe(204);
  });

  it("400 응답: 존재하지 않는 카테고리 → invalid_category", async () => {
    const res = await POST(
      jsonReq(
        "http://localhost/api/products",
        "POST",
        makeInput({ categoryIds: ["nonexistent-cat"] }),
      ),
    );
    expect(res.status).toBe(400);
    const body = errorBody.parse(await res.json());
    expect(body.error.code).toBe("invalid_category");
  });

  it("400 응답: 옵션 그룹 없는데 variants 있으면 validation_error", async () => {
    const res = await POST(
      jsonReq(
        "http://localhost/api/products",
        "POST",
        makeInput({
          variants: [
            {
              optionValueKeys: [],
              sku: "X",
              price: 100,
              stock: 1,
              isActive: true,
            },
          ],
        }),
      ),
    );
    expect(res.status).toBe(400);
    const body = errorBody.parse(await res.json());
    expect(body.error.code).toBe("validation_error");
  });

  it("listGET: q/status/brandId 필터 + 페이지네이션 응답 일치", async () => {
    const brand = await createBrand({
      name: "B",
      slug: "b",
      logoUrl: "",
      description: "",
      isActive: true,
      sortOrder: 0,
    });
    await POST(
      jsonReq(
        "http://localhost/api/products",
        "POST",
        makeInput({ slug: "a", name: "사과", status: "active" }),
      ),
    );
    await POST(
      jsonReq(
        "http://localhost/api/products",
        "POST",
        makeInput({ slug: "b", name: "바나나", brandId: brand.id }),
      ),
    );
    await POST(
      jsonReq(
        "http://localhost/api/products",
        "POST",
        makeInput({ slug: "c", name: "사이다", status: "active" }),
      ),
    );

    // q 필터 (상품명 부분 일치)
    let res: Response = await listGET(
      new NextRequest("http://localhost/api/products?q=사"),
    );
    expect(res.status).toBe(200);
    let body = listResponse.parse(await res.json()).data;
    expect(body.items.map((i) => i.slug).sort()).toEqual(["a", "c"]);
    expect(body.total).toBe(2);

    // status 필터
    res = await listGET(
      new NextRequest("http://localhost/api/products?status=active"),
    );
    body = listResponse.parse(await res.json()).data;
    expect(body.items.map((i) => i.slug).sort()).toEqual(["a", "c"]);

    // brandId 필터
    res = await listGET(
      new NextRequest(`http://localhost/api/products?brandId=${brand.id}`),
    );
    body = listResponse.parse(await res.json()).data;
    expect(body.items.map((i) => i.slug)).toEqual(["b"]);

    // 페이지네이션 (pageSize=1, page=2)
    res = await listGET(
      new NextRequest("http://localhost/api/products?pageSize=1&page=2"),
    );
    body = listResponse.parse(await res.json()).data;
    expect(body.items).toHaveLength(1);
    expect(body.total).toBe(3);
    expect(body.page).toBe(2);
    expect(body.pageSize).toBe(1);
  });
});
