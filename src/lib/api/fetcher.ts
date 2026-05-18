import type { ApiError } from "./response";

export class ApiClientError extends Error {
  status: number;
  code: string;
  fieldErrors?: Record<string, string[]>;

  constructor(status: number, body: ApiError["error"]) {
    super(body.message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = body.code;
    this.fieldErrors = body.fieldErrors;
  }
}

async function parseOrThrow<T>(res: Response): Promise<T> {
  if (res.ok) {
    const json = (await res.json()) as { data: T };
    return json.data;
  }
  let body: ApiError;
  try {
    body = (await res.json()) as ApiError;
  } catch {
    throw new ApiClientError(res.status, {
      code: "network_error",
      message: `요청 실패 (${res.status})`,
    });
  }
  throw new ApiClientError(res.status, body.error);
}

export async function fetcher<T>(url: string): Promise<T> {
  const res = await fetch(url, { headers: { Accept: "application/json" } });
  return parseOrThrow<T>(res);
}

export async function apiSend<T>(
  url: string,
  method: "POST" | "PATCH" | "PUT" | "DELETE",
  body?: unknown,
): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: body
      ? { "Content-Type": "application/json", Accept: "application/json" }
      : { Accept: "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  return parseOrThrow<T>(res);
}
