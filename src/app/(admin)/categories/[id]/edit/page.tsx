"use client";

import { notFound, useParams } from "next/navigation";

import useSWR from "swr";

import { Skeleton } from "@/components/ui/skeleton";

import { categoryKeys } from "@/domains/categories/client";
import type { Category } from "@/domains/categories/schema";
import type { ApiClientError } from "@/lib/api/fetcher";

import { CategoryForm } from "../../_components/category-form";

export default function EditCategoryPage() {
  const { id } = useParams<{ id: string }>();
  const { data, error, isLoading } = useSWR<Category, ApiClientError>(
    categoryKeys.detail(id),
  );

  if (error?.status === 404) notFound();

  return (
    <div className="mx-auto w-full max-w-2xl p-6">
      <header className="mb-6">
        <h1 className="font-semibold text-2xl">카테고리 수정</h1>
      </header>

      {isLoading || !data ? (
        <div className="space-y-4">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      ) : (
        <CategoryForm
          mode="edit"
          categoryId={data.id}
          defaultValues={{
            parentId: data.parentId ?? "",
            name: data.name,
            slug: data.slug,
            isActive: data.isActive,
            sortOrder: data.sortOrder,
          }}
        />
      )}
    </div>
  );
}
