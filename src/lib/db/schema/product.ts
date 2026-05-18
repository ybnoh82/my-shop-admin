import { relations } from "drizzle-orm";
import {
  boolean,
  integer,
  numeric,
  pgTable,
  primaryKey,
  text,
  uniqueIndex,
} from "drizzle-orm/pg-core";

import { id, timestamps } from "./_shared";
import { brands } from "./brand";
import { categories } from "./category";

export const products = pgTable(
  "products",
  {
    id: id(),
    brandId: text().references(() => brands.id, { onDelete: "set null" }),
    name: text().notNull(),
    slug: text().notNull(),
    description: text(),
    status: text().notNull().default("draft"), // 'draft' | 'active' | 'inactive'
    basePrice: numeric({ precision: 12, scale: 2 }).notNull(),
    salePrice: numeric({ precision: 12, scale: 2 }),
    stock: integer().notNull().default(0),
    isFeatured: boolean().notNull().default(false),
    ...timestamps,
  },
  (t) => [uniqueIndex("products_slug_uniq").on(t.slug)],
);

export const productCategories = pgTable(
  "product_categories",
  {
    productId: text()
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    categoryId: text()
      .notNull()
      .references(() => categories.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.productId, t.categoryId] })],
);

export const productImages = pgTable("product_images", {
  id: id(),
  productId: text()
    .notNull()
    .references(() => products.id, { onDelete: "cascade" }),
  url: text().notNull(),
  alt: text(),
  sortOrder: integer().notNull().default(0),
  isThumbnail: boolean().notNull().default(false),
});

export const productOptionGroups = pgTable("product_option_groups", {
  id: id(),
  productId: text()
    .notNull()
    .references(() => products.id, { onDelete: "cascade" }),
  name: text().notNull(),
  sortOrder: integer().notNull().default(0),
});

export const productOptionValues = pgTable("product_option_values", {
  id: id(),
  groupId: text()
    .notNull()
    .references(() => productOptionGroups.id, { onDelete: "cascade" }),
  value: text().notNull(),
  sortOrder: integer().notNull().default(0),
});

export const productVariants = pgTable(
  "product_variants",
  {
    id: id(),
    productId: text()
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    sku: text().notNull(),
    price: numeric({ precision: 12, scale: 2 }).notNull(),
    stock: integer().notNull().default(0),
    isActive: boolean().notNull().default(true),
  },
  (t) => [uniqueIndex("product_variants_sku_uniq").on(t.sku)],
);

export const productVariantOptions = pgTable(
  "product_variant_options",
  {
    variantId: text()
      .notNull()
      .references(() => productVariants.id, { onDelete: "cascade" }),
    optionValueId: text()
      .notNull()
      .references(() => productOptionValues.id, { onDelete: "restrict" }),
  },
  (t) => [primaryKey({ columns: [t.variantId, t.optionValueId] })],
);

// relations

export const productsRelations = relations(products, ({ one, many }) => ({
  brand: one(brands, { fields: [products.brandId], references: [brands.id] }),
  categories: many(productCategories),
  images: many(productImages),
  optionGroups: many(productOptionGroups),
  variants: many(productVariants),
}));

export const productCategoriesRelations = relations(
  productCategories,
  ({ one }) => ({
    product: one(products, {
      fields: [productCategories.productId],
      references: [products.id],
    }),
    category: one(categories, {
      fields: [productCategories.categoryId],
      references: [categories.id],
    }),
  }),
);

export const productImagesRelations = relations(productImages, ({ one }) => ({
  product: one(products, {
    fields: [productImages.productId],
    references: [products.id],
  }),
}));

export const productOptionGroupsRelations = relations(
  productOptionGroups,
  ({ one, many }) => ({
    product: one(products, {
      fields: [productOptionGroups.productId],
      references: [products.id],
    }),
    values: many(productOptionValues),
  }),
);

export const productOptionValuesRelations = relations(
  productOptionValues,
  ({ one, many }) => ({
    group: one(productOptionGroups, {
      fields: [productOptionValues.groupId],
      references: [productOptionGroups.id],
    }),
    variantOptions: many(productVariantOptions),
  }),
);

export const productVariantsRelations = relations(
  productVariants,
  ({ one, many }) => ({
    product: one(products, {
      fields: [productVariants.productId],
      references: [products.id],
    }),
    options: many(productVariantOptions),
  }),
);

export const productVariantOptionsRelations = relations(
  productVariantOptions,
  ({ one }) => ({
    variant: one(productVariants, {
      fields: [productVariantOptions.variantId],
      references: [productVariants.id],
    }),
    optionValue: one(productOptionValues, {
      fields: [productVariantOptions.optionValueId],
      references: [productOptionValues.id],
    }),
  }),
);
