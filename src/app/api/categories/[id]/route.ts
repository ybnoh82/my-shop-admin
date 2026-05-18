import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

import {
  softDeleteCategory,
  updateCategory,
} from "@/domains/categories/mutations";
import { getCategoryById } from "@/domains/categories/queries";
import { categoryInputSchema } from "@/domains/categories/schema";
import { badRequestFromZod, fail, notFound, ok } from "@/lib/api/response";
import { DomainError } from "@/lib/errors";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: Ctx) {
  const { id } = await params;
  const row = await getCategoryById(id);
  if (!row) return notFound("카테고리를 찾을 수 없습니다.");
  return ok(row);
}

export async function PATCH(req: NextRequest, { params }: Ctx) {
  const { id } = await params;
  const body = await req.json().catch(() => null);
  const parsed = categoryInputSchema.safeParse(body);
  if (!parsed.success) return badRequestFromZod(parsed.error);

  try {
    const row = await updateCategory(id, parsed.data);
    return ok(row);
  } catch (e) {
    if (e instanceof DomainError) return fail(e.status, e.code, e.message);
    throw e;
  }
}

export async function DELETE(_req: NextRequest, { params }: Ctx) {
  const { id } = await params;
  try {
    await softDeleteCategory(id);
    return new NextResponse(null, { status: 204 });
  } catch (e) {
    if (e instanceof DomainError) return fail(e.status, e.code, e.message);
    throw e;
  }
}
