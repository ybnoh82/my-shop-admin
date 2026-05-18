"use client";

import { useMemo } from "react";
import { notFound, useParams } from "next/navigation";

import useSWR from "swr";

import { Skeleton } from "@/components/ui/skeleton";

import { productKeys } from "@/domains/products/client";
import type { ProductDetail, ProductInput } from "@/domains/products/schema";
import type { ApiClientError } from "@/lib/api/fetcher";

import { ProductForm } from "../../_components/product-form";

function detailToInput(d: ProductDetail): ProductInput {
  // optionValue.id → input.key (key를 ID로 사용해 수정 시 일관성 유지)
  return {
    brandId: d.brandId ?? "",
    name: d.name,
    slug: d.slug,
    description: d.description,
    status: d.status,
    basePrice: d.basePrice,
    stock: d.stock,
    isFeatured: d.isFeatured,
    categoryIds: d.categoryIds,
    images: d.images.map((i) => ({
      url: i.url,
      alt: i.alt ?? "",
      sortOrder: i.sortOrder,
      isThumbnail: i.isThumbnail,
    })),
    optionGroups: d.optionGroups.map((g) => ({
      name: g.name,
      sortOrder: g.sortOrder,
      values: g.values.map((v) => ({
        key: v.id,
        value: v.value,
        sortOrder: v.sortOrder,
      })),
    })),
    variants: d.variants.map((v) => ({
      optionValueKeys: v.optionValueIds,
      sku: v.sku,
      price: v.price,
      stock: v.stock,
      isActive: v.isActive,
    })),
  };
}

export default function EditProductPage() {
  const { id } = useParams<{ id: string }>();
  const { data, error, isLoading } = useSWR<ProductDetail, ApiClientError>(
    productKeys.detail(id),
  );

  const defaults = useMemo(() => (data ? detailToInput(data) : null), [data]);

  if (error?.status === 404) notFound();

  return (
    <div className="mx-auto w-full max-w-4xl p-6">
      <header className="mb-6">
        <h1 className="font-semibold text-2xl">상품 수정</h1>
      </header>

      {isLoading || !defaults || !data ? (
        <div className="space-y-4">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-48 w-full" />
        </div>
      ) : (
        <ProductForm mode="edit" productId={data.id} defaultValues={defaults} />
      )}
    </div>
  );
}
