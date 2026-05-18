# 아키텍처 로드맵

플랜닥스 **차세대 어드민**(`my-shop-admin`)이 오래 지속되고, 복잡한 요구사항이 빠르게 인입돼도 무너지지 않고, AI 에이전트 기반으로 코드를 효율적으로 생산할 수 있도록 하기 위한 **기반 보강 백로그**.

> 작성일: 2026-05-18 (3개 도메인 풀스택 + playwright 8개 시나리오 검증 통과 직후)
>
> 한 줄 결론: 현재 구조는 "도메인 3개짜리 어드민 1차"로는 잘 만들어졌다. 차세대 어드민으로 가려면 **자리만 비워두면 되는 항목들**을 도메인이 더 늘어나기 전에(지금 3개 → 5개 되기 전에) 보강하는 게 비용이 최소다.

평가 관점:
1. **장기 유지보수성** — 5년 이상 갈 수 있는가
2. **팀 협업** — 동료 여러 명이 동시에 손대도 일관성이 유지되는가
3. **AI 에이전트 코딩 적합성** — 에이전트 여러 명이 코드를 빠르게 생산해도 안전한가

---

## 그대로 유지할 강점 (변경 비용 큰 결정 — 잘 됨)

| # | 항목 | 의의 |
| - | --- | --- |
| S1 | 도메인별 5-파일 패턴 (`schema/queries/mutations/openapi/client`) | AI 에이전트가 새 도메인 만들 때 그대로 복사 가능. 가장 큰 자산. |
| S2 | API Route + zod-to-openapi + Scalar | 클라/서버 단일 진실원천. 백엔드 분리 시 spec 그대로 이관 가능. |
| S3 | `DomainError` → HTTP 매핑 + `{ data } / { error }` 응답 규약 | 모든 라우트 동일 모양. 신규 라우트가 자동으로 컨벤션 따름. |
| S4 | `soft delete` + `cuid2` + `tz timestamp` 공통 컬럼 (`_shared.ts`) | 모든 도메인 동일, 잡음 없음. |
| S5 | `@/lib/zod` 단일 import | Turbopack 함정 회피 + `extendZodWithOpenApi` 사이드이펙트 격리. |

→ 새 도메인을 추가할 때 위 5개는 **그대로 따라야 한다**.

---

## 보강 백로그

진행 시점은 사용자가 결정한다. 항목별 메타:

- **규모**: S(반나절 이내) / M(1~2일) / L(3일 이상)
- **의존**: 선행이 필요한 다른 항목
- **상태**: `[ ]` 미착수 / `[~]` 진행중 / `[x]` 완료

---

### 🟥 필수 — 도메인이 더 늘어나기 전에 (3개 → 5개 사이에) 해야 비용 폭발 안 함

#### `[x]` B1. AGENTS.md / 컨벤션 문서 보강 [규모: S, 의존: 없음] — 완료 2026-05-18

**현재**
- `AGENTS.md`는 4줄("Next.js 16이라 docs 읽어라")
- 실제 컨벤션(5-파일 패턴, 응답 규약, zod 주의점, numeric 매핑, mutations에서만 throw 등)은 **사용자 개인 메모리**에만 존재

**문제**
- 다른 동료/AI 에이전트가 레포만 보고는 컨벤션을 모름
- "내가 떠나거나, 새 에이전트가 합류했을 때 컨벤션이 사라짐"

**권장 액션**
- `AGENTS.md`에 핵심 컨벤션 체크리스트화: 5-파일 패턴 / 응답 규약 / `DomainError` / `@/lib/zod` 룰 / numeric 매핑 / soft delete / 캐시 무효화 룰
- `docs/contributing/new-domain.md` — "새 도메인 추가 시 따라 할 절차"(파일 위치, OpenAPI 등록, 시나리오 검증)
- `.cursor/rules` 또는 동등한 에이전트 가이드도 같이 (선택)

**완료 정의**
- 빈 손의 새 에이전트가 `AGENTS.md` + `docs/contributing/` 만 보고 4번째 도메인을 5-파일 패턴으로 만들 수 있어야 함

---

#### `[x]` B2. 자동화 테스트 인프라 (좁힘) [규모: M, 의존: 없음] — 완료 2026-05-18 (mutations + API contract만, UI/E2E/CI 제외 — CI는 어드민 일정 수준 완성 후 도입 예정)

