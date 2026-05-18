import { and, asc, desc, eq, ilike, isNull, type SQL, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { brands, productImages, products } from "@/lib/db/schema";

import { toIso, toMoney } from "../_shared/mappers";
import type {
  ProductDetail,
  ProductListItem,
  ProductListQuery,
  ProductListResponse,
} from "./schema";

type ProductListRow = Pick<
  typeof products.$inferSelect,
  | "id"
  | "brandId"
  | "name"
  | "slug"
  | "status"
  | "basePrice"
  | "stock"
  | "isFeatured"
  | "createdAt"
  | "updatedAt"
> & {
  brandName: string | null;
  thumbnailUrl: string | null;
};

function toProductListItem(r: ProductListRow): ProductListItem {
  return {
    id: r.id,
    brandId: r.brandId,
    brandName: r.brandName,
    name: r.name,
    slug: r.slug,
    status: r.status as ProductListItem["status"],
    basePrice: toMoney(r.basePrice),
    stock: r.stock,
    isFeatured: r.isFeatured,
    thumbnailUrl: r.thumbnailUrl,
    createdAt: toIso(r.createdAt),
    updatedAt: toIso(r.updatedAt),
  };
}

export async function listProducts(
  q: ProductListQuery,
): Promise<ProductListResponse> {
  const conds: (SQL | undefined)[] = [isNull(products.deletedAt)];
  if (q.q) conds.push(ilike(products.name, `%${q.q}%`));
  if (q.status) conds.push(eq(products.status, q.status));
  if (q.brandId) conds.push(eq(products.brandId, q.brandId));

  const whereClause = and(...conds);

  const rows = await db
    .select({
      id: products.id,
      brandId: products.brandId,
      brandName: brands.name,
      name: products.name,
      slug: products.slug,
      status: products.status,
      basePrice: products.basePrice,
      stock: products.stock,
      isFeatured: products.isFeatured,
      thumbnailUrl: sql<string | null>`(
				SELECT ${productImages.url} FROM ${productImages}
				WHERE ${productImages.productId} = ${products.id}
				  AND ${productImages.isThumbnail} = true
				ORDER BY ${productImages.sortOrder} ASC
				LIMIT 1
			)`,
      createdAt: products.createdAt,
      updatedAt: products.updatedAt,
    })
    .from(products)
    .leftJoin(brands, eq(brands.id, products.brandId))
    .where(whereClause)
    .orderBy(desc(products.createdAt))
    .limit(q.pageSize)
    .offset((q.page - 1) * q.pageSize);

  const [{ total }] = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(products)
    .where(whereClause);

  const items = rows.map(toProductListItem);

  return { items, total, page: q.page, pageSize: q.pageSize };
}

export async function getProductDetail(
  id: string,
): Promise<ProductDetail | null> {
  const row = await db.query.products.findFirst({
    where: and(eq(products.id, id), isNull(products.deletedAt)),
    with: {
      categories: { columns: { categoryId: true } },
      images: true,
      optionGroups: {
        orderBy: (g, { asc: a }) => [a(g.sortOrder)],
        with: {
          values: {
            orderBy: (v, { asc: a }) => [a(v.sortOrder)],
          },
        },
      },
      variants: {
        with: {
          options: { columns: { optionValueId: true } },
        },
      },
    },
  });

  if (!row) return null;

  // variants의 optionValueIds를 optionGroups 순서대로 정렬
  const groupOrder = row.optionGroups.map(
    (g) => new Set(g.values.map((v) => v.id)),
  );

  return {
    id: row.id,
    brandId: row.brandId,
    name: row.name,
    slug: row.slug,
    description: row.description ?? "",
    status: row.status as ProductDetail["status"],
    basePrice: toMoney(row.basePrice),
    stock: row.stock,
    isFeatured: row.isFeatured,
    createdAt: toIso(row.createdAt),
    updatedAt: toIso(row.updatedAt),
    categoryIds: row.categories.map((c) => c.categoryId),
    images: row.images
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((i) => ({
        id: i.id,
        url: i.url,
        alt: i.alt,
        sortOrder: i.sortOrder,
        isThumbnail: i.isThumbnail,
      })),
    optionGroups: row.optionGroups.map((g) => ({
      id: g.id,
      name: g.name,
      sortOrder: g.sortOrder,
      values: g.values.map((v) => ({
        id: v.id,
        value: v.value,
        sortOrder: v.sortOrder,
      })),
    })),
    variants: row.variants.map((v) => {
      const valueIds = v.options.map((o) => o.optionValueId);
      // optionGroups 순서대로 정렬
      const ordered = groupOrder.map(
        (set) => valueIds.find((id) => set.has(id)) ?? "",
      );
      return {
        id: v.id,
        sku: v.sku,
        price: toMoney(v.price),
        stock: v.stock,
        isActive: v.isActive,
        optionValueIds: ordered,
      };
    }),
  };
}

export async function findProductBySlug(slug: string, excludeId?: string) {
  const rows = await db
    .select({ id: products.id })
    .from(products)
    .where(and(eq(products.slug, slug), isNull(products.deletedAt)))
    .limit(1);
  const found = rows[0];
  if (!found) return null;
  if (excludeId && found.id === excludeId) return null;
  return found;
}

export async function getProductMinimalForExistence(id: string) {
  const rows = await db
    .select({ id: products.id })
    .from(products)
    .where(and(eq(products.id, id), isNull(products.deletedAt)))
    .limit(1);
  return rows[0] ?? null;
}

export async function listProductBrandsAndCategoriesForFilters() {
  const brandRows = await db
    .select({ id: brands.id, name: brands.name })
    .from(brands)
    .where(isNull(brands.deletedAt))
    .orderBy(asc(brands.name));
  return { brands: brandRows };
}
