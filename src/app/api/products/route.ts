import type { NextRequest } from "next/server";

import { createProduct } from "@/domains/products/mutations";
import { listProducts } from "@/domains/products/queries";
import {
  productInputSchema,
  productListQuerySchema,
} from "@/domains/products/schema";
import { parseQuery } from "@/lib/api/parseQuery";
import { badRequestFromZod, fail, ok } from "@/lib/api/response";
import { DomainError } from "@/lib/errors";

export async function GET(req: NextRequest) {
  const parsed = parseQuery(req.nextUrl.searchParams, productListQuerySchema);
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
