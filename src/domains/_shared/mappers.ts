// drizzle row ⇄ API 응답/입력 변환 헬퍼.
// 도메인 queries/mutations에서 Number()/toFixed()/toISOString()을 직접 호출하지 말고 이걸 사용.

// numeric(precision, scale) — drizzle은 정밀도 보존을 위해 string으로 반환한다.
export const toMoney = (v: string) => Number(v);
export const toMoneyMaybe = (v: string | null) =>
  v == null ? null : Number(v);
export const fromMoney = (v: number) => v.toFixed(2);

// timestamp({ withTimezone: true }) — drizzle은 Date로 반환, API 응답은 z.string()(ISO).
export const toIso = (d: Date) => d.toISOString();
export const toIsoMaybe = (d: Date | null) => d?.toISOString() ?? null;
