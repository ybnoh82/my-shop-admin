import type { Tx } from "./tx";

/**
 * 감사 로그 액션 종류. 새 액션이 필요해지면 여기에 추가.
 */
export type AuditAction = "create" | "update" | "delete" | "soft_delete";

/**
 * services 함수에서 트랜잭션 안에 기록하는 감사 로그 1건.
 */
export type AuditEntry = {
  entity: string;
  entityId: string;
  action: AuditAction;
  before: unknown;
  after: unknown;
  userId?: string;
};

/**
 * 감사 로그 기록 — services 함수가 트랜잭션 안에서 호출.
 *
 * 현재는 stub. B5(audit 영속화) 작업에서 `audit_logs` 테이블 insert로 교체.
 * services 함수가 이 함수를 미리 호출하도록 작성해두면, B5 도입 시 이 파일만
 * 바뀌고 services 코드는 변경 0.
 *
 * 도메인 `mutations`에서 직접 호출 금지 — services를 통해서만 호출한다.
 * 이유: 트랜잭션 경계/userId 컨텍스트가 services에서만 일관되게 잡힘.
 */
export async function recordAudit(tx: Tx, entry: AuditEntry): Promise<void> {
  // B5 stub — 현재는 no-op.
  // B5 작업에서 다음을 추가 예정:
  //   await tx.insert(auditLogs).values({
  //     entity: entry.entity,
  //     entityId: entry.entityId,
  //     action: entry.action,
  //     before: entry.before,
  //     after: entry.after,
  //     userId: entry.userId,
  //   });
  void tx;
  void entry;
}
