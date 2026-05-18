# 코드 컨벤션

## API 응답

```
성공: { data: T }                    (204 No Content는 body 없음)
실패: { error: { code, message, fieldErrors?: Record<string, string[]> } }
```

표준 헬퍼 (`src/lib/api/response.ts`):

| 헬퍼 | 용도 |
| --- | --- |
| `ok(data, { status? })` | 성공 (기본 200, 생성 시 201 지정) |
| `fail(status, code, message, fieldErrors?)` | 일반 실패 |
| `notFound(message?)` | 404 + `code: "not_found"` |
| `conflict(message, code?)` | 409 + `code: "conflict"` (또는 지정) |
| `badRequestFromZod(error)` | zod 에러 → 400 + `code: "validation_error"` + `fieldErrors` 자동 변환 |

### Route Handler 표준 형태

```ts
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

DELETE는 `return new NextResponse(null, { status: 204 })`.

### 쿼리 파싱 (`parseQuery`)

필터/페이지가 있는 list GET은 `parseQuery(sp, schema)`로 통일한다 (`src/lib/api/parseQuery.ts`). `sp.get(...)`를 손으로 조립하지 않는다.

```ts
import { parseQuery } from "@/lib/api/parseQuery";

export async function GET(req: NextRequest) {
  const parsed = parseQuery(req.nextUrl.searchParams, xListQuerySchema);
  if (!parsed.success) return badRequestFromZod(parsed.error);
  const result = await listXs(parsed.data);
  return ok(result);
}
```

**스키마 작성 룰** (URLSearchParams는 모든 값이 string이라 zod 4 coerce가 필요):

| 필드 타입 | schema 표기 |
| --- | --- |
| string | `z.string().optional()` 또는 enum |
| number | `z.coerce.number().int().min(1).default(1)` |
| boolean | `z.coerce.boolean()` |

빈 문자열(`?page=`)은 `parseQuery`가 absent로 취급해서 `default()`가 정상 동작한다. 같은 키 중복(`?tag=a&tag=b`)은 현재 미지원 — 필요해지면 헬퍼를 확장한다.

---

## DomainError

비즈니스 룰 위반은 `mutations` 함수 안에서 throw:

```ts
import { DomainError } from "@/lib/errors";

throw new DomainError(409, "duplicate_slug", "이미 사용 중인 슬러그입니다.");
```

Route Handler가 자동으로 `fail(status, code, message)`로 매핑.

### 표준 code 목록

| code | status | 의미 |
| --- | --- | --- |
| `validation_error` | 400 | zod 검증 실패 (자동 매핑) |
| `invalid_parent` | 400 | 부모 자원 없거나 부적합 |
| `invalid_category` | 400 | 존재하지 않는 카테고리 참조 |
| `has_children` | 400 | 자식이 있어 삭제 불가 |
| `not_found` | 404 | 자원 없음 |
| `duplicate_slug` | 409 | 유일성 충돌 |
| `conflict` | 409 | 일반 충돌 |

새 code를 추가할 때는 snake_case, 짧고 안정적인 키워드. 메시지는 한국어, 사용자에게 직접 보일 수 있도록.

---

## zod

### 단일 진입점

**모든 schema 파일은 `@/lib/zod` 에서만 z를 import**:

```ts
import { z } from "@/lib/zod"; // ✅
import { z } from "zod";       // ❌
```

이유:
- `@/lib/zod`가 `extendZodWithOpenApi`를 적용한 z를 단일하게 export
- 직접 `zod` import 시 Turbopack의 server/client 빌드 분리에서 prototype 확장이 어긋날 수 있음
- 모든 도메인이 동일 z 인스턴스를 공유해야 OpenAPI 등록이 일관

### input == output 유지

zod 4의 `.transform()` / `.default()` 는 input/output 타입이 달라져 RHF + zodResolver와 충돌. 폼 스키마는 input == output 유지하고, 영속화 직전 별도 매핑 함수에서 변환.

예: `src/domains/brands/schema.ts`

```ts
export const brandInputSchema = z.object({
  logoUrl: z.union([z.url(), z.literal("")]),
  // ...
});