**현재**
- playwright 8개 시나리오는 일회성 검증 (`.playwright-mcp/` 흔적만 남음)
- vitest/jest 등 단위·통합 테스트 없음
- CI 없음

**문제**
- AI 에이전트가 코드 갈겨도 회귀 검증 자동화 안 됨
- "빠르게 인입 + 빠르게 반영" 요구사항인데 안전망이 없음

**권장 액션**
- `vitest` 도입
- 도메인 단위 테스트: drizzle 트랜잭션 롤백 패턴(테스트마다 BEGIN/ROLLBACK)으로 실제 DB 띄워 빠르게 검증
- API contract 테스트: OpenAPI schema validation으로 spec/구현 일치 자동 검증 (zod 스키마 그대로 활용 가능 → 거저)
- e2e는 critical path만 playwright(주문 결제 같은 것)
- GitHub Actions로 CI에 박기 (typecheck + lint + test)

**완료 정의**
- 모든 PR이 머지 전 `typecheck + lint + test`를 자동 통과
- 도메인별 mutations은 최소 happy path + 1개 edge case 테스트

---

#### `[ ]` B3. 인증/권한 자리 잡기 [규모: M, 의존: 없음]

**현재**
- API Route 핸들러에 세션/권한 체크 자리 없음
- 1차 스코프 외라 명시됐지만, prod 배포 전 무조건 필요

**문제**
- 지금 mutations 시그니처가 `(input)`인데 권한이 들어오면 `(input, ctx: { userId, roles })`로 바꿔야 함
- **도메인이 3개일 때 시그니처 바꾸는 비용 < 10개일 때 비용**

**권장 액션**
- `src/middleware.ts`에서 `/api/*` 가드 (세션 검사)
- `src/lib/auth/` 디렉토리에 세션/사용자/롤 정의
- `withAuth(handler)` 또는 `requireRole(["product:write"])` 래퍼 만들기
- mutations 시그니처를 점진적으로 `(input, ctx)`로 진화 — 우선 ctx 옵션화로 시작
- 인증 방식: NextAuth.js vs 자체 세션 — 별도 결정 필요 (선택지: 사내 SSO 연동 가능성)

**완료 정의**
- 로그인 안 한 사용자는 `/api/*`에 접근 불가
- mutations가 `ctx.userId`를 받을 수 있는 시그니처
- 도메인별 권한 룰을 한 곳에 선언 가능

---

#### `[~]` B4. 서비스(use case) 레이어 자리 잡기 [규모: M, 의존: B1 권장 (먼저 컨벤션화)] — 부분 완료 2026-05-18 (인프라/컨벤션만, 첫 services 함수는 다음 도메인 작업 시)

**현재**
- 각 도메인이 `queries.ts` + `mutations.ts`만 가짐
- 한 도메인 내부 비즈니스 룰만 처리

**문제**
- 차세대 어드민에 들어올 워크플로 예시:
  - "주문 결제 완료 → 재고 차감 → 포인트 적립 → 알림 발송"
- 이걸 `domains/orders/mutations.ts`에 넣으면 다른 도메인 import → 진흙탕
- 도메인 간 협력 코드의 **명시적 자리**가 필요

**권장 액션**
- `src/services/` 또는 `src/usecases/` 디렉토리 신설
- 컨벤션:
  - 도메인 1개 내부 = `domains/<x>/mutations.ts`
  - 여러 도메인 협력 = `services/<usecase>.ts` (mutations 함수들을 조합, 트랜잭션은 여기서 시작)
- 첫 사례는 **주문 도메인 짤 때** 자연스럽게 만들기 — 지금 미리 만들면 과적합

**완료 정의**
- `docs/contributing/new-domain.md`에 "도메인 1개 vs 협력 워크플로" 분기 룰 명문화
- 첫 services 파일이 있고, 트랜잭션 시작 위치/에러 처리/audit 호출 위치가 명확

---

#### `[ ]` B5. 감사 로그(audit) 자리 잡기 [규모: M, 의존: B3 권장 (userId 필요)]

**현재**
- 변경 이력 / 감사 로그 자리 없음

**문제**
- 운영 어드민은 거의 무조건 "누가 언제 뭘 바꿨나" 필요
- 지금 구조에서 끼워 넣으려면 mutations 함수마다 직접 추가 → 누락 위험

