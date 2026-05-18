import { describe, expect, it } from "vitest";

import {
  createCategory,
  softDeleteCategory,
  updateCategory,
} from "./mutations";
import { getCategoryById, listCategories } from "./queries";
import type { CategoryInput } from "./schema";

function makeInput(overrides: Partial<CategoryInput> = {}): CategoryInput {
  return {
    parentId: "",
    name: "테스트 카테고리",
    slug: "test-cat",
    isActive: true,
    sortOrder: 0,
    ...overrides,
  };
}

describe("categories mutations", () => {
  it("createCategory: 루트는 depth 0 + path = /<slug>", async () => {
    const c = await createCategory(makeInput({ slug: "root" }));
    expect(c.depth).toBe(0);
    expect(c.path).toBe("/root");
    expect(c.parentId).toBeNull();
  });

  it("createCategory: 자식은 depth+1 + path = <parent>/<slug>", async () => {
    const parent = await createCategory(makeInput({ slug: "parent" }));
    const child = await createCategory(
      makeInput({ parentId: parent.id, slug: "child" }),
    );
    expect(child.depth).toBe(1);
    expect(child.path).toBe("/parent/child");
    expect(child.parentId).toBe(parent.id);
  });

  it("createCategory: 같은 부모 아래 슬러그 중복 → duplicate_slug", async () => {
    const parent = await createCategory(makeInput({ slug: "p" }));
    await createCategory(makeInput({ parentId: parent.id, slug: "dup" }));
    await expect(
      createCategory(makeInput({ parentId: parent.id, slug: "dup" })),
    ).rejects.toMatchObject({ code: "duplicate_slug" });
  });

  it("createCategory: 존재하지 않는 부모 → invalid_parent", async () => {
    await expect(
      createCategory(makeInput({ parentId: "nonexistent", slug: "x" })),
    ).rejects.toMatchObject({ code: "invalid_parent" });
  });

  it("updateCategory: 자기 자신을 부모로 → invalid_parent", async () => {
    const c = await createCategory(makeInput({ slug: "self" }));
    await expect(
      updateCategory(c.id, makeInput({ parentId: c.id, slug: "self" })),
    ).rejects.toMatchObject({ code: "invalid_parent" });
  });

  it("updateCategory: 자손을 부모로 → invalid_parent (사이클 방지)", async () => {
    const a = await createCategory(makeInput({ slug: "a" }));
    const b = await createCategory(makeInput({ parentId: a.id, slug: "b" }));
    await expect(
      updateCategory(a.id, makeInput({ parentId: b.id, slug: "a" })),
    ).rejects.toMatchObject({ code: "invalid_parent" });
  });

  it("updateCategory: 부모 변경 시 자손 path/depth 일괄 갱신", async () => {
    const root = await createCategory(makeInput({ slug: "root" }));
    const mid = await createCategory(
      makeInput({ parentId: root.id, slug: "mid" }),
    );
    const leaf = await createCategory(
      makeInput({ parentId: mid.id, slug: "leaf" }),
    );
    // mid를 루트로 이동
    await updateCategory(mid.id, makeInput({ parentId: "", slug: "mid" }));

    const midUpdated = await getCategoryById(mid.id);
    const leafUpdated = await getCategoryById(leaf.id);
    expect(midUpdated?.depth).toBe(0);
    expect(midUpdated?.path).toBe("/mid");
    expect(leafUpdated?.depth).toBe(1);
    expect(leafUpdated?.path).toBe("/mid/leaf");
  });

  it("softDeleteCategory: 자식 있으면 has_children", async () => {
    const parent = await createCategory(makeInput({ slug: "p" }));
    await createCategory(makeInput({ parentId: parent.id, slug: "c" }));
    await expect(softDeleteCategory(parent.id)).rejects.toMatchObject({
      code: "has_children",
    });
  });

  it("softDeleteCategory: 자식 없으면 OK + list에서 사라짐", async () => {
    const c = await createCategory(makeInput({ slug: "only" }));
    await softDeleteCategory(c.id);
    const all = await listCategories();
    expect(all).toHaveLength(0);
  });
});
