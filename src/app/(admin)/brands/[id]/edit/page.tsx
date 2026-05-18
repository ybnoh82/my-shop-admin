"use client";

import { notFound, useParams } from "next/navigation";

import useSWR from "swr";

import { Skeleton } from "@/components/ui/skeleton";

import { brandKeys } from "@/domains/brands/client";
import type { Brand } from "@/domains/brands/schema";
import type { ApiClientError } from "@/lib/api/fetcher";

import { BrandForm } from "../../_components/brand-form";

export default function EditBrandPage() {
  const { id } = useParams<{ id: string }>();
  const { data, error, isLoading } = useSWR<Brand, ApiClientError>(
    brandKeys.detail(id),
  );

  if (error?.status === 404) {
    notFound();
  }

  return (
    <div className="mx-auto w-full max-w-2xl p-6">
      <header className="mb-6">
        <h1 className="font-semibold text-2xl">브랜드 수정</h1>
      </header>

      {isLoading || !data ? (
        <div className="space-y-4">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      ) : (
        <BrandForm
          mode="edit"
          brandId={data.id}
          defaultValues={{
            name: data.name,
            slug: data.slug,
            logoUrl: data.logoUrl ?? "",
            description: data.description ?? "",
            isActive: data.isActive,
            sortOrder: data.sortOrder,
          }}
        />
      )}
    </div>
  );
}
