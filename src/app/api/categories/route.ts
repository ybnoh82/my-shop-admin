import type { NextRequest } from "next/server";

import { createCategory } from "@/domains/categories/mutations";
import { listCategories } from "@/domains/categories/queries";
import { categoryInputSchema } from "@/domains/categories/schema";
import { badRequestFromZod, fail, ok } from "@/lib/api/response";
import { DomainError } from "@/lib/errors";

export async function GET() {
  const rows = await listCategories();
  return ok(rows);
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = categoryInputSchema.safeParse(body);
  if (!parsed.success) return badRequestFromZod(parsed.error);

  try {
    const row = await createCategory(parsed.data);
    return ok(row, { status: 201 });
  } catch (e) {
    if (e instanceof DomainError) return fail(e.status, e.code, e.message);
    throw e;
  }
}
