import { sqliteTable, text, integer, primaryKey, uniqueIndex } from "drizzle-orm/sqlite-core";

// One new version per write. The unique shop/version pair protects every
// operation in its D1 batch against a second till using an older stock count.
export const changes = sqliteTable(
  "changes",
  {
    shop: text().notNull(),
    version: integer().notNull(),
    request: text().notNull(),
    entry: text(),
  },
  (t) => [
    primaryKey({ columns: [t.shop, t.version] }),
    uniqueIndex("request_per_shop").on(t.shop, t.request),
  ],
);

export const records = sqliteTable(
  "records",
  {
    shop: text().notNull(),
    kind: text().notNull(),
    id: text().notNull(),
    data: text().notNull(),
  },
  (t) => [primaryKey({ columns: [t.shop, t.kind, t.id] })],
);