export function toBrandPersistence(input: BrandInput) {
  return {
    logoUrl: input.logoUrl ? input.logoUrl : null,
    // ...
  };
}
```

폼은 input 그대로 받고, mutations에서 `toBrandPersistence`로 변환 후 저장.

### superRefine 사용 시점

여러 필드에 걸친 도메인 룰은 `.superRefine(...)`로:

- 예: products에서 썸네일 ≤ 1, variants 옵션값 검증, SKU 폼-스코프 중복 검증
- 클라/서버 동일 스키마로 양쪽에서 강제됨

---

## numeric / timestamp 매핑

drizzle 동작 특성상 손으로 매핑이 필요한 곳이 있다. **모든 변환은 `src/domains/_shared/mappers.ts`의 헬퍼만 사용**한다. `Number()` / `toFixed()` / `toISOString()` 을 도메인 코드에서 직접 호출하지 않는다 — 누락 위험이 크고 도메인마다 변형이 생기기 쉽다.

| 헬퍼 | 방향 | 용도 |
| --- | --- | --- |
| `toMoney(v: string)` | DB → API | numeric(NOT NULL) → number |
| `toMoneyMaybe(v: string \| null)` | DB → API | numeric(nullable) → number \| null |
| `fromMoney(v: number)` | API → DB | number → drizzle numeric 입력 string |
| `toIso(d: Date)` | DB → API | timestamp(NOT NULL) → ISO 문자열 |
| `toIsoMaybe(d: Date \| null)` | DB → API | timestamp(nullable) → string \| null |

### numeric 컬럼

drizzle `numeric(precision, scale)`은 정밀도 보존을 위해 string으로 반환.

```ts
// queries.ts (응답)
basePrice: toMoney(row.basePrice),

// mutations.ts (저장)
basePrice: fromMoney(input.basePrice),
```

### timestamp 컬럼

drizzle `timestamp({ withTimezone: true })`는 `Date` 반환. 응답 스키마는 `z.string()`.

```ts
createdAt: toIso(row.createdAt),
updatedAt: toIso(row.updatedAt),
```

---

## 도메인 매핑 함수 (queries → 응답 타입)

**모든 queries/mutations는 raw drizzle row를 직접 반환하지 않는다.** 각 도메인은 row → 응답 타입 매핑 함수 `toX(row): X`를 `queries.ts`에 두고, 모든 반환 경로가 그 함수를 거치게 한다.

### 이유

- raw row 반환 시 `deletedAt` 같은 내부 컬럼이 응답에 노출됨
- DB 컬럼 추가 시 매핑이 어디서 빠졌는지 한 곳에서 보기 어려움
- 도메인마다 변환 방식이 다르게 자라기 쉬움

### 표준 형태

```ts
// domains/brands/queries.ts
import type { brands } from "@/lib/db/schema";
import { toIso } from "../_shared/mappers";
import type { Brand } from "./schema";

export type BrandRow = typeof brands.$inferSelect;

export function toBrand(row: BrandRow): Brand {
  return {
    id: row.id,
    name: row.name,
    // ... 응답 타입의 모든 필드를 명시
    createdAt: toIso(row.createdAt),
    updatedAt: toIso(row.updatedAt),
    // deletedAt 의도적으로 제외
  };
}

export async function listBrands(): Promise<Brand[]> {
  const rows = await db.select().from(brands).where(isNull(brands.deletedAt));
  return rows.map(toBrand);
}
```

`mutations.ts`도 동일하게 사용:

```ts
import { toBrand } from "./queries";

export async function createBrand(input: BrandInput): Promise<Brand> {
  const [row] = await db.insert(brands).values(...).returning();
  return toBrand(row);  // raw row 그대로 반환 금지
}
```

### join/sql 컬럼이 섞인 list

`db.select({...})`로 컬럼을 선택하는 list는 row 모양이 `$inferSelect`와 다르므로 별도 타입을 구성한다:

```ts
type ProductListRow = Pick<
  typeof products.$inferSelect,
  "id" | "name" | "basePrice" | "createdAt" | "updatedAt"
