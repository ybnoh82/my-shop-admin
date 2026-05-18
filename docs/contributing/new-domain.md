# 새 도메인 추가 절차

이 문서는 **AI 에이전트와 신규 개발자가 따라하기만 하면 도메인 풀스택 1개가 완성**되도록 설계됨. 가장 단순한 참고 예시: `src/domains/brands/`. 가장 복잡한 참고 예시(자식 컬렉션·트랜잭션·페이지네이션): `src/domains/products/`.

---

## 0. 사전 결정

작업 시작 전 다음을 결정해 둘 것:

- [ ] 도메인 이름 (영문 복수, kebab-case 가능 — 예: `orders`, `coupons`)
- [ ] 자식 컬렉션이 있는가? (예: products는 images/optionGroups/variants 가짐 → 트랜잭션 필요)
- [ ] 트리 구조인가? (예: categories — depth/path 비정규화 필요)
- [ ] 페이지네이션/필터가 필요한 list인가? (예: products — 필터 쿼리스트링 + `invalidateListByPrefix` 사용) → **있으면 contract 테스트에 필터/페이지 케이스 1~2개 추가** ([workflow.md#복잡한-read는-contract에-포함-절충-룰](./workflow.md#복잡한-read는-contract에-포함-절충-룰))
- [ ] **다른 도메인과의 협력이 필요한가?** 필요하면 `src/services/<usecase>.ts` 에 워크플로를 두고 mutations은 단일 도메인 룰만 유지 (자세한 분기 룰: [conventions.md#service-레이어-도메인-협력](./conventions.md#service-레이어-도메인-협력))
- [ ] 1차 스코프에서 제외할 항목 명시 (이미지 업로드, 권한 등)

복잡도가 높은 경우 시작 전 사용자에게 결정 사항 한두 줄 + 제외 스코프 짧게 보고 후 진행.

---

## 1. DB 스키마 추가

### 1-1. 테이블 정의

`src/lib/db/schema/<name>.ts`:

```ts
import { pgTable, text, uniqueIndex } from "drizzle-orm/pg-core";

import { activeFlags, id, timestamps } from "./_shared";

export const xs = pgTable(
  "xs",
  {
    id: id(),
    name: text().notNull(),
    slug: text().notNull(),
    // ... 도메인 필드
    ...activeFlags,    // isActive, sortOrder
    ...timestamps,     // createdAt, updatedAt, deletedAt
  },
  (t) => [uniqueIndex("xs_slug_uniq").on(t.slug)],
);
```

자식 컬렉션이 있다면 같은 파일에 추가 + `relations()` 정의. (products 참고)

### 1-2. 스키마 인덱스 등록

`src/lib/db/schema/index.ts`에 한 줄 추가:

```ts
export * from "./<name>";
```

### 1-3. 마이그레이션

```bash
npm run db:generate     # drizzle/<번호>_<name>.sql 생성
# 생성된 SQL을 검토 (FK 방향, 인덱스, 데이터 손실 위험 등)
npm run db:migrate
```

---

## 2. 도메인 코드 5개 파일

`src/domains/<name>/` 디렉토리 생성 후 5개 파일을 모두 작성.

### 2-1. `schema.ts` (zod)

```ts
import { z } from "@/lib/zod";

// 폼/요청 입력 (input == output 유지)
export const xInputSchema = z.object({
  name: z.string().trim().min(1, "이름을 입력해주세요.").max(100, "..."),
  slug: z
    .string()
    .trim()
    .min(1)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "영소문자/숫자/하이픈만 사용해주세요."),
  isActive: z.boolean(),
  sortOrder: z.number().int().min(0).max(99999),
});
export type XInput = z.infer<typeof xInputSchema>;

// 응답 (drizzle row → API 응답 형태)
export const xSchema = z.object({
  id: z.string(),
  name: z.string(),
  slug: z.string(),
  isActive: z.boolean(),
  sortOrder: z.number(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type X = z.infer<typeof xSchema>;

// 필요시: input → DB persistence 매핑
export function toXPersistence(input: XInput) {
  return {
    name: input.name,
    slug: input.slug,
    isActive: input.isActive,
    sortOrder: input.sortOrder,
  };
}
```

`z`는 반드시 `@/lib/zod`에서 import. 컨벤션은 [conventions.md](./conventions.md#zod) 참조.

### 2-2. `queries.ts` (읽기)

```ts
import { and, asc, eq, isNull } from "drizzle-orm";

import { db } from "@/lib/db";
import { xs } from "@/lib/db/schema";

import { toIso } from "../_shared/mappers";
import type { X } from "./schema";

export type XRow = typeof xs.$inferSelect;

export function toX(row: XRow): X {
  return {
    id: row.id,
    name: row.name,
    // ... 응답 타입의 모든 필드를 명시
    createdAt: toIso(row.createdAt),
    updatedAt: toIso(row.updatedAt),
    // deletedAt 의도적으로 제외
  };
}

export async function listXs(): Promise<X[]> {
  const rows = await db
    .select()
    .from(xs)
    .where(isNull(xs.deletedAt))
    .orderBy(asc(xs.sortOrder), asc(xs.name));
  return rows.map(toX);
}

export async function getXById(id: string): Promise<X | null> {
  const rows = await db
    .select()
    .from(xs)
    .where(and(eq(xs.id, id), isNull(xs.deletedAt)))
    .limit(1);
  return rows[0] ? toX(rows[0]) : null;
}

export async function findXBySlug(slug: string, excludeId?: string) {
  const rows = await db
    .select({ id: xs.id })
    .from(xs)
    .where(and(eq(xs.slug, slug), isNull(xs.deletedAt)))
    .limit(1);
  const found = rows[0];
  if (!found) return null;
  if (excludeId && found.id === excludeId) return null;
  return found;
}
```

**필수**:
- 모든 where 절에 `isNull(<table>.deletedAt)`
- 페이지네이션이 있다면 `limit/offset` + 별도 `count(*)::int` 쿼리
- **raw drizzle row 직접 반환 금지** — 반드시 `toX(row)` 매핑 함수를 거친다. 자세한 룰: [conventions.md#도메인-매핑-함수-queries--응답-타입](./conventions.md#도메인-매핑-함수-queries--응답-타입)
- numeric/timestamp 변환은 `src/domains/_shared/mappers.ts` 헬퍼만 사용 (`Number()` / `toFixed()` / `toISOString()` 직접 호출 금지)

### 2-3. `mutations.ts` (쓰기)

```ts
import { and, eq, isNull } from "drizzle-orm";

import { db } from "@/lib/db";
import { xs } from "@/lib/db/schema";
import { DomainError } from "@/lib/errors";

import { findXBySlug } from "./queries";
import { type XInput, toXPersistence } from "./schema";

export async function createX(input: XInput) {
  if (await findXBySlug(input.slug)) {
    throw new DomainError(409, "duplicate_slug", "이미 사용 중인 슬러그입니다.");
  }
  const [row] = await db.insert(xs).values(toXPersistence(input)).returning();
  return row;
}

export async function updateX(id: string, input: XInput) {
  if (await findXBySlug(input.slug, id)) {
    throw new DomainError(409, "duplicate_slug", "이미 사용 중인 슬러그입니다.");
  }
  const [row] = await db
    .update(xs)
    .set(toXPersistence(input))
    .where(and(eq(xs.id, id), isNull(xs.deletedAt)))
    .returning();
  if (!row) throw new DomainError(404, "not_found", "찾을 수 없습니다.");
  return row;
}

export async function softDeleteX(id: string) {
  const [row] = await db
    .update(xs)
    .set({ deletedAt: new Date() })
    .where(and(eq(xs.id, id), isNull(xs.deletedAt)))
    .returning({ id: xs.id });
  if (!row) throw new DomainError(404, "not_found", "찾을 수 없습니다.");
}
```

**자식 컬렉션이 있는 경우**: products 참고. `db.transaction(async tx => {...})`로 묶고 `clearChildren` + `writeChildren` 패턴 사용 (수정 시 자식은 통째 교체 = 기본 정책. 자식 ID 보존 정책은 사용자와 별도 결정).

### 2-4. `openapi.ts`

```ts
import { registry, z } from "@/lib/openapi/registry";

import { xInputSchema, xSchema } from "./schema";

const XSchema = registry.register("X", xSchema);
const XInputSchema = registry.register("XInput", xInputSchema);

// 첫 도메인이 아니면 Error 스키마는 재사용
const errorRef = { $ref: "#/components/schemas/Error" } as const;
const jsonOk = <T extends z.ZodTypeAny>(schema: T) => ({
  "application/json": { schema: z.object({ data: schema }) },
});
const jsonErr = { "application/json": { schema: errorRef } };

registry.registerPath({
  method: "get",
  path: "/api/x",
  tags: ["X"],
  summary: "X 목록 조회",
  responses: {
    200: { description: "OK", content: jsonOk(z.array(XSchema)) },
  },
});

registry.registerPath({
  method: "post",
  path: "/api/x",
  tags: ["X"],
  summary: "X 등록",
  request: {
    body: { content: { "application/json": { schema: XInputSchema } } },
  },
  responses: {
    201: { description: "Created", content: jsonOk(XSchema) },
    400: { description: "Validation Error", content: jsonErr },
    409: { description: "Conflict (duplicate slug)", content: jsonErr },
  },
});

registry.registerPath({
  method: "get",
  path: "/api/x/{id}",
  tags: ["X"],
  summary: "X 단건 조회",
  request: { params: z.object({ id: z.string() }) },
  responses: {
    200: { description: "OK", content: jsonOk(XSchema) },
    404: { description: "Not Found", content: jsonErr },
  },
});

registry.registerPath({
  method: "patch",
  path: "/api/x/{id}",
  tags: ["X"],
  summary: "X 수정",
  request: {
    params: z.object({ id: z.string() }),
    body: { content: { "application/json": { schema: XInputSchema } } },
  },
  responses: {
    200: { description: "OK", content: jsonOk(XSchema) },
    400: { description: "Validation Error", content: jsonErr },
    404: { description: "Not Found", content: jsonErr },
    409: { description: "Conflict", content: jsonErr },
  },
});

registry.registerPath({
  method: "delete",
  path: "/api/x/{id}",
  tags: ["X"],
  summary: "X 삭제 (소프트)",
  request: { params: z.object({ id: z.string() }) },
  responses: {
    204: { description: "No Content" },
    404: { description: "Not Found", content: jsonErr },
  },
});
```

### 2-5. `client.ts` (클라이언트 호출 헬퍼)

```ts
import { mutate } from "swr";

import { apiSend } from "@/lib/api/fetcher";

import type { X, XInput } from "./schema";

export const xKeys = {
  list: "/api/x",
  detail: (id: string) => `/api/x/${id}`,
};

export const createX = (input: XInput) =>
  apiSend<X>(xKeys.list, "POST", input);

export const updateX = (id: string, input: XInput) =>
  apiSend<X>(xKeys.detail(id), "PATCH", input);

export const deleteX = (id: string) =>
  apiSend<null>(xKeys.detail(id), "DELETE");

export async function invalidateX(opts: { detail?: string } = {}) {
  await mutate(xKeys.list);
  if (opts.detail) await mutate(xKeys.detail(opts.detail));
}
```

필터 쿼리스트링이 있는 list라면 `listPrefix`와 `invalidateListByPrefix`를 사용한다. 자세한 패턴: [conventions.md#swr-캐시-키--무효화](./conventions.md#swr-캐시-키--무효화).

---

## 3. API Route Handler

### 3-1. `src/app/api/<name>/route.ts`

```ts
import type { NextRequest } from "next/server";

import { createX } from "@/domains/x/mutations";
import { listXs } from "@/domains/x/queries";
import { xInputSchema } from "@/domains/x/schema";
import { badRequestFromZod, fail, ok } from "@/lib/api/response";
import { DomainError } from "@/lib/errors";

export async function GET() {
  const rows = await listXs();
  return ok(rows);
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = xInputSchema.safeParse(body);
  if (!parsed.success) return badRequestFromZod(parsed.error);

  try {
    const row = await createX(parsed.data);
    return ok(row, { status: 201 });
  } catch (e) {
    if (e instanceof DomainError) return fail(e.status, e.code, e.message);
    throw e;
  }
}
```

**필터/페이지가 있는 list** (예: products) — `parseQuery` 헬퍼 사용:

```ts
import { parseQuery } from "@/lib/api/parseQuery";

export async function GET(req: NextRequest) {
  const parsed = parseQuery(req.nextUrl.searchParams, xListQuerySchema);
  if (!parsed.success) return badRequestFromZod(parsed.error);
  const result = await listXs(parsed.data);
  return ok(result);
}
```

이 때 `xListQuerySchema`의 숫자 필드는 `z.coerce.number()`로 정의한다 (URLSearchParams가 모두 string이라 coerce가 필요). 자세한 룰: [conventions.md#쿼리-파싱-parsequery](./conventions.md#쿼리-파싱-parsequery)

### 3-2. `src/app/api/<name>/[id]/route.ts`

```ts
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

import { softDeleteX, updateX } from "@/domains/x/mutations";
import { getXById } from "@/domains/x/queries";
import { xInputSchema } from "@/domains/x/schema";
import { badRequestFromZod, fail, notFound, ok } from "@/lib/api/response";
import { DomainError } from "@/lib/errors";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: Ctx) {
  const { id } = await params;
  const row = await getXById(id);
  if (!row) return notFound("찾을 수 없습니다.");
  return ok(row);
}

export async function PATCH(req: NextRequest, { params }: Ctx) {
  const { id } = await params;
  const body = await req.json().catch(() => null);
  const parsed = xInputSchema.safeParse(body);
  if (!parsed.success) return badRequestFromZod(parsed.error);

  try {
    const row = await updateX(id, parsed.data);
    return ok(row);
  } catch (e) {
    if (e instanceof DomainError) return fail(e.status, e.code, e.message);
    throw e;
  }
}

export async function DELETE(_req: NextRequest, { params }: Ctx) {
  const { id } = await params;
  try {
    await softDeleteX(id);
    return new NextResponse(null, { status: 204 });
  } catch (e) {
    if (e instanceof DomainError) return fail(e.status, e.code, e.message);
    throw e;
  }
}
```

**금지**: API Route에서 `@/lib/db` 또는 `drizzle-orm` 직접 import. 도메인 함수만 호출.

---

## 4. OpenAPI 등록

`src/lib/openapi/routes.ts`에 한 줄 추가:

```ts
import "@/domains/<name>/openapi";
```

이 한 줄을 잊으면 `/api/docs/ui`에 새 도메인이 안 나옴.

---

## 5. 어드민 UI

### 5-1. 디렉토리 구조

```
src/app/(admin)/<name>/
├── page.tsx                          # 목록
├── new/page.tsx                      # 등록
├── [id]/edit/page.tsx                # 수정
└── _components/
    ├── x-form.tsx                    # RHF + zodResolver
    └── delete-x-button.tsx           # AlertDialog 패턴
```

### 5-2. 표준 구조

- 목록 페이지: `useSWR(xKeys.list)` → Skeleton / Empty / Error 분기 → Table + DeleteButton
- **필터/페이지가 있는 목록은 `useQueryStates`(nuqs)로 URL 동기화** — 패턴: [conventions.md#url-상태-동기화-nuqs](./conventions.md#url-상태-동기화-nuqs)
- 등록 페이지: `<XForm mode="create" defaultValues={...} />`
- 수정 페이지: `useSWR(xKeys.detail(id))` → Skeleton → `<XForm mode="edit" xId={data.id} defaultValues={...} />`
- 폼: `useForm({ resolver: zodResolver(xInputSchema), defaultValues, mode: "onChange" })` + `Controller`
- 제출/삭제 후 `await invalidateX(mode === "edit" ? { detail: id } : {})` + toast + `router.push("/x")` (`mutate` 직접 import 금지)

상세 패턴은 [conventions.md#react-hook-form-폼-패턴](./conventions.md#react-hook-form-폼-패턴) 참조.

### 5-3. 사이드바 메뉴 등록

`src/components/sidebar/app-sidebar.tsx` 의 `navMain.카탈로그.items` (또는 적절한 그룹)에 추가:

```ts
{ title: "Xs", url: "/x" },
```

---

## 6. 검증 (작업 완료 전)

### 6-1. 정적 검증 + 자동화 테스트

```bash
npm run typecheck
npm run lint
npm run format
npm run test
```

모두 0 errors. warning도 처리 (필요시 `// biome-ignore` 명시).

새 도메인에는 다음 테스트도 함께 추가:
- `src/domains/<name>/mutations.test.ts` — `mutations` 함수마다 happy + edge 1개
- `tests/contract/<name>.test.ts` — CRUD 흐름 1개 + 주요 에러 응답 2~3개

자세한 룰: [workflow.md#자동화-테스트](./workflow.md#자동화-테스트)

### 6-2. 시나리오 검증

수동 또는 playwright로 최소 다음을 모두 확인:

1. 등록 happy path
2. 수정 happy path
3. 삭제 happy path
4. 검증 에러 (필수값 누락, 슬러그 중복 등)
5. 비어 있는 상태(`empty`) 표시
6. 로딩 상태(`Skeleton`) 표시
7. 에러 상태(목록 fetch 실패 시) 표시
8. `/api/docs/ui`에 새 도메인 5개 엔드포인트(또는 그 이상) 표시

---

## 7. 최종 체크리스트

- [ ] `src/lib/db/schema/<name>.ts` + `index.ts` export
- [ ] `npm run db:generate && db:migrate` 완료, SQL 검토
- [ ] `src/domains/<name>/{schema,queries,mutations,openapi,client}.ts` 5개 작성
- [ ] `src/app/api/<name>/route.ts` + `[id]/route.ts`
- [ ] `src/lib/openapi/routes.ts` 에 도메인 openapi import 한 줄 추가
- [ ] `src/app/(admin)/<name>/` 페이지 3개 + `_components/` 2개
- [ ] `app-sidebar.tsx` 메뉴 추가
- [ ] `src/domains/<name>/mutations.test.ts` (mutations 함수마다 happy + edge 1개)
- [ ] `tests/contract/<name>.test.ts` (CRUD 흐름 + 주요 에러 응답)
- [ ] `npm run typecheck` 0 errors
- [ ] `npm run lint` 0 errors
- [ ] `npm run format` 적용
- [ ] `npm run test` 모두 통과
- [ ] 시나리오 8개 모두 통과
- [ ] 커밋 메시지: `feat(<name>): <name> 도메인 풀스택 (...)` 형식
