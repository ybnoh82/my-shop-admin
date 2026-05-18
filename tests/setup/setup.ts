import { sql } from "drizzle-orm";
import { beforeEach } from "vitest";

import { db } from "@/lib/db";

/**
 * 매 테스트 직전에 모든 public 테이블(드리즐 메타 제외)을 TRUNCATE.
 *
 * - 새 테이블이 추가되면 자동으로 포함됨 (pg_tables 동적 조회)
 * - RESTART IDENTITY CASCADE 로 FK 순서/시퀀스 무관하게 정리
 * - singleThread 라 race condition 없음
 */
beforeEach(async () => {
  const rows = (await db.execute<{ tablename: string }>(sql`
    SELECT tablename FROM pg_tables
    WHERE schemaname = 'public'
      AND tablename NOT LIKE 'drizzle_%'
      AND tablename NOT LIKE '__drizzle_%'
  `)) as unknown as { tablename: string }[];

  if (rows.length === 0) return;

  const names = rows.map((r) => `"${r.tablename}"`).join(", ");
  await db.execute(sql.raw(`TRUNCATE TABLE ${names} RESTART IDENTITY CASCADE`));
});