> & {
  brandName: string | null;
  thumbnailUrl: string | null;  // sql 서브쿼리
};

function toProductListItem(r: ProductListRow): ProductListItem { ... }
```

### detail이 children join을 포함하는 경우

products의 `getProductDetail`처럼 children(images/optionGroups/variants 등)을 with-relation으로 들고 오고 정렬·재구성이 섞이는 경우, **매핑 함수로 빼지 말고 inline 매핑을 유지**한다. 함수로 빼면 children 변환 로직이 한 단계 더 멀어져 가독성이 떨어진다. 이 예외는 명시적으로 둔다.

---

## Soft delete

- 삭제: `deletedAt` 컬럼에 `new Date()` 세팅. **hard delete 금지**
- 모든 read/update where 절에 `isNull(<table>.deletedAt)` 추가
- 자식이 있는 부모 삭제 시 거부 정책: `hasActiveChildren` 같은 검증 함수로 사전 차단 + `DomainError(400, "has_children", ...)`

---

## Service 레이어 (도메인 협력)

여러 도메인이 함께 변경되는 워크플로(예: "주문 결제 → 재고 차감 → 포인트 적립 → 알림")는 `src/services/<usecase>.ts` 에 둔다.

### 분기 룰

| 상황 | 위치 |
| --- | --- |
| 단일 도메인 안에서 닫히는 룰 | `src/domains/<x>/mutations.ts` |
| 여러 도메인이 같이 변경 / 외부 시스템 호출 / audit 기록 필요 | `src/services/<usecase>.ts` |

판단 어려우면 mutations에서 시작 → 다른 도메인 import가 필요해지면 services로 이동.

### 트랜잭션 시작

services 함수는 진입점에서 `runInTransaction`으로 트랜잭션을 시작하고, 도메인 mutations에 `tx`를 인자로 넘긴다. 사용 예시 코드는 `src/services/_shared/tx.ts` 참고.

```ts
import { runInTransaction } from "@/services/_shared/tx";
import { recordAudit } from "@/services/_shared/audit";

export async function placeOrder(input, ctx) {
  return runInTransaction(async (tx) => {
    const order = await createOrder(tx, input);
    await decrementStock(tx, input.items);
    await recordAudit(tx, {
      entity: "orders",
      entityId: order.id,
      action: "create",
      before: null,
      after: order,
      userId: ctx.userId,
    });
    return order;
  });
}
```

### 룰

- **API Route는 mutations 또는 services 중 하나만 호출** (둘 다 호출 금지 — 트랜잭션 경계가 무너짐)
- **감사 로그(`recordAudit`)는 services에서만 호출** — `mutations`에서 직접 호출 금지
- mutations이 services에서 호출되는 경우의 시그니처(예: `tx` 인자 받기, ctx 인자 받기)는 **첫 services 함수 작성 시 결정** → 그 때 이 문서를 갱신
- 외부 시스템 호출(메시지큐 / 알림 / 결제 등)도 services에서. B5(outbox) 도입 시 통합

### 현재 상태

실제 services 함수는 아직 **0개**. 첫 사례는 다음 도메인(주문 등) 작업 시 자연스럽게 등장.
지금은 `src/services/_shared/`에 인프라(`tx.ts`, `audit.ts`) 자리만 만들어둠.

---

## SWR 캐시 키 + 무효화

### Keys 컨벤션 (`domains/<x>/client.ts`)

```ts
export const xKeys = {
  list: "/api/x",
  detail: (id: string) => `/api/x/${id}`,
};
```

쿼리 파라미터가 있는 list:

```ts
export const xKeys = {
  list: (q: Partial<XListQuery> = {}) => {
    const params = new URLSearchParams();
    if (q.q) params.set("q", q.q);
    // ...
    const qs = params.toString();
    return qs ? `/api/x?${qs}` : "/api/x";
  },
  listPrefix: "/api/x",
  detail: (id: string) => `/api/x/${id}`,
};
```

### 무효화 헬퍼

UI에서 `mutate`를 직접 호출하지 않는다. 각 도메인 `client.ts`가 자신을 어떻게 무효화하는지 `invalidateX(opts)` 함수로 캡슐화하고, UI는 그것만 호출한다.

```ts
// 호출부 (form / delete 버튼)
await invalidateBrands();                    // 생성/삭제 후 — list만
await invalidateBrands({ detail: id });      // 수정 후 — list + detail
```

도메인별 구현:

```ts
// 단순 list (필터 없음) — brands / categories
export async function invalidateBrands(opts: { detail?: string } = {}) {
  await mutate(brandKeys.list);
  if (opts.detail) await mutate(brandKeys.detail(opts.detail));
}

