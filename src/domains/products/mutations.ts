import { and, eq, inArray, isNull } from "drizzle-orm";

import { db } from "@/lib/db";
import {
  categories,
  productCategories,
  productImages,
  productOptionGroups,
  productOptionValues,
  products,
  productVariantOptions,
  productVariants,
} from "@/lib/db/schema";
import { DomainError } from "@/lib/errors";

import { findProductBySlug, getProductMinimalForExistence } from "./queries";
import type { ProductInput } from "./schema";

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

async function assertCategoriesExist(categoryIds: string[]) {
  if (categoryIds.length === 0) return;
  const rows = await db
    .select({ id: categories.id })
    .from(categories)
    .where(
      and(inArray(categories.id, categoryIds), isNull(categories.deletedAt)),
    );
  if (rows.length !== categoryIds.length) {
    throw new DomainError(
      400,
      "invalid_category",
      "존재하지 않는 카테고리가 포함되어 있습니다.",
    );
  }
}

function basePriceString(input: ProductInput) {
  return input.basePrice.toFixed(2);
}

async function writeChildren(
  tx: Tx,
  productId: string,
  input: ProductInput,
): Promise<void> {
  // categories
  if (input.categoryIds.length > 0) {
    await tx
      .insert(productCategories)
      .values(input.categoryIds.map((cid) => ({ productId, categoryId: cid })));
  }

  // images
  if (input.images.length > 0) {
    await tx.insert(productImages).values(
      input.images.map((img) => ({
        productId,
        url: img.url,
        alt: img.alt ? img.alt : null,
        sortOrder: img.sortOrder,
        isThumbnail: img.isThumbnail,
      })),
    );
  }

  if (input.optionGroups.length === 0) return;

  // option groups + values
  const groupKeyToId = new Map<number, string>(); // optionGroup index → DB id
  const valueKeyToId = new Map<string, string>(); // user key → DB id

  for (let gi = 0; gi < input.optionGroups.length; gi++) {
    const g = input.optionGroups[gi];
    const [groupRow] = await tx
      .insert(productOptionGroups)
      .values({
        productId,
        name: g.name,
        sortOrder: g.sortOrder,
      })
      .returning({ id: productOptionGroups.id });
    groupKeyToId.set(gi, groupRow.id);

    const valueRows = await tx
      .insert(productOptionValues)
      .values(
        g.values.map((v) => ({
          groupId: groupRow.id,
          value: v.value,
          sortOrder: v.sortOrder,
        })),
      )
      .returning({ id: productOptionValues.id });

    for (let vi = 0; vi < g.values.length; vi++) {
      valueKeyToId.set(g.values[vi].key, valueRows[vi].id);
    }
  }

  // variants
  for (const v of input.variants) {
    const [variantRow] = await tx
      .insert(productVariants)
      .values({
        productId,
        sku: v.sku,
        price: v.price.toFixed(2),
        stock: v.stock,
        isActive: v.isActive,
      })
      .returning({ id: productVariants.id });

    const optionValueIds = v.optionValueKeys
      .map((k) => valueKeyToId.get(k))
      .filter((id): id is string => id !== undefined);

    if (optionValueIds.length > 0) {
      await tx.insert(productVariantOptions).values(
        optionValueIds.map((ovId) => ({
          variantId: variantRow.id,
          optionValueId: ovId,
        })),
      );
    }
  }
}

async function clearChildren(tx: Tx, productId: string): Promise<void> {
  // variantOptions/variants cascade via products->variants->variantOptions FK
  // optionValues cascade via groups
  // productCategories/productImages cascade via products
  // 명시적으로 자식 삭제 (소프트 삭제가 아니라 hard, 어차피 재생성)
  await tx
    .delete(productCategories)
    .where(eq(productCategories.productId, productId));
  await tx.delete(productImages).where(eq(productImages.productId, productId));
  // productVariants를 먼저 삭제해 productVariantOptions의 FK 참조를 끊은 뒤,
  // productOptionGroups를 삭제해야 productOptionValues cascade 시 FK 위반이 없다.
  await tx
    .delete(productVariants)
    .where(eq(productVariants.productId, productId));
  await tx
    .delete(productOptionGroups)
    .where(eq(productOptionGroups.productId, productId));
}

export async function createProduct(input: ProductInput) {
  if (await findProductBySlug(input.slug)) {
    throw new DomainError(
      409,
      "duplicate_slug",
      "이미 사용 중인 슬러그입니다.",
    );
  }

  await assertCategoriesExist(input.categoryIds);

  if (input.brandId) {
    // 브랜드 존재 검증은 FK가 처리 — 추가 검증은 생략
  }

  return db.transaction(async (tx) => {
    const [row] = await tx
      .insert(products)
      .values({
        brandId: input.brandId ? input.brandId : null,
        name: input.name,
        slug: input.slug,
        description: input.description ? input.description : null,
        status: input.status,
        basePrice: basePriceString(input),
        stock: input.stock,
        isFeatured: input.isFeatured,
      })
      .returning({ id: products.id });

    await writeChildren(tx, row.id, input);
    return { id: row.id };
  });
}

export async function updateProduct(id: string, input: ProductInput) {
  const existing = await getProductMinimalForExistence(id);
  if (!existing) {
    throw new DomainError(404, "not_found", "상품을 찾을 수 없습니다.");
  }
  if (await findProductBySlug(input.slug, id)) {
    throw new DomainError(
      409,
      "duplicate_slug",
      "이미 사용 중인 슬러그입니다.",
    );
  }
  await assertCategoriesExist(input.categoryIds);

  return db.transaction(async (tx) => {
    await tx
      .update(products)
      .set({
        brandId: input.brandId ? input.brandId : null,
        name: input.name,
        slug: input.slug,
        description: input.description ? input.description : null,
        status: input.status,
        basePrice: basePriceString(input),
        stock: input.stock,
        isFeatured: input.isFeatured,
      })
      .where(and(eq(products.id, id), isNull(products.deletedAt)));

    await clearChildren(tx, id);
    await writeChildren(tx, id, input);
    return { id };
  });
}

export async function softDeleteProduct(id: string) {
  const [row] = await db
    .update(products)
    .set({ deletedAt: new Date() })
    .where(and(eq(products.id, id), isNull(products.deletedAt)))
    .returning({ id: products.id });

  if (!row) {
    throw new DomainError(404, "not_found", "상품을 찾을 수 없습니다.");
  }
}
