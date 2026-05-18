import type { z } from "@/lib/zod";

/**
 * `URLSearchParams`를 zod schema로 검증한다.
 *
 * - 숫자/불리언은 schema에서 `z.coerce.number()` / `z.coerce.boolean()`을 명시한다.
 * - 빈 문자열(`?page=`)은 absent로 취급한다 — `default()`가 정상 동작.
 * - 같은 키가 여러 번 나오면 마지막 값만 사용(현재 사용처 없음).
 */
export function parseQuery<T extends z.ZodType>(
  sp: URLSearchParams,
  schema: T,
) {
  const obj: Record<string, string> = {};
  for (const [k, v] of sp.entries()) {
    if (v !== "") obj[k] = v;
  }
  return schema.safeParse(obj);
}
