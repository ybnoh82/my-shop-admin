import { mutate } from "swr";

import { invalidateListByPrefix } from "@/lib/api/cache";
import { apiSend } from "@/lib/api/fetcher";

import type {
  ProductDetail,
  ProductInput,
  ProductListQuery,
  ProductListResponse,
} from "./schema";

export const productKeys = {
  list: (q: Partial<ProductListQuery> = {}) => {
    const params = new URLSearchParams();
    if (q.q) params.set("q", q.q);
    if (q.status) params.set("status", q.status);
    if (q.brandId) params.set("brandId", q.brandId);
    if (q.page) params.set("page", String(q.page));
    if (q.pageSize) params.set("pageSize", String(q.pageSize));
    const qs = params.toString();
    return qs ? `/api/products?${qs}` : "/api/products";
  },
  listPrefix: "/api/products",
  detail: (id: string) => `/api/products/${id}`,
};

export const createProduct = (input: ProductInput) =>
  apiSend<{ id: string }>(productKeys.listPrefix, "POST", input);

export const updateProduct = (id: string, input: ProductInput) =>
  apiSend<{ id: string }>(productKeys.detail(id), "PATCH", input);

export const deleteProduct = (id: string) =>
  apiSend<null>(productKeys.detail(id), "DELETE");

export async function invalidateProducts(opts: { detail?: string } = {}) {
  await invalidateListByPrefix(productKeys.listPrefix);
  if (opts.detail) await mutate(productKeys.detail(opts.detail));
}

export type { ProductDetail, ProductInput, ProductListResponse };