**권장 액션**
- 1차(간단): `domains/_shared/audit.ts` + mutations에서 명시 호출 — 도메인별 ID/before/after/userId 로깅
- 2차(정공법): **outbox 테이블** + 트랜잭션에 같이 commit → 외부 시스템(ERP/검색/알림)에 비동기 전파 가능
- 데이터 모델은 지금 만들어두는 게 비용 최소 (`audit_logs(id, entity, entityId, action, before, after, userId, createdAt)`)

**완료 정의**
- 모든 mutations(create/update/delete)이 audit_logs에 1건씩 자동 기록 (혹은 미들웨어로 강제)
- 어드민 UI에서 "변경 이력" 뷰가 도메인 detail 페이지마다 가능

---

#### `[ ]` B6. 컨벤션 위반 자동 차단 [규모: S, 의존: B1 (룰 명문화 후)]

**현재**
- 컨벤션은 사람이 따라야 함 (예: API Route에서 drizzle 직접 import 금지)
- 위반해도 코드 머지됨

**문제**
- AI 에이전트가 모르는 컨벤션은 위반함 → 점진적 드리프트

**권장 액션**
- **`dependency-cruiser`** 또는 **ESLint `no-restricted-imports`** 설정:
  - `app/api/**` 는 `@/lib/db`, `drizzle-orm` 직접 import 금지
  - `app/api/**` 는 `@/domains/<x>/queries`, `@/domains/<x>/mutations`만 사용
  - `domains/**` 는 `next/*` import 금지 (도메인 격리 보장)
  - `lib/zod` 외 직접 `from "zod"` 금지
- Biome 도메인 룰로도 일부 가능

**완료 정의**
- 컨벤션 위반이 `npm run lint`에서 에러로 잡힘
- CI에서 자동 차단

---

### 🟧 중요 — 다음 도메인 1~2개 추가하기 전에는 정리

#### `[x]` B7. SWR 캐시 무효화 룰 통일 [규모: S] — 완료 2026-05-18

**완료 요약**
- `src/lib/api/cache.ts` 신설 — `invalidateListByPrefix(prefix)` 헬퍼. `prefix` 자체와 `prefix?...` 만 매칭(detail 키 제외) → products의 prefix 매칭이 부수효과로 detail 캐시까지 날리던 문제도 동시 수정
- 각 `domains/<x>/client.ts`가 `invalidateX(opts: { detail?: string } = {})` export — list 무효화 방식(단순 mutate vs prefix 매칭)을 도메인 내부에 캡슐화
- UI 6곳(brand-form / delete-brand-button / category-form / delete-category-button / product-form / delete-product-button)에서 `mutate` 직접 import 제거 → `invalidateX(...)`만 호출
- 컨벤션 문서화: `conventions.md` SWR 섹션 + 폼/삭제 표준 형태, `new-domain.md` client.ts 템플릿 + UI 폼 항목 갱신

---

#### `[x]` B8. URL 상태 동기화 (nuqs) [규모: S] — 완료 2026-05-18

**완료 요약**
- `nuqs` 도입, `src/app/layout.tsx`에 `NuqsAdapter` 설치
- products 목록의 `q / status / brandId / page` 4개 state를 `useQueryStates`로 교체 (검색어 입력 버퍼만 `useState` 유지 → 제출 시 URL commit)
- `clearOnDefault: true` + `history: "push"` — URL 잡음 제거 + 뒤로가기로 이전 필터 복원
- 컨벤션 명문화: `conventions.md`에 'URL 상태 동기화 (nuqs)' 섹션 추가, `new-domain.md` 어드민 UI 항목에 안내 추가

---

#### `[x]` B9. 타입 자동 도출 강화 [규모: S] — 완료 2026-05-18 (옵션 B: 매핑 함수 + row alias)

**완료 요약 (2단계로 진행)**

1단계 — 매핑 헬퍼 추출:
- `src/domains/_shared/mappers.ts` — `toMoney / toMoneyMaybe / fromMoney / toIso / toIsoMaybe` 5종
- products/queries 8곳 + products/mutations 3곳을 헬퍼로 치환. `basePriceString` 로컬 헬퍼 제거

2단계 — 도메인 매핑 함수 + row alias:
- brands: `BrandRow = typeof brands.$inferSelect` + `toBrand(row): Brand`. listBrands/getBrandById/createBrand/updateBrand 모두 `toBrand` 거치도록. `deletedAt` 응답 노출 차단
- categories: 동일 패턴 — `toCategory`. listCategories/getCategoryById/listDescendants + mutations
- products list: `ProductListRow = Pick<$inferSelect, ...> & { brandName, thumbnailUrl }` + `toProductListItem` (sql 서브쿼리 컬럼 명시)
- products detail (`getProductDetail`): children join + variants 재정렬이 섞여 inline 매핑 유지 — 컨벤션에 예외로 명문화
- `conventions.md` '도메인 매핑 함수' 섹션 신설 — raw row 반환 금지 + join/sql 컬럼이 섞인 list 패턴 + detail 예외
- `new-domain.md` queries 템플릿을 매핑 함수 포함 형태로 갱신

