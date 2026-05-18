# AGENTS.md

플랜닥스 차세대 어드민 (`my-shop-admin`) — **AI 에이전트 / 신규 개발자 진입점**.

이 파일과 `docs/contributing/` 만 보면 새 도메인 한 개를 5-파일 패턴으로 끝까지 만들 수 있어야 한다. 외부 메모리/사용자 컨텍스트에 의존하지 말 것.

---

## 0. 이 프로젝트는 일반적인 Next.js가 아니다

- **Next.js 16** (Turbopack, React Compiler)
- 일부 API/관습이 기존 Next.js 13~15와 다름 (예: route handler의 `params: Promise<{...}>`)
- 새 코드를 작성하기 전에 `node_modules/next/dist/docs/` 를 확인할 것
- deprecation 경고는 무시하지 말고 즉시 반영

---

## 1. 스택 한눈에

- **프론트**: Next.js 16, React 19, Tailwind 4, shadcn (`style: radix-nova`), react-hook-form 7, zod 4, SWR 2
- **백엔드**: Next.js Route Handler (`app/api/*/route.ts`), Drizzle ORM, PostgreSQL 16 (docker compose)
- **API 문서**: `@asteasolutions/zod-to-openapi` v8 + `@scalar/api-reference-react` → `/api/docs`, `/api/docs/ui`
- **린트/포맷**: Biome 2.2 (next/react 도메인 룰)

자세한 결정 이유: [docs/contributing/architecture.md](docs/contributing/architecture.md)

---

## 2. 5분 안에 알아야 할 핵심 룰

### 룰 1 — 새 도메인 추가는 5-파일 패턴

```
src/domains/<name>/
├── schema.ts      # zod input/output (@/lib/zod 만 사용)
├── queries.ts     # 읽기 (drizzle, isNull(deletedAt) 필수)
├── mutations.ts   # 쓰기 (DomainError throw)
├── openapi.ts     # registry.register + registerPath × 5
└── client.ts      # SWR keys + apiSend
```

전체 절차: [docs/contributing/new-domain.md](docs/contributing/new-domain.md)

### 룰 2 — 레이어 격리 강제

```
app/(admin) → fetch → app/api → 직접 호출 → domains/<x> → drizzle
```

- API Route(`app/api/**`)는 `@/lib/db`, `drizzle-orm` **직접 import 금지** — 도메인 함수만 호출
- 도메인 코드(`src/domains/**`)는 `next/*` **import 금지** — 백엔드 분리 가능성 유지
- 페이지(`src/app/(admin)/**`)는 도메인 코드 **직접 호출 금지** — API를 통해서만

### 룰 3 — API 응답 규약

- 성공: `{ data: T }` (204는 body 없음)
- 실패: `{ error: { code, message, fieldErrors? } }`
- 도메인 룰 위반은 `mutations`에서 `throw new DomainError(status, code, message)`
- Route Handler가 catch해서 `fail(status, code, message)`로 매핑

