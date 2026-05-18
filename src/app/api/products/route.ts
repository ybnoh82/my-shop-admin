import type { NextRequest } from "next/server";

import { createProduct } from "@/domains/products/mutations";
import { listProducts } from "@/domains/products/queries";
import {
  productInputSchema,
  productListQuerySchema,
} from "@/domains/products/schema";
import { badRequestFromZod, fail, ok } from "@/lib/api/response";
import { DomainError } from "@/lib/errors";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const parsed = productListQuerySchema.safeParse({
    q: sp.get("q") ?? undefined,
    status: sp.get("status") ?? undefined,
    brandId: sp.get("brandId") ?? undefined,
    page: sp.get("page") ? Number(sp.get("page")) : undefined,
    pageSize: sp.get("pageSize") ? Number(sp.get("pageSize")) : undefined,
  });
  if (!parsed.success) return badRequestFromZod(parsed.error);

  const result = await listProducts(parsed.data);
  return ok(result);
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = productInputSchema.safeParse(body);
  if (!parsed.success) return badRequestFromZod(parsed.error);

  try {
    const row = await createProduct(parsed.data);
    return ok(row, { status: 201 });
  } catch (e) {
    if (e instanceof DomainError) return fail(e.status, e.code, e.message);
    throw e;
  }
}