**결정: drizzle-zod 도입은 향후에도 고려하지 않음**
- 사유: 자동 도출이 너무 implicit. 도메인의 응답 shape이 코드에서 한눈에 안 보이는 게 우리 컨벤션 방향과 어긋남(`@/lib/zod` 단일 진입점, input/output 분리 등 명시성 우선 패턴).
- 재검토 트리거: 없음. 도메인이 폭증해도 매핑 함수 패턴(옵션 B)으로 처리. 응답 zod 자동 생성이 필요해지면 그때 다시 논의 — 다만 지금 시점의 판단은 "명시성 > 자동화".

---

#### `[x]` B10. API Route 쿼리 파싱 헬퍼 [규모: S] — 완료 2026-05-18

**완료 요약**
- `src/lib/api/parseQuery.ts` 신설 — `URLSearchParams`를 zod schema로 검증. 빈 문자열(`?page=`)을 absent로 취급해 `default()`가 정상 동작
- `productListQuerySchema`의 `page/pageSize`를 `z.coerce.number()`로 변경 — URLSearchParams 모든 값이 string이라 coerce 필요
- `app/api/products/route.ts` GET을 `parseQuery(sp, schema)` 한 줄로 치환 — 손 파싱 5줄 제거
- `conventions.md`에 'API Route → 쿼리 파싱' 섹션 신설(스키마 coerce 룰 표 포함). `new-domain.md` API Route 템플릿에 필터/페이지 있는 list 분기 추가

---

### 🟨 알아만 두기 — 당장 안 해도 됨, 시점 오면 고려

#### `[ ]` B11. 어드민 공통 셸 컴포넌트 추출 [규모: M, 의존: 도메인 5개 도달]

**현재**
- brands/categories/products 페이지가 거의 동일 구조(헤더/필터/Table/페이지네이션/Delete dialog)

**시점**
- **지금 추출하면 과적합**. 5번째 도메인 만들 때 추출 권장
- 후보 컴포넌트: `DataTablePage`, `FilterBar`, `DetailFormShell`, `PageHeader`

---

#### `[ ]` B12. DB 마이그레이션 운영 전략 [규모: S, 의존: prod 데이터 생기기 전]

**현재**
- `drizzle-kit generate` + `migrate` 사용
- 0001 마이그레이션이 stock 컬럼 추가 — 스키마 변경 시작됨

**권장 액션**
- prod 데이터 생기기 전에 zero-downtime / 롤백 정책 결정
- 큰 컬럼 추가/제거 시 단계(N→N+1→N+2) 룰 명문화

---

#### `[ ]` B13. i18n 자리 [규모: M, 의존: 다국어 요구 발생 시]

**현재**
- 모든 메시지가 한국어 하드코딩 (`DomainError` 메시지 포함)

**시점**
- 차세대 어드민 다국어 요구 시점에 결정 (없으면 그대로)
- 만약 한다면 `next-intl` 또는 동등 라이브러리 + 키 분리

---

#### `[ ]` B14. 모노레포 분리 [규모: L, 의존: 백엔드 분리 결정 시]

**현재**
- 단일 Next.js 앱

**시점**
- 백엔드 분리 / SDK 추출 / 다른 클라이언트 합류 시점에 결정
- 도구: `turborepo` 또는 `nx`
- 지금은 단일이 빠르니 도메인 5~10개까지는 그대로

---

#### `[ ]` B15. Server Action 부분 재논의 [규모: S, 의견]

**현재**
- 모든 mutation이 API Route
- API Route 선택 이유는 명확 (OpenAPI, 백엔드 분리, 어드민 인터랙션) → 메모리 `admin-architecture.md`

**관찰**
- Next.js 16 + React 19에서 Server Action + RSC 캐시가 많이 좋아짐
- 단순 mutation은 Server Action으로 / 복잡한 인터랙션은 API Route 하이브리드도 가능
- 다만 이미 API Route로 전부 구축됐고 OpenAPI 가치(백엔드 분리) 명확하므로 굳이 바꿀 필요 낮음