상세: [docs/contributing/conventions.md](docs/contributing/conventions.md#api-응답)

### 룰 4 — zod는 `@/lib/zod`에서만 import

```ts
import { z } from "@/lib/zod"; // ✅
import { z } from "zod";       // ❌
```

이유: `@/lib/zod`가 `extendZodWithOpenApi`를 적용한 z를 단일 export. 직접 `zod` import 시 Turbopack의 server/client 빌드 분리에서 prototype 확장이 어긋날 수 있음.

### 룰 5 — 작업 완료 전 반드시 4종 검증

```
npm run typecheck   # tsc --noEmit
npm run lint        # biome check
npm run format      # biome format --write
npm run test        # vitest (postgres 컨테이너 필요 — db:up)
```

모두 0 errors. warning도 그냥 두지 말고 처리 (필요시 `// biome-ignore <rule>: <reason>` 명시).

상세 워크플로: [docs/contributing/workflow.md](docs/contributing/workflow.md)

### 룰 6 — UI는 shadcn 스킬 룰을 따른다

UI 작성/수정 시 `.agents/skills/shadcn/` 의 Critical Rules 적용 — 폼은 `FieldGroup`+`Field`, 아이콘은 `data-icon`, 색은 시맨틱 토큰(`bg-primary`/`text-muted-foreground`), 간격은 `gap-*`. 새 컴포넌트는 `npx shadcn@latest docs <name>` 으로 최신 API 확인.

---

## 3. 자주 쓰는 명령

```bash
# 개발
npm run dev               # Next.js dev (Turbopack)

# DB
npm run db:up             # docker compose로 Postgres 기동
npm run db:down           # 종료
npm run db:generate       # 스키마 변경 → 마이그레이션 SQL 생성
npm run db:migrate        # 마이그레이션 적용
npm run db:studio         # Drizzle Studio

# 검증
npm run typecheck
npm run lint              # biome check
npm run lint:fix          # biome check --write
npm run format            # biome format --write
npm run test              # vitest (postgres 컨테이너 필요)
npm run test:watch        # vitest watch mode (개발 중)
```

---

## 4. 디렉토리 한눈에

```
src/
├── app/
│   ├── (admin)/          # 어드민 UI — 'use client' + colocate _components/
│   ├── api/              # Route Handler — HTTP I/O만
│   │   ├── docs/         # OpenAPI JSON + Scalar UI
│   │   └── <domain>/     # GET/POST + [id]/ GET/PATCH/DELETE
│   └── layout.tsx        # Provider 스택 (DarkMode, SWR, Toaster)
├── domains/              # 도메인 격리 단위 — 백엔드 분리 시 떼어낼 단위
│   └── <name>/{schema,queries,mutations,openapi,client}.ts
├── lib/
│   ├── api/{fetcher,response}.ts    # 클라이언트/서버 API 헬퍼
│   ├── db/{index, schema/*}.ts      # drizzle 진입점 + 테이블 정의
│   ├── openapi/{registry,generator,routes}.ts
│   ├── zod.ts            # extendZodWithOpenApi 적용된 단일 z
│   ├── errors.ts         # DomainError
│   └── format.ts         # 출력 포맷 (formatKRW 등)
├── components/
│   ├── ui/               # shadcn 컴포넌트
│   ├── sidebar/          # AppSidebar / NavMain / SiteHeader
│   ├── dark-mode/        # ThemeProvider + Toggle
│   └── swr-provider.tsx
├── hooks/                # use-mobile 등
└── fonts/                # Pretendard / Gmarket
```

---

## 5. 백로그 / 로드맵

차세대 어드민을 위한 기반 보강 항목은 **[docs/architecture-roadmap.md](docs/architecture-roadmap.md)** 참조. 강점(S1~S5) / 보강(B1~B15)이 우선순위·규모·체크박스로 정리되어 있음.

---

## 6. 외부 참고 자료

- `docs/product-shop-public.yml` — shopby 상용 솔루션의 공개 API 스펙. **메뉴/엔드포인트 카탈로그 참고용**이며, 직접 구현 대상 아님.

---

## 7. 가이드 문서 인덱스

| 문서 | 내용 |
| --- | --- |
| [docs/contributing/architecture.md](docs/contributing/architecture.md) | 아키텍처 결정 / 레이어 / 디렉토리 / DB / OpenAPI |
| [docs/contributing/conventions.md](docs/contributing/conventions.md) | 응답 규약 / DomainError / zod / numeric / SWR / 폼 패턴 |
| [docs/contributing/new-domain.md](docs/contributing/new-domain.md) | 새 도메인 추가 5-파일 체크리스트 |
| [docs/contributing/workflow.md](docs/contributing/workflow.md) | typecheck/lint/format, 시나리오 검증, 커밋 메시지, DB 변경 |
| [docs/architecture-roadmap.md](docs/architecture-roadmap.md) | 기반 보강 백로그 (B1~B15) |
