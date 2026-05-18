# 아키텍처

## 한 줄 결정

**API Route + SWR + 도메인 격리** (`src/domains/`).
RSC + Server Action 대신 명시적으로 선택. 백엔드 분리 가능성을 처음부터 염두.

## 왜 (결정 근거)

1. **운영 어드민은 인터랙션/편의 기능이 많이 들어옴** — 다중 필터, 실시간 검색, optimistic UI, 드래그앤드롭 등 클라이언트 상태가 자주 필요. 어드민에서 RSC의 장점("단순 CRUD가 짧게 끝남")은 제한적이고, 결국 클라이언트 상태로 수렴함. SWR이 이런 워크로드에 적합.
2. **API 문서화** — OpenAPI 자동 생성으로 추후 백엔드 분리 시 명세 그대로 참고. RSC + Server Action은 API 명세 형성이 모호.
3. **백엔드 분리 가능성** — `src/domains/` 폴더만 떼면 NestJS 등으로 옮길 수 있도록 도메인 코드를 처음부터 격리.

> 재논의 가치는 [docs/architecture-roadmap.md](../architecture-roadmap.md)의 B15 항목에서 추적. 백엔드 분리 가능성이 사라지는 시점에만 재검토.

---

## 레이어 그림

```
┌─────────────────────────────────────────────────────────────┐
│  app/(admin)/<x>/page.tsx          UI                       │
│  app/(admin)/<x>/_components/      'use client' colocate    │
│       useSWR + react-hook-form                              │
└────────────────────────┬────────────────────────────────────┘
                         │ fetch (apiSend / useSWR)
                         ▼
┌─────────────────────────────────────────────────────────────┐
│  app/api/<x>/route.ts             HTTP I/O 만               │
│       safeParse → mutations/queries 호출 → ok/fail 매핑      │
└────────────────────────┬────────────────────────────────────┘
                         │ 직접 호출
                         ▼
┌─────────────────────────────────────────────────────────────┐
│  src/domains/<x>/queries.ts        읽기                     │
│  src/domains/<x>/mutations.ts      쓰기 + DomainError throw  │
│  src/domains/<x>/schema.ts         zod input/output         │
│  src/domains/<x>/openapi.ts        OpenAPI 등록             │
│  src/domains/<x>/client.ts         SWR keys + apiSend       │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│  src/lib/db (drizzle-orm + postgres-js)                     │
└─────────────────────────────────────────────────────────────┘
```

### 강제 규칙

- API Route(`app/api/**`)는 `@/lib/db`, `drizzle-orm`을 **직접 import 금지**
  - mutations/queries 함수만 호출
- 도메인 코드(`src/domains/**`)는 `next/*`을 **import 금지**
  - 백엔드 분리 가능성을 유지하기 위함
- 페이지 라우트(`src/app/(admin)/**`)는 도메인 코드를 **직접 호출 금지**
  - 반드시 API 라우트를 통해서 (SWR + apiSend)

위 규칙은 현재 사람이 지켜야 함. 자동 차단은 [B6](../architecture-roadmap.md) 항목으로 백로그에 있음.

---

## 디렉토리 구조

