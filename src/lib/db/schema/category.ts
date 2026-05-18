import { relations } from "drizzle-orm";
import {
  type AnyPgColumn,
  integer,
  pgTable,
  text,
  uniqueIndex,
} from "drizzle-orm/pg-core";

import { activeFlags, id, timestamps } from "./_shared";

export const categories = pgTable(
  "categories",
  {
    id: id(),
    parentId: text().references((): AnyPgColumn => categories.id, {
      onDelete: "restrict",
    }),
    name: text().notNull(),
    slug: text().notNull(),
    depth: integer().notNull().default(0),
    path: text().notNull(),
    ...activeFlags,
    ...timestamps,
  },
  (t) => [uniqueIndex("categories_parent_slug_uniq").on(t.parentId, t.slug)],
);

export const categoriesRelations = relations(categories, ({ one, many }) => ({
  parent: one(categories, {
    fields: [categories.parentId],
    references: [categories.id],
    relationName: "category_parent",
  }),
  children: many(categories, { relationName: "category_parent" }),
}));
