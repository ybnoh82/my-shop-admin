import { and, asc, eq, isNull } from "drizzle-orm";

import { db } from "@/lib/db";
import { brands } from "@/lib/db/schema";

export async function listBrands() {
  return db
    .select()
    .from(brands)
    .where(isNull(brands.deletedAt))
    .orderBy(asc(brands.sortOrder), asc(brands.name));
}

export async function getBrandById(id: string) {
  const rows = await db
    .select()
    .from(brands)
    .where(and(eq(brands.id, id), isNull(brands.deletedAt)))
    .limit(1);
  return rows[0] ?? null;
}

export async function findBrandBySlug(slug: string, excludeId?: string) {
  const rows = await db
    .select({ id: brands.id })
    .from(brands)
    .where(and(eq(brands.slug, slug), isNull(brands.deletedAt)))
    .limit(1);
  const found = rows[0];
  if (!found) return null;
  if (excludeId && found.id === excludeId) return null;
  return found;
}