// 필터 있는 list — products
export async function invalidateProducts(opts: { detail?: string } = {}) {
  await invalidateListByPrefix(productKeys.listPrefix);
  if (opts.detail) await mutate(productKeys.detail(opts.detail));
}
```

`invalidateListByPrefix`(`src/lib/api/cache.ts`)는 `prefix` 자체와 `prefix?...` 만 매칭한다. detail 키(`prefix/<id>`)는 매칭하지 않으므로 detail 캐시를 부수효과로 날리지 않는다.

### 룰

- **UI에서 `import { mutate } from "swr"` 금지** — 도메인의 `invalidateX(opts)`만 사용
- 단순 list 도메인은 `mutate(keys.list)` 직접 호출로 구성
- 필터 있는 list 도메인은 `invalidateListByPrefix(keys.listPrefix)` 사용
- 시그니처는 `(opts: { detail?: string } = {})`로 통일 — `detail`이 있으면 detail 캐시도 같이 무효화

---

## URL 상태 동기화 (nuqs)

목록 페이지의 **필터/페이지네이션은 URL 쿼리스트링에 동기화**한다. `useState`로 가지면 새로고침/북마크/공유 시 사라져서 운영 편의성이 떨어진다.

### 기본 규칙

- 라이브러리: [`nuqs`](https://nuqs.dev) (Next.js App Router 어댑터)
- `src/app/layout.tsx`에 `<NuqsAdapter>` 한 번만 설치 (이미 적용됨)
- 목록 페이지의 **필터 / 정렬 / 페이지번호**는 `useQueryStates`로 묶어서 관리
- 상세/등록/수정 페이지처럼 공유 불필요한 ephemeral UI 상태는 `useState` 그대로

### 표준 형태 (products 페이지 기준)

```tsx
import {
  parseAsInteger,
  parseAsString,
  parseAsStringEnum,
  useQueryStates,
} from "nuqs";

const productStatusValues: ProductStatus[] = ["draft", "active", "inactive"];

