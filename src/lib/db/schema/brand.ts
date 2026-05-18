import { pgTable, text, uniqueIndex } from "drizzle-orm/pg-core";

import { activeFlags, id, timestamps } from "./_shared";

export const brands = pgTable(
  "brands",
  {
    id: id(),
    name: text().notNull(),
    slug: text().notNull(),
    logoUrl: text(),
    description: text(),
    ...activeFlags,
    ...timestamps,
  },
  (t) => [uniqueIndex("brands_slug_uniq").on(t.slug)],
);
