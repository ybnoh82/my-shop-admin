import { describe, expect, it } from "vitest";

import { createBrand, softDeleteBrand, updateBrand } from "./mutations";
import { getBrandById, listBrands } from "./queries";
import type { BrandInput } from "./schema";

function makeInput(overrides: Partial<BrandInput> = {}): BrandInput {
  return {
    name: "테스트 브랜드",
    slug: "test-brand",
    logoUrl: "",
    description: "",
    isActive: true,
    sortOrder: 0,
    ...overrides,
  };
}

describe("brands mutations", () => {
  it("createBrand: 새 브랜드를 생성하고 list에서 보인다", async () => {
    const row = await createBrand(makeInput());
    expect(row.name).toBe("테스트 브랜드");
    expect(row.slug).toBe("test-brand");
    expect(row.isActive).toBe(true);

    const all = await listBrands();
    expect(all).toHaveLength(1);
    expect(all[0].id).toBe(row.id);
  });

  it("createBrand: 중복 슬러그면 duplicate_slug 에러", async () => {
    await createBrand(makeInput());
    await expect(createBrand(makeInput())).rejects.toMatchObject({
      status: 409,
      code: "duplicate_slug",
    });
  });

  it("updateBrand: 존재하지 않는 id면 not_found 에러", async () => {
    await expect(
      updateBrand("nonexistent-id", makeInput()),
    ).rejects.toMatchObject({ status: 404, code: "not_found" });
  });

  it("updateBrand: 다른 행과 슬러그 충돌이면 duplicate_slug 에러", async () => {
    const a = await createBrand(makeInput({ slug: "a" }));
    await createBrand(makeInput({ name: "B", slug: "b" }));
    await expect(
      updateBrand(a.id, makeInput({ slug: "b" })),
    ).rejects.toMatchObject({ code: "duplicate_slug" });
  });

  it("softDeleteBrand: list에서 사라지고 detail은 null", async () => {
    const a = await createBrand(makeInput());
    await softDeleteBrand(a.id);

    const all = await listBrands();
    expect(all).toHaveLength(0);

    const detail = await getBrandById(a.id);
    expect(detail).toBeNull();
  });

  it("softDeleteBrand: 존재하지 않는 id면 not_found 에러", async () => {
    await expect(softDeleteBrand("nonexistent-id")).rejects.toMatchObject({
      status: 404,
      code: "not_found",
    });
  });
});