const [filters, setFilters] = useQueryStates(
  {
    q: parseAsString.withDefault(""),
    status: parseAsStringEnum<ProductStatus>(productStatusValues),
    brandId: parseAsString,
    page: parseAsInteger.withDefault(1),
  },
  { history: "push", clearOnDefault: true },
);
const { q, status, brandId, page } = filters;
```

### 룰

- **`history: "push"`** — 필터 변경이 히스토리에 쌓여 뒤로가기로 이전 필터 복원 가능
- **`clearOnDefault: true`** — 기본값(`""`, `1` 등)은 URL에서 자동 제거 → `/products?page=1` 같은 잡음 방지
- **enum 값**은 `parseAsStringEnum<EnumType>(values)` — 도메인 schema의 union 타입과 같이 사용. 잘못된 값은 자동으로 null
- **"전체"/"미선택"은 `null`로 표현** — UI에서 sentinel(`__all__`)을 쓰더라도 nuqs에 넘길 땐 `null`로
- 검색어 input은 별도 `useState`로 입력 버퍼만 두고 **제출(폼 submit/Enter)** 시 `setFilters({ q: ..., page: 1 })`로 URL에 commit — 매 키 입력마다 URL을 갱신하면 히스토리가 더러워짐
- 필터를 바꿀 때는 항상 **`page: 1`로 리셋**

### SWR 키와의 연결

`useQueryStates`의 값을 그대로 `productKeys.list({ ... })`에 넘긴다. URL → state → SWR key가 단방향으로 흐르므로, 같은 URL이면 동일 캐시.

### 다른 도메인으로 확장

필터/페이지가 추가되는 새 목록 페이지는 위 패턴을 그대로 따른다. 별도 page-level 헬퍼는 만들지 않는다 (도메인마다 필터 형상이 달라 추상화 비용 > 이득).

---

## react-hook-form 폼 패턴

### useForm 표준

```ts
const form = useForm<XInput>({
  resolver: zodResolver(xInputSchema),
  defaultValues,
  mode: "onChange",
});
```

- **`Controller`만 사용** — `register`는 안 씀 (shadcn Field와의 호환성 + 일관성)
- `FormProvider`는 폼이 여러 섹션으로 쪼개진 경우만 사용 (products `ProductForm`)

### 숫자 인풋 공통 패턴

```tsx
<Controller
  name="sortOrder"
  control={form.control}
  render={({ field, fieldState }) => (
    <Field data-invalid={fieldState.invalid}>
      <FieldLabel htmlFor={field.name}>정렬 순서</FieldLabel>
      <Input
        id={field.name}
        name={field.name}
        ref={field.ref}
        onBlur={field.onBlur}
        value={Number.isFinite(field.value) ? field.value : ""}
        onChange={(e) => {
          const v = e.target.valueAsNumber;
          field.onChange(Number.isNaN(v) ? 0 : v);
        }}
        type="number"
        inputMode="numeric"
        aria-invalid={fieldState.invalid}
      />
      {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
    </Field>
  )}
/>
```

### 제출 후 에러 처리

```ts
const onSubmit = form.handleSubmit((values) => {
  startTransition(async () => {
    try {
      if (mode === "create") await createX(values);
      else await updateX(id, values);
    } catch (e) {
      toast.error(
        e instanceof ApiClientError ? e.message : "요청 중 오류가 발생했습니다.",
      );
      return;
    }
    await invalidateX(mode === "edit" ? { detail: id } : {});
    toast.success(mode === "create" ? "등록했습니다." : "수정했습니다.");
    router.push("/x");
  });
});
```

---

## 삭제 다이얼로그

리스트 행 마지막 셀에:

```tsx
<DeleteXButton id={x.id} name={x.name} />
```

`_components/delete-x-button.tsx` 표준 형태:
- `AlertDialog` + `AlertDialogTrigger` (휴지통 아이콘 ghost Button)
- `useTransition`으로 pending 표시
- 확인 시 `deleteX(id)` 호출 → 실패 toast / 성공 toast + `invalidateX()`
- 다이얼로그 메시지는 사용자가 무엇이 어떻게 삭제되는지 명확히 알 수 있게

---

## UI 컴포넌트 / 스타일

- shadcn (`style: radix-nova`) 기반. `src/components/ui/` 에 raw 컴포넌트.
- 어드민 페이지는 동일한 구조 반복: 헤더(타이틀 + 등록 버튼) → 필터 → Table(또는 Form) → Pagination/AlertDialog
- 공통 셸 추출은 [B11](../architecture-roadmap.md) — 도메인 5개 도달 후 권장
- 다크 모드: `next-themes` `ThemeProvider`, 토글은 우측 하단 fixed
- 폰트: Pretendard (sans) / Gmarket (heading)
- 토스트: `sonner`

---

## import 정렬 (Biome 자동)

`biome.json` 의 `organizeImports`로 다음 순서 자동 적용:

```
1. react / react-dom
2. next / next/*
3. (blank)
4. node:*
5. (blank)
6. npm: 패키지 with protocol → 일반 패키지
7. (blank)
8. @/components/ui/*
9. (blank)
10. @/components/*
11. (blank)
12. @/* 외 별칭
13. (blank)
14. 상대경로
```

직접 정렬할 필요 없음 — `npm run lint:fix` 또는 `format`이 자동.

---

## Biome 룰 회피 시

- false positive로 보이는 경우만 `// biome-ignore <rule>: <reason>` 명시
- 이유는 한국어로 짧게 (예: `// biome-ignore lint/correctness/useExhaustiveDependencies: snapshot이 변경 감지 키`)
- 그냥 두지 말 것 — 룰을 끄거나 명시적으로 무시하거나
