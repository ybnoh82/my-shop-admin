# 개발 워크플로

## 환경 셋업

```bash
# 1. 의존성
npm install

# 2. Postgres (docker)
npm run db:up

# 3. 환경 변수
cp .env.example .env.local
# DATABASE_URL="postgres://admin:admin@localhost:5432/my_shop_admin"

# 4. 마이그레이션
npm run db:migrate

# 5. 개발 서버
npm run dev
```

기본 포트:
- Next.js dev: http://localhost:3000
- Postgres: localhost:5432
- Drizzle Studio: `npm run db:studio`

---

## 작업 단위

도메인 한 단위(brands / categories / products / ...)를 **하나의 작업**으로 본다.

- 한 작업 = DB 스키마 → 도메인 코드 → API → UI 까지 풀스택 1사이클
- 한 작업이 끝나면 검증 + 커밋
- 절차: [new-domain.md](./new-domain.md)

---

## 작업 완료 정의

코드 변경 후 다음 4가지 모두 0 errors:

```bash
npm run typecheck    # tsc --noEmit
npm run lint         # biome check
npm run format       # biome format --write
npm run test         # vitest (postgres 컨테이너 필요 — db:up)
```

또는 한 줄로:

```bash
npm run lint:fix && npm run format && npm run typecheck && npm run test
```

**warning이 남는 경우**:
- 정당한 사유면 `// biome-ignore <rule>: <reason>` 명시 (이유는 한국어로 짧게)
- 그냥 두지 말 것

---

## 시나리오 검증

타입체크는 **코드 정확성**, 시나리오 검증은 **기능 정확성**. 둘은 별개.

풀스택 한 단위 작업 후엔 실제 등록/수정/삭제 + 엣지 케이스(슬러그 중복, 사이클, 빈 상태 등)까지 수동 또는 playwright로 검증.

