import { and, eq, isNull, like, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { categories } from "@/lib/db/schema";
import { DomainError } from "@/lib/errors";

import {
  findCategoryBySlugUnderParent,
  getCategoryById,
  hasActiveChildren,
  toCategory,
} from "./queries";
import { type Category, type CategoryInput, normalizeParentId } from "./schema";

function computePosition(
  parent: { depth: number; path: string } | null,
  slug: string,
) {
  if (parent) {
    return { depth: parent.depth + 1, path: `${parent.path}/${slug}` };
  }
  return { depth: 0, path: `/${slug}` };
}

export async function createCategory(input: CategoryInput): Promise<Category> {
  const parentId = normalizeParentId(input);

  const parent = parentId ? await getCategoryById(parentId) : null;
  if (parentId && !parent) {
    throw new DomainError(
      400,
      "invalid_parent",
      "부모 카테고리를 찾을 수 없습니다.",
    );
  }

  if (await findCategoryBySlugUnderParent(parentId, input.slug)) {
    throw new DomainError(
      409,
      "duplicate_slug",
      "같은 위치에 동일한 슬러그가 있습니다.",
    );
  }

  const { depth, path } = computePosition(parent, input.slug);

  const [row] = await db
    .insert(categories)
    .values({
      parentId,
      name: input.name,
      slug: input.slug,
      depth,
      path,
      isActive: input.isActive,
      sortOrder: input.sortOrder,
    })
    .returning();
  return toCategory(row);
}

export async function updateCategory(
  id: string,
  input: CategoryInput,
): Promise<Category> {
  const current = await getCategoryById(id);
  if (!current) {
    throw new DomainError(404, "not_found", "카테고리를 찾을 수 없습니다.");
  }

  const newParentId = normalizeParentId(input);

  if (newParentId === id) {
    throw new DomainError(
      400,
      "invalid_parent",
      "자기 자신을 부모로 지정할 수 없습니다.",
    );
  }

  const newParent = newParentId ? await getCategoryById(newParentId) : null;
  if (newParentId && !newParent) {
    throw new DomainError(
      400,
      "invalid_parent",
      "부모 카테고리를 찾을 수 없습니다.",
    );
  }

  // 사이클 방지: 자손을 부모로 지정 불가
  if (
    newParent &&
    (newParent.path === current.path ||
      newParent.path.startsWith(`${current.path}/`))
  ) {
    throw new DomainError(
      400,
      "invalid_parent",
      "하위 카테고리를 부모로 지정할 수 없습니다.",
    );
  }

  if (await findCategoryBySlugUnderParent(newParentId, input.slug, id)) {
    throw new DomainError(
      409,
      "duplicate_slug",
      "같은 위치에 동일한 슬러그가 있습니다.",
    );
  }

  const { depth: newDepth, path: newPath } = computePosition(
    newParent,
    input.slug,
  );
  const depthDiff = newDepth - current.depth;
  const oldPathPrefix = `${current.path}/`;

  await db.transaction(async (tx) => {
    // 자손들의 path/depth 일괄 갱신
    if (newPath !== current.path || depthDiff !== 0) {
      await tx
        .update(categories)
        .set({
          path: sql`${newPath} || substr(${categories.path}, ${current.path.length + 1})`,
          depth: sql`${categories.depth} + ${depthDiff}`,
        })
        .where(
          and(
            like(categories.path, sql`${oldPathPrefix} || '%'`),
            isNull(categories.deletedAt),
          ),
        );
    }

    // 본인 갱신
    await tx
      .update(categories)
      .set({
        parentId: newParentId,
        name: input.name,
        slug: input.slug,
        depth: newDepth,
        path: newPath,
        isActive: input.isActive,
        sortOrder: input.sortOrder,
      })
      .where(eq(categories.id, id));
  });

  const updated = await getCategoryById(id);
  if (!updated) {
    throw new DomainError(404, "not_found", "카테고리를 찾을 수 없습니다.");
  }
  return updated;
}

export async function softDeleteCategory(id: string) {
  if (await hasActiveChildren(id)) {
    throw new DomainError(
      400,
      "has_children",
      "하위 카테고리가 있어 삭제할 수 없습니다.",
    );
  }

  const [row] = await db
    .update(categories)
    .set({ deletedAt: new Date() })
    .where(and(eq(categories.id, id), isNull(categories.deletedAt)))
    .returning({ id: categories.id });

  if (!row) {
    throw new DomainError(404, "not_found", "카테고리를 찾을 수 없습니다.");
  }
}
