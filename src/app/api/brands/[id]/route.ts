import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

import { softDeleteBrand, updateBrand } from "@/domains/brands/mutations";
import { getBrandById } from "@/domains/brands/queries";
import { brandInputSchema } from "@/domains/brands/schema";
import { badRequestFromZod, fail, notFound, ok } from "@/lib/api/response";
import { DomainError } from "@/lib/errors";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: Ctx) {
  const { id } = await params;
  const row = await getBrandById(id);
  if (!row) return notFound("브랜드를 찾을 수 없습니다.");
  return ok(row);
}

export async function PATCH(req: NextRequest, { params }: Ctx) {
  const { id } = await params;
  const body = await req.json().catch(() => null);
  const parsed = brandInputSchema.safeParse(body);
  if (!parsed.success) return badRequestFromZod(parsed.error);

  try {
    const row = await updateBrand(id, parsed.data);
    return ok(row);
  } catch (e) {
    if (e instanceof DomainError) return fail(e.status, e.code, e.message);
    throw e;
  }
}

export async function DELETE(_req: NextRequest, { params }: Ctx) {
  const { id } = await params;
  try {
    await softDeleteBrand(id);
    return new NextResponse(null, { status: 204 });
  } catch (e) {
    if (e instanceof DomainError) return fail(e.status, e.code, e.message);
    throw e;
  }
}