**액션**
- 결정 보류, 모니터링만. 백엔드 분리 가능성이 사라지는 시점에 한해서만 재검토.

---

## AI 에이전트 코딩 적합성 — 현재 상태 vs 목표

| 항목 | 현재 | 목표 | 관련 백로그 |
| --- | --- | --- | --- |
| 패턴 일관성 | 5-파일 × 3 도메인 동일 ✅ | 유지 | S1 |
| 레포 안 SOP 문서 | AGENTS.md 4줄 ❌ | 새 에이전트가 보고 도메인 추가 가능 | **B1** |
| 자동 검증 | typecheck/lint OK, test 0 ⚠️ | 모든 PR이 test까지 자동 통과 | **B2** |
| 컨벤션 위반 자동 차단 | 없음 ❌ | lint에서 차단 | **B6** |
| 에이전트별 일관 동작 | 사용자 메모리 의존 ⚠️ | 레포 안 문서로 어떤 에이전트든 동일 | **B1** |

→ **AI 에이전트가 빠르게 코드를 생산하려면 B1 + B2 + B6**이 가장 임팩트 큼.

---

## 추천 진행 옵션 (참고)

처음 검토 시 제시했던 3가지 옵션 기록:

| 옵션 | 비용 | 효과 |
| --- | --- | --- |
| A. 현재 구조 그대로 다음 도메인(주문) 추가 | 작음 | 위 1~4번 보강 비용이 매 도메인마다 누적 |
| B. 한 사이클 멈추고 "기반 보강 스프린트" — B1~B6 전부 | 2~3일 | 이후 도메인 추가가 진짜로 빨라짐. AI 에이전트도 일관 |
| **C (추천)**. B에서 일부만 — **B1 + B2 + B3**만 먼저 | 1일 | 가장 가성비. B4(service)/B5(audit)는 주문 도메인 짤 때 자연스럽게 결정 |

**C 추천 근거**:
- 5-파일 패턴/응답 규약/도메인 격리는 이미 충분히 일관 — 멈춰서 추출할 게 적음
- **레포 안 문서(B1) + 테스트(B2) + 인증 자리(B3)**는 지금 안 하면 한 도메인 더 들어왔을 때 두 배 비용
- B4(service)/B5(audit)는 주문 도메인을 짜보면서 자연스럽게 모양이 나옴 — 미리 추상화하면 과적합 위험

다만 사용자가 시점/조합을 자유롭게 결정.

---

## 작업 로그 (항목 완료 시 여기 기록)

