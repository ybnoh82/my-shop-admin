import { describe, expect, it } from "vitest";

import { createCategory } from "../categories/mutations";
import { createProduct, softDeleteProduct, updateProduct } from "./mutations";
import { getProductDetail, listProducts } from "./queries";
import type { ProductInput } from "./schema";

function makeInput(overrides: Partial<ProductInput> = {}): ProductInput {
  return {
    brandId: "",
    name: "테스트 상품",
    slug: "test-product",
    description: "",
    status: "draft",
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

describe("products mutations", () => {
  it("createProduct: 옵션 없는 단순 상품 생성", async () => {
    const { id } = await createProduct(makeInput());
    const detail = await getProductDetail(id);
    expect(detail).not.toBeNull();
    expect(detail?.name).toBe("테스트 상품");
    expect(detail?.basePrice).toBe(10000);
    expect(detail?.optionGroups).toHaveLength(0);
    expect(detail?.variants).toHaveLength(0);
  });

  it("createProduct: 옵션 그룹/값/variants 모두 생성", async () => {
    const { id } = await createProduct(
      makeInput({
        optionGroups: [
          {
            name: "색상",
            sortOrder: 0,
            values: [
              { key: "k-red", value: "빨강", sortOrder: 0 },
              { key: "k-blue", value: "파랑", sortOrder: 1 },
            ],
          },
        ],
        variants: [
          {
            optionValueKeys: ["k-red"],
            sku: "SKU-RED",
            price: 11000,
            stock: 5,
            isActive: true,
          },
          {
            optionValueKeys: ["k-blue"],
            sku: "SKU-BLUE",
            price: 12000,
            stock: 3,
            isActive: true,
          },
        ],
      }),
    );
    const detail = await getProductDetail(id);
    expect(detail?.optionGroups).toHaveLength(1);
    expect(detail?.optionGroups[0].values).toHaveLength(2);
    expect(detail?.variants).toHaveLength(2);
    expect(detail?.variants.map((v) => v.sku).sort()).toEqual([
      "SKU-BLUE",
      "SKU-RED",
    ]);
  });

  it("createProduct: 슬러그 중복 → duplicate_slug", async () => {
    await createProduct(makeInput());
    await expect(createProduct(makeInput())).rejects.toMatchObject({
      code: "duplicate_slug",
    });
  });

  it("createProduct: 존재하지 않는 카테고리 → invalid_category", async () => {
    await expect(
      createProduct(makeInput({ categoryIds: ["nonexistent-cat"] })),
    ).rejects.toMatchObject({ code: "invalid_category" });
  });

  it("createProduct: 카테고리 멀티 매핑 저장", async () => {
    const c1 = await createCategory({
      parentId: "",
      name: "C1",
      slug: "c1",
      isActive: true,
      sortOrder: 0,
    });
    const c2 = await createCategory({
      parentId: "",
      name: "C2",
      slug: "c2",
      isActive: true,
      sortOrder: 0,
    });
    const { id } = await createProduct(
      makeInput({ categoryIds: [c1.id, c2.id] }),
    );
    const detail = await getProductDetail(id);
    expect(detail?.categoryIds.sort()).toEqual([c1.id, c2.id].sort());
  });

  it("updateProduct: 자식 통째 교체 — 옵션/variants 새로 반영", async () => {
    const { id } = await createProduct(
      makeInput({
        optionGroups: [
          {
            name: "색상",
            sortOrder: 0,
            values: [{ key: "k-a", value: "A", sortOrder: 0 }],
          },
        ],
        variants: [
          {
            optionValueKeys: ["k-a"],
            sku: "OLD-SKU",
            price: 9000,
            stock: 2,
            isActive: true,
          },
        ],
      }),
    );
    await updateProduct(
      id,
      makeInput({
        optionGroups: [
          {
            name: "사이즈",
            sortOrder: 0,
            values: [{ key: "k-s", value: "S", sortOrder: 0 }],
          },
        ],
        variants: [
          {
            optionValueKeys: ["k-s"],
            sku: "NEW-SKU",
            price: 8000,
            stock: 4,
            isActive: true,
          },
        ],
      }),
    );
    const detail = await getProductDetail(id);
    expect(detail?.optionGroups[0].name).toBe("사이즈");
    expect(detail?.variants).toHaveLength(1);
    expect(detail?.variants[0].sku).toBe("NEW-SKU");
  });

  it("updateProduct: 존재하지 않는 id → not_found", async () => {
    await expect(
      updateProduct("nonexistent", makeInput()),
    ).rejects.toMatchObject({ code: "not_found" });
  });

  it("updateProduct: 다른 상품과 슬러그 충돌 → duplicate_slug", async () => {
    const a = await createProduct(makeInput({ slug: "a" }));
    await createProduct(makeInput({ slug: "b", name: "B" }));
    await expect(
      updateProduct(a.id, makeInput({ slug: "b" })),
    ).rejects.toMatchObject({ code: "duplicate_slug" });
  });

  it("softDeleteProduct: list에서 사라짐", async () => {
    const { id } = await createProduct(makeInput());
    await softDeleteProduct(id);
    const result = await listProducts({ page: 1, pageSize: 20 });
    expect(result.items).toHaveLength(0);
  });
});
