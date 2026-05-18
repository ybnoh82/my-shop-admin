/**
 * 도메인 레이어에서 throw하는 표준 에러.
 * API Route에서 catch해 HTTP 응답으로 매핑한다.
 */
export class DomainError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
    this.name = "DomainError";
  }
}