```
src/
├── app/
│   ├── (admin)/          # 어드민 UI 라우트 그룹
│   │   ├── <domain>/
│   │   │   ├── page.tsx              # 목록
│   │   │   ├── new/page.tsx          # 등록
│   │   │   ├── [id]/edit/page.tsx    # 수정
│   │   │   └── _components/          # 해당 라우트만 쓰는 컴포넌트
│   │   └── layout.tsx                # Sidebar + Header
│   ├── api/              # Route Handler — HTTP I/O만
│   │   ├── <domain>/
│   │   │   ├── route.ts              # GET (list), POST (create)
│   │   │   └── [id]/route.ts         # GET, PATCH, DELETE
│   │   └── docs/                     # OpenAPI JSON + Scalar UI
│   └── layout.tsx        # Provider 스택
├── domains/              # 도메인 격리 단위
│   └── <name>/
│       ├── schema.ts     # zod (input/output, 필요시 persistence 변환)
│       ├── queries.ts    # 읽기 (drizzle)
│       ├── mutations.ts  # 쓰기 (drizzle, DomainError throw)
│       ├── openapi.ts    # registry.register* + registerPath × 5
│       └── client.ts     # 클라이언트 호출 헬퍼 (keys + apiSend)
├── lib/
│   ├── api/
│   │   ├── fetcher.ts    # SWR fetcher + apiSend + ApiClientError
│   │   └── response.ts   # ok / fail / notFound / conflict / badRequestFromZod
│   ├── db/
│   │   ├── index.ts      # drizzle 인스턴스 (single connection pool)
│   │   └── schema/       # 테이블 정의 + relations
│   │       ├── _shared.ts  # id(), timestamps, activeFlags
│   │       ├── <domain>.ts
│   │       └── index.ts    # re-export all
│   ├── openapi/
│   │   ├── registry.ts   # OpenAPIRegistry 인스턴스 + z re-export
│   │   ├── generator.ts  # generateOpenApiDocument()
│   │   └── routes.ts     # side-effect aggregator (도메인별 openapi import)
│   ├── zod.ts            # extendZodWithOpenApi 적용된 단일 z
│   ├── errors.ts         # DomainError(status, code, message)
│   └── format.ts         # formatKRW 등
├── components/
│   ├── ui/               # shadcn 컴포넌트
│   ├── sidebar/          # AppSidebar / NavMain / SiteHeader
│   ├── dark-mode/        # ThemeProvider + Toggle
│   └── swr-provider.tsx
├── hooks/
└── fonts/
```

---

## 데이터베이스

- **PostgreSQL 16** (docker compose, `db:up` 으로 기동)
- **ORM**: drizzle-orm + postgres-js
  - `casing: "snake_case"` — TypeScript는 camelCase, DB는 snake_case 자동 변환
- **마이그레이션**: drizzle-kit `generate` + `migrate` (push 안 씀)
  - 작업 흐름: 스키마 변경 → `db:generate` → 생성된 SQL 검토 → `db:migrate`

### 공통 컬럼 (`src/lib/db/schema/_shared.ts`)

```ts
id()                 # cuid2 text PK
timestamps           # createdAt, updatedAt (withTimezone, defaultNow), deletedAt
activeFlags          # isActive (boolean, default true), sortOrder (int, default 0)
```

### Soft delete 규약

- **물리 삭제 금지** — `deletedAt` 컬럼에 `new Date()` 세팅
- 모든 read/update where 절에 `isNull(<table>.deletedAt)` 필수
- 이 규약을 지키지 않으면 삭제된 행이 다시 노출됨

### FK 정책 예시

- 부모 → 자식 (1:N) 보존 필요시: `set null` (예: products.brandId → brands.id)
- 부모 → 자식 (소유 관계): `cascade` (예: products → variants → variantOptions)
- 자기참조: `restrict` (사이클/오타 방지)

---

## OpenAPI 자동 문서화

### 파이프라인

```
domains/<x>/openapi.ts
  └─ registry.register(...) + registry.registerPath(...)
        ↓
lib/openapi/routes.ts   ← side-effect aggregator
  └─ import "@/domains/<x>/openapi"
        ↓
lib/openapi/generator.ts
  └─ OpenApiGeneratorV31 (registry.definitions)
        ↓
app/api/docs/route.ts      → /api/docs (JSON)
app/api/docs/ui/page.tsx   → /api/docs/ui (Scalar React UI)
```

### 새 도메인 등록

`src/lib/openapi/routes.ts`에 한 줄 추가:

```ts
import "@/domains/<name>/openapi";
```

이 한 줄을 잊으면 도메인이 문서에 안 나옴.

### Error 스키마 공유

- 첫 도메인(`brands`)이 `Error` 스키마를 register
- 이후 도메인은 `{ $ref: "#/components/schemas/Error" }` 로 재사용

---

## 외부 시스템

- 현재 외부 의존 없음 (단일 Postgres만)
- 추후 가능성:
  - 결제/배송 (orders 도메인)
  - 검색/색인 (Elasticsearch/Meilisearch)
  - 메시지 큐 (audit log outbox 패턴 등)
- 외부 시스템 도입 시 [docs/architecture-roadmap.md](../architecture-roadmap.md)의 B4 (service 레이어) / B5 (audit/outbox) 항목 우선 검토.
