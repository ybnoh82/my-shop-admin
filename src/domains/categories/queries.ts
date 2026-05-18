import { and, asc, eq, isNull, like, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { categories } from "@/lib/db/schema";

import { toIso } from "../_shared/mappers";
import type { Category } from "./schema";

export type CategoryRow = typeof categories.$inferSelect;

export function toCategory(row: CategoryRow): Category {
  return {
    id: row.id,
    parentId: row.parentId,
    name: row.name,
    slug: row.slug,
    depth: row.depth,
    path: row.path,
    isActive: row.isActive,
    sortOrder: row.sortOrder,
    createdAt: toIso(row.createdAt),
    updatedAt: toIso(row.updatedAt),
  };
}

/** path 기준 정렬 — DFS 순서로 트리 표시에 사용 */
export async function listCategories(): Promise<Category[]> {
  const rows = await db
    .select()
    .from(categories)
    .where(isNull(categories.deletedAt))
    .orderBy(asc(categories.path), asc(categories.sortOrder));
  return rows.map(toCategory);
}

export async function getCategoryById(id: string): Promise<Category | null> {
  const rows = await db
    .select()
    .from(categories)
    .where(and(eq(categories.id, id), isNull(categories.deletedAt)))
    .limit(1);
  return rows[0] ? toCategory(rows[0]) : null;
}

/** 같은 부모 아래에서 슬러그 중복 검사 (excludeId는 자기 자신 제외용) */
export async function findCategoryBySlugUnderParent(
  parentId: string | null,
  slug: string,
  excludeId?: string,
) {
  const parentCondition =
    parentId === null
      ? isNull(categories.parentId)
      : eq(categories.parentId, parentId);

  const rows = await db
    .select({ id: categories.id })
    .from(categories)
    .where(
      and(
        parentCondition,
        eq(categories.slug, slug),
        isNull(categories.deletedAt),
      ),
    )
    .limit(1);

  const found = rows[0];
  if (!found) return null;
  if (excludeId && found.id === excludeId) return null;
  return found;
}

/** 활성 자식이 있는지 확인 */
export async function hasActiveChildren(parentId: string) {
  const rows = await db
    .select({ id: categories.id })
    .from(categories)
    .where(and(eq(categories.parentId, parentId), isNull(categories.deletedAt)))
    .limit(1);
  return rows.length > 0;
}

/** 자손 카테고리 — path가 `${parent.path}/%` 인 모든 노드 */
export async function listDescendants(path: string): Promise<Category[]> {
  const rows = await db
    .select()
    .from(categories)
    .where(
      and(
        like(categories.path, sql`${`${path}/`} || '%'`),
        isNull(categories.deletedAt),
      ),
    );
  return rows.map(toCategory);
}
