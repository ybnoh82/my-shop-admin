import type { NextRequest } from "next/server";

import { createBrand } from "@/domains/brands/mutations";
import { listBrands } from "@/domains/brands/queries";
import { brandInputSchema } from "@/domains/brands/schema";
import { badRequestFromZod, fail, ok } from "@/lib/api/response";
import { DomainError } from "@/lib/errors";

export async function GET() {
  const rows = await listBrands();
  return ok(rows);
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = brandInputSchema.safeParse(body);
  if (!parsed.success) return badRequestFromZod(parsed.error);

  try {
    const row = await createBrand(parsed.data);
    return ok(row, { status: 201 });
  } catch (e) {
    if (e instanceof DomainError) return fail(e.status, e.code, e.message);
    throw e;
  }
}
