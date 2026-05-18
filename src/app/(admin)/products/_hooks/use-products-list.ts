"use client";

import { useEffect, useState } from "react";

import {
  parseAsInteger,
  parseAsString,
  parseAsStringEnum,
  useQueryStates,
} from "nuqs";
import useSWR from "swr";

import { brandKeys } from "@/domains/brands/client";
import type { Brand } from "@/domains/brands/schema";
import { productKeys } from "@/domains/products/client";
import type {
  ProductListResponse,
  ProductStatus,
} from "@/domains/products/schema";
import type { ApiClientError } from "@/lib/api/fetcher";

const PAGE_SIZE = 20;
const productStatusValues: ProductStatus[] = ["draft", "active", "inactive"];

export function useProductsList() {
  const [filters, setFilters] = useQueryStates(
    {
      q: parseAsString.withDefault(""),
      status: parseAsStringEnum<ProductStatus>(productStatusValues),
      brandId: parseAsString,
      page: parseAsInteger.withDefault(1),
    },
    { history: "push", clearOnDefault: true },
  );
  const { q, status, brandId, page } = filters;

  const [qInput, setQInput] = useState(q);
  useEffect(() => {
    setQInput(q);
  }, [q]);

  const key = productKeys.list({
    q,
    status: status ?? undefined,
    brandId: brandId ?? undefined,
    page,
    pageSize: PAGE_SIZE,
  });
  const { data, error, isLoading } = useSWR<
    ProductListResponse,
    ApiClientError
  >(key);

  const { data: brands } = useSWR<Brand[]>(brandKeys.list);

  const totalPages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;

  const submitSearch = () => {
    void setFilters({ q: qInput.trim(), page: 1 });
  };

  const setStatus = (next: ProductStatus | null) => {
    void setFilters({ status: next, page: 1 });
  };

  const setBrandId = (next: string | null) => {
    void setFilters({ brandId: next, page: 1 });
  };

  const setPage = (next: number) => {
    void setFilters({ page: next });
  };

  return {
    filters,
    qInput,
    setQInput,
    submitSearch,
    setStatus,
    setBrandId,
    setPage,
    pageSize: PAGE_SIZE,
    totalPages,
    data,
    brands: brands ?? [],
    isLoading,
    error,
  };
}
