import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

import * as schema from "./schema";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error("DATABASE_URL 환경 변수가 설정되어 있지 않습니다.");
}

const client = postgres(databaseUrl, {
  max: 10,
});

export const db = drizzle(client, { schema, casing: "snake_case" });
