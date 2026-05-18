import { mutate } from "swr";

import { apiSend } from "@/lib/api/fetcher";

import type { Brand, BrandInput } from "./schema";

export const brandKeys = {
  list: "/api/brands",
  detail: (id: string) => `/api/brands/${id}`,
};

export const createBrand = (input: BrandInput) =>
  apiSend<Brand>(brandKeys.list, "POST", input);

export const updateBrand = (id: string, input: BrandInput) =>
  apiSend<Brand>(brandKeys.detail(id), "PATCH", input);

export const deleteBrand = (id: string) =>
  apiSend<null>(brandKeys.detail(id), "DELETE");

export async function invalidateBrands(opts: { detail?: string } = {}) {
  await mutate(brandKeys.list);
  if (opts.detail) await mutate(brandKeys.detail(opts.detail));
}
