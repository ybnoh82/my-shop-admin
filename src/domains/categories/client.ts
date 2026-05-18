import { mutate } from "swr";

import { apiSend } from "@/lib/api/fetcher";

import type { Category, CategoryInput } from "./schema";

export const categoryKeys = {
  list: "/api/categories",
  detail: (id: string) => `/api/categories/${id}`,
};

export const createCategory = (input: CategoryInput) =>
  apiSend<Category>(categoryKeys.list, "POST", input);

export const updateCategory = (id: string, input: CategoryInput) =>
  apiSend<Category>(categoryKeys.detail(id), "PATCH", input);

export const deleteCategory = (id: string) =>
  apiSend<null>(categoryKeys.detail(id), "DELETE");

export async function invalidateCategories(opts: { detail?: string } = {}) {
  await mutate(categoryKeys.list);
  if (opts.detail) await mutate(categoryKeys.detail(opts.detail));
}
