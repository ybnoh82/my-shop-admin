import { and, eq, isNull } from "drizzle-orm";

import { db } from "@/lib/db";
import { brands } from "@/lib/db/schema";
import { DomainError } from "@/lib/errors";

import { findBrandBySlug, toBrand } from "./queries";
import { type Brand, type BrandInput, toBrandPersistence } from "./schema";

export async function createBrand(input: BrandInput): Promise<Brand> {
  if (await findBrandBySlug(input.slug)) {
    throw new DomainError(
      409,
      "duplicate_slug",
      "이미 사용 중인 슬러그입니다.",
    );
  }

  const [row] = await db
    .insert(brands)
    .values(toBrandPersistence(input))
    .returning();
  return toBrand(row);
}

export async function updateBrand(
  id: string,
  input: BrandInput,
): Promise<Brand> {
  if (await findBrandBySlug(input.slug, id)) {
    throw new DomainError(
      409,
      "duplicate_slug",
      "이미 사용 중인 슬러그입니다.",
    );
  }

  const [row] = await db
    .update(brands)
    .set(toBrandPersistence(input))
    .where(and(eq(brands.id, id), isNull(brands.deletedAt)))
    .returning();

  if (!row) {
    throw new DomainError(404, "not_found", "브랜드를 찾을 수 없습니다.");
  }
  return toBrand(row);
}

export async function softDeleteBrand(id: string) {
  const [row] = await db
    .update(brands)
    .set({ deletedAt: new Date() })
    .where(and(eq(brands.id, id), isNull(brands.deletedAt)))
    .returning({ id: brands.id });

  if (!row) {
    throw new DomainError(404, "not_found", "브랜드를 찾을 수 없습니다.");
  }
}
