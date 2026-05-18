import { db } from "@/lib/db";

/**
 * services 트랜잭션 인자 타입. mutations 함수가 services에서 호출될 때
 * 이 타입을 인자로 받아 트랜잭션 안에서 동작하도록 마이그레이션한다.
 *
 * 구체적인 마이그레이션 시점/형태는 첫 services 함수가 등장할 때 결정한다.
 * (참고: `docs/contributing/conventions.md` — Service 레이어 섹션)
 */
export type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

/**
 * services 진입점에서 트랜잭션을 시작하는 래퍼.
 *
 * services 함수는 항상 이 함수로 트랜잭션을 열고, 안에서 도메인 mutations과
 * `recordAudit`을 순서대로 호출한다. API Route는 services 또는 단일 도메인
 * mutations 중 하나만 호출 (둘 다 호출 금지 — 트랜잭션 경계가 무너짐).
 *
 * 사용 예 (첫 services 함수 등장 시):
 *
 *   import { runInTransaction } from "@/services/_shared/tx";
 *   import { recordAudit } from "@/services/_shared/audit";
 *
 *   export async function placeOrder(input, ctx) {
 *     return runInTransaction(async (tx) => {
 *       const order = await createOrder(tx, input);
 *       await decrementStock(tx, input.items);
 *       await recordAudit(tx, {
 *         entity: "orders",
 *         entityId: order.id,
 *         action: "create",
 *         before: null,
 *         after: order,
 *         userId: ctx.userId,
 *       });
 *       return order;
 *     });
 *   }
 */
export async function runInTransaction<T>(
  fn: (tx: Tx) => Promise<T>,
): Promise<T> {
  return db.transaction(fn);
}
