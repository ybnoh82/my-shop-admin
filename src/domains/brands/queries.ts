import { and, asc, eq, isNull } from "drizzle-orm";

import { db } from "@/lib/db";
import { brands } from "@/lib/db/schema";

import { toIso } from "../_shared/mappers";
import type { Brand } from "./schema";

export type BrandRow = typeof brands.$inferSelect;

export function toBrand(row: BrandRow): Brand {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    logoUrl: row.logoUrl,
    description: row.description,
    isActive: row.isActive,
    sortOrder: row.sortOrder,
    createdAt: toIso(row.createdAt),
    updatedAt: toIso(row.updatedAt),
  };
}

export async function listBrands(): Promise<Brand[]> {
  const rows = await db
    .select()
    .from(brands)
    .where(isNull(brands.deletedAt))
    .orderBy(asc(brands.sortOrder), asc(brands.name));
  return rows.map(toBrand);
}

export async function getBrandById(id: string): Promise<Brand | null> {
  const rows = await db
    .select()
    .from(brands)
    .where(and(eq(brands.id, id), isNull(brands.deletedAt)))
    .limit(1);
  return rows[0] ? toBrand(rows[0]) : null;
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
