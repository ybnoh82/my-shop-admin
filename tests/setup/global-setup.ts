import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";

/**
 * vitest globalSetup — test suite 시작 시 한 번 실행.
 *
 * 1) admin connection(postgres DB)으로 `my_shop_admin_test` DB 존재 확인
 *    없으면 CREATE DATABASE (dev DB는 절대 안 건드림)
 * 2) test DB에 drizzle 마이그레이션 적용 (멱등 — 이미 적용된 건 skip)
 *
 * 각 테스트 격리는 setupFiles의 beforeEach TRUNCATE가 담당.
 */

const TEST_DB_NAME = "my_shop_admin_test";
const ADMIN_URL = "postgres://admin:admin@localhost:5432/postgres";
const TEST_URL = `postgres://admin:admin@localhost:5432/${TEST_DB_NAME}`;

export default async function setup() {
  // 1) ensure test DB exists
  const adminSql = postgres(ADMIN_URL, { max: 1, onnotice: () => {} });
  try {
    const rows = await adminSql<{ datname: string }[]>`
      SELECT datname FROM pg_database WHERE datname = ${TEST_DB_NAME}
    `;
    if (rows.length === 0) {
      await adminSql.unsafe(`CREATE DATABASE "${TEST_DB_NAME}"`);
    }
  } finally {
    await adminSql.end();
  }

  // 2) apply migrations on test DB
  const testSql = postgres(TEST_URL, { max: 1, onnotice: () => {} });
  try {
    const testDb = drizzle(testSql, { casing: "snake_case" });
    await migrate(testDb, { migrationsFolder: "./drizzle" });
  } finally {
    await testSql.end();
  }
}