- 2026-05-18 **B1 완료** — `AGENTS.md` 전면 개정(진입점 + 5룰 + 가이드 문서 인덱스). `docs/contributing/` 신설 — `architecture.md`(레이어/디렉토리/DB/OpenAPI), `conventions.md`(응답 규약/DomainError/zod/numeric/SWR/폼), `new-domain.md`(5-파일 체크리스트), `workflow.md`(typecheck/lint/format, 시나리오, 커밋). 메모리에 분산되어 있던 컨벤션을 전부 레포 문서로 이관 — 메모리 의존성 제거.
- 2026-05-18 **B4 부분 완료 (좁힘)** — `src/services/_shared/tx.ts` (트랜잭션 wrapper + `Tx` 타입 export), `src/services/_shared/audit.ts` (`recordAudit` stub — B5 자리). `docs/contributing/conventions.md`에 'Service 레이어(도메인 협력)' 섹션 추가. `new-domain.md` 사전 결정 체크리스트에 도메인 vs services 분기 항목 추가. 실제 services 함수는 0개 — 다음 도메인(주문 등) 작업 시 첫 사례 등장 시점에 mutations 시그니처(`tx`/`ctx` 인자) 컨벤션 확정 예정.
- 2026-05-18 **B2 완료 (좁힘)** — vitest + 테스트 DB 자동 생성(별도 `my_shop_admin_test`) + drizzle migrate + 매 테스트 TRUNCATE. 도메인 `mutations` 테스트 3개 도메인 24개 + API contract 테스트 10개 = 6 파일 / 34 통과. `AGENTS.md` 룰 5 4종 검증으로 갱신 + `workflow.md` 자동화 테스트 섹션 + `new-domain.md` 체크리스트에 테스트 항목 추가. UI/E2E/`queries` 단위/커버리지 강제는 제외 (사용자 우려: 과도한 테스트 관리 비용 회피).
- 2026-05-18 **B2 절충 룰 적용** — `queries` 테스트 정책을 "단순 read만 제외, **복잡한 필터/페이지 list는 contract에 흡수**"로 명문화. `tests/contract/products.test.ts`에 `listProducts` 필터(q/status/brandId) + 페이지네이션 케이스 1개 추가 (테스트 35개). `workflow.md`에 절충 룰 섹션 + `new-domain.md` 사전 결정 항목에 안내 추가. 별도 `queries.test.ts` 파일은 만들지 않음 (테스트 파일 수 폭증 방지).
- 2026-05-18 **B8 완료** — `nuqs` 도입(`NuqsAdapter` 설치). products 목록 필터(`q/status/brandId/page`)를 `useQueryStates`로 URL 동기화. 옵션 `history: "push"` + `clearOnDefault: true`로 잡음 제거 + 히스토리 복원 가능. `conventions.md`에 'URL 상태 동기화 (nuqs)' 섹션 추가 + `new-domain.md` 어드민 UI 항목에 안내. 검색어 입력 버퍼만 `useState` 유지(매 키 입력으로 URL 갱신하지 않기 위해).
- 2026-05-18 **CI 도입 보류 (사용자 결정)** — 어드민 기능 일정 수준 완성 후 GitHub Actions 도입 예정. `.github/workflows/ci.yml` 신설했다가 즉시 삭제. `workflow.md`의 CI 섹션은 "추후 도입 예정" 표기로 변경. 그 전까지는 로컬에서 `npm run test` 수동 실행.
- 2026-05-18 **B7 완료** — `src/lib/api/cache.ts`에 `invalidateListByPrefix` 헬퍼(`prefix` 자체와 `prefix?...`만 매칭, detail 키 제외) + 각 도메인 `client.ts`에 `invalidateX(opts: { detail?: string } = {})` 추가. UI 6곳에서 `mutate` 직접 import 제거. `conventions.md` SWR/폼/삭제 섹션 + `new-domain.md` client.ts 템플릿 & UI 항목 갱신. 4종 검증 통과(35 tests). 부수효과: products의 prefix 매칭이 detail 캐시까지 날리던 미세 버그도 함께 수정.
- 2026-05-18 **B9 부분 완료** — `src/domains/_shared/mappers.ts` 5종 헬퍼(`toMoney / toMoneyMaybe / fromMoney / toIso / toIsoMaybe`). products/queries 8곳 + products/mutations 3곳 치환, `basePriceString` 로컬 헬퍼 제거. `conventions.md` numeric/timestamp 섹션을 헬퍼 표 + 직접 호출 금지 룰로 재작성 + raw row 반환 조건(numeric 0개) 명문화. `new-domain.md` queries 안내 갱신. brands/categories는 raw row 패턴 유지(numeric 없음). `$inferSelect` 활용은 도메인 더 늘어났을 때 재검토 — 보류.
- 2026-05-18 **B9 완료 (옵션 B 추가 적용)** — 도메인 폭증 예상 반영해 매핑 함수 + row alias 패턴까지 진행. brands/categories에 `XRow = typeof xs.$inferSelect` + `toX(row): X` 도입 → queries/mutations 모두 raw row 반환 제거(`deletedAt` 노출 차단). products list에 `ProductListRow = Pick<...> & { brandName, thumbnailUrl }` + `toProductListItem` 추출, detail은 children join 복잡도로 inline 유지(예외 명문화). `conventions.md`에 '도메인 매핑 함수' 섹션 신설, `new-domain.md` queries 템플릿 갱신. **drizzle-zod는 향후에도 도입하지 않기로 결정** — 자동 도출이 너무 implicit해서 명시성 우선 컨벤션과 어긋남. 4종 검증 통과(35 tests).
- 2026-05-18 **B10 완료** — `src/lib/api/parseQuery.ts` 신설(`URLSearchParams` → zod safeParse, 빈 문자열은 absent 취급). `productListQuerySchema`의 `page/pageSize`를 `z.coerce.number()`로 변경. `app/api/products/route.ts` GET이 `parseQuery(sp, schema)` 한 줄로 정리됨. `conventions.md` API Route 섹션에 '쿼리 파싱' 추가(coerce 룰 표) + `new-domain.md`에 필터/페이지 있는 list 분기 템플릿 추가. 다음 도메인부터 list GET이 동일 패턴으로 시작 가능. 4종 검증 통과(35 tests).
