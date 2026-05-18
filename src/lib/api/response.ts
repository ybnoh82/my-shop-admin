import { NextResponse } from "next/server";

import type { ZodError } from "@/lib/zod";

export type ApiSuccess<T> = { data: T };
export type ApiError = {
  error: {
    code: string;
    message: string;
    fieldErrors?: Record<string, string[]>;
  };
};

export function ok<T>(data: T, init?: { status?: number }) {
  return NextResponse.json<ApiSuccess<T>>(
    { data },
    { status: init?.status ?? 200 },
  );
}

export function fail(
  status: number,
  code: string,
  message: string,
  fieldErrors?: Record<string, string[]>,
) {
  return NextResponse.json<ApiError>(
    { error: { code, message, ...(fieldErrors ? { fieldErrors } : {}) } },
    { status },
  );
}

export function badRequestFromZod(error: ZodError) {
  const fieldErrors: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_";
    fieldErrors[key] ??= [];
    fieldErrors[key].push(issue.message);
  }
  const first = error.issues[0]?.message ?? "입력값이 올바르지 않습니다.";
  return fail(400, "validation_error", first, fieldErrors);
}

export const notFound = (message = "리소스를 찾을 수 없습니다.") =>
  fail(404, "not_found", message);

export const conflict = (message: string, code = "conflict") =>
  fail(409, code, message);
