import { createId } from "@paralleldrive/cuid2";
import { boolean, integer, text, timestamp } from "drizzle-orm/pg-core";

export const id = () =>
  text()
    .primaryKey()
    .$defaultFn(() => createId());

export const timestamps = {
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp({ withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
  deletedAt: timestamp({ withTimezone: true }),
};

export const activeFlags = {
  isActive: boolean().notNull().default(true),
  sortOrder: integer().notNull().default(0),
};