도메인별 권장 시나리오 베이스: [new-domain.md#6-검증-작업-완료-전](./new-domain.md#6-검증-작업-완료-전)

---

## 커밋 메시지

한국어로, Conventional Commits 기반:

```
<type>(<scope>): <한 줄 설명>

<선택: 본문>
```

### type

| type | 용도 |
| --- | --- |
| `feat` | 새 기능 |
| `fix` | 버그 수정 |
| `docs` | 문서 |
| `refactor` | 리팩토링 (외부 동작 변경 없음) |
| `chore` | 의존성/설정 |
| `test` | 테스트 추가/수정 |

### scope (선택)

도메인 이름 또는 영역명. 예: `brands`, `categories`, `products`, `api`, `ui`, `db`, `openapi`, `lib`

### 실제 예시

- `feat(brands): 브랜드 도메인 풀스택 (목록/등록/수정/삭제 + OpenAPI)`
- `feat(categories): 카테고리 도메인 풀스택 (트리 + depth/path 비정규화 + 사이클 방지)`
- `feat(products): 상품 도메인 풀스택 (옵션 그룹/값 + variants + 이미지 + 카테고리)`
- `feat(api): /api/docs OpenAPI JSON + /api/docs/ui Scalar 문서 페이지`
- `docs: 공개 쇼핑몰 상품 API 명세 초안 추가 (product-shop-public.yml)`
- `chore(deps): Drizzle/SWR/Zod-OpenAPI/Scalar 등 풀스택 의존성 추가`

---

## DB 변경

스키마 변경 절차:

1. `src/lib/db/schema/<x>.ts` 수정 (또는 새 파일 + `index.ts` export 추가)
2. `npm run db:generate` — 마이그레이션 SQL 자동 생성 (`drizzle/<번호>_<name>.sql`)
3. **생성된 SQL을 직접 검토** — 안전한지(데이터 손실, 락, FK 방향 등) 확인
4. `npm run db:migrate` — 적용
5. 마이그레이션 파일을 같은 커밋에 포함

prod 데이터가 생긴 이후엔 zero-downtime 정책(추후 정의 — [B12](../architecture-roadmap.md)) 따를 것.

---

## 자동화 테스트

도메인 `mutations`와 API contract만 자동화. UI/E2E는 일회성 수동 검증(playwright MCP) 또는 사용자 판단.

### 테스트 종류

| 종류 | 위치 | 범위 |
| --- | --- | --- |
| 도메인 mutations 단위 | `src/domains/<x>/mutations.test.ts` | mutations 함수마다 happy + edge 1개 |
| API contract | `tests/contract/<domain>.test.ts` | 도메인별 CRUD 흐름 1개 + 주요 에러 응답 2~3개 |
| services (도메인 협력) | `src/services/<usecase>.test.ts` | 첫 사례 등장 시 컨벤션 확정 |

### 실행

```bash
npm run test        # 1회 실행 (CI 사용)
npm run test:watch  # 변경 감지 (개발 중)
```

### 테스트 DB

`my_shop_admin_test` (별도 DB, 같은 docker postgres 컨테이너). vitest globalSetup이 자동 생성 + drizzle migrate. **dev DB(`my_shop_admin`)는 안 건드림**.

### 매 테스트 격리

`tests/setup/setup.ts`의 `beforeEach`가 모든 public 테이블을 `TRUNCATE ... RESTART IDENTITY CASCADE`. 새 테이블 추가 시 자동 포함 (pg_tables 동적 조회).

### 안 하는 것 (의도된 제외)

- UI 컴포넌트 단위 테스트
- E2E 자동화 (CI에서 playwright 강제 X)
- **단순 read `queries`** 단위 테스트 (예: `getById`, 필터 없는 `list`) — mutations/contract 테스트가 간접 커버
- 커버리지 % 강제

### 복잡한 read는 contract에 포함 (절충 룰)

`queries`라도 다음 경우엔 `tests/contract/<domain>.test.ts` 안에 케이스로 추가:

- **필터/검색/페이지네이션이 있는 list** (예: `listProducts(q/status/brandId/page)`)
- 비정규화/트리/복잡 join 등으로 mutations 테스트가 의미적으로 못 잡는 read

판단 기준: "이 query 로직이 깨졌을 때 mutations 테스트가 잡아주나?" → 못 잡으면 contract에 1~2개 케이스 추가. 별도 `queries.test.ts` 파일은 만들지 않음 (테스트 파일 수 폭증 방지).

### CI (추후 도입 예정)

어드민 기능이 일정 수준 완성된 후 GitHub Actions 등으로 도입 예정. 그 전까지는 로컬에서 `npm run test` 수동 실행. 도입 시점에 `.github/workflows/ci.yml`에 postgres service container + typecheck/lint/test 단계로 셋업.

---

## API 문서 확인

새 엔드포인트 추가 후 개발 서버에서 확인:

- **JSON**: http://localhost:3000/api/docs
- **UI**: http://localhost:3000/api/docs/ui (Scalar)

새 도메인이 안 보이면 `src/lib/openapi/routes.ts` 에 `import "@/domains/<name>/openapi"` 추가했는지 확인.

---

## Git 브랜치 / PR 정책

(현재 main 단일 브랜치로 진행 중. 팀 합류 시점에 정책 정의 예정.)

---

## 의존성 추가

- `npm install <package>` 후 `package.json` / `package-lock.json` 함께 커밋
- 큰 의존성(런타임/빌드에 영향) 추가 전엔 사용자 의견 확인
- 보안/라이선스 의심 패키지는 추가 금지

---

## 자주 쓰는 명령 (요약)

```bash
# 개발
npm run dev

# DB
npm run db:up / db:down
npm run db:generate / db:migrate / db:studio

# 검증
npm run typecheck
npm run lint / lint:fix
npm run format
```

---

## 트러블슈팅 메모

### Turbopack에서 zod-to-openapi 동작이 이상함
→ `import { z } from "zod"` 직접 사용한 곳 확인. 모두 `import { z } from "@/lib/zod"` 로 변경. ([conventions.md#zod](./conventions.md#zod))

### react-hook-form에서 zod 스키마가 input/output 충돌
→ 폼 스키마에 `.transform()` / `.default()` 사용 여부 확인. 폼 스키마는 input == output 유지하고, 영속화 직전 별도 매핑 함수에서 변환. ([conventions.md#input--output-유지](./conventions.md#input--output-유지))

### drizzle numeric이 문자열로 보임
→ 정상. 응답으로 보낼 때 `Number(row.price)`, 저장 시 `value.toFixed(2)`. ([conventions.md#numeric--timestamp-매핑](./conventions.md#numeric--timestamp-매핑))

### SWR 캐시가 안 무효화됨
→ 필터 쿼리스트링이 있는 list라면 prefix 매칭 함수형 mutate 사용. ([conventions.md#무효화-규칙](./conventions.md#무효화-규칙))

### `/api/docs/ui`에 새 도메인이 안 보임
→ `src/lib/openapi/routes.ts`에 `import "@/domains/<name>/openapi"` 추가했는지 확인.
