"use client";

import Link from "next/link";

import { ChevronRightIcon, PencilIcon, PlusIcon } from "lucide-react";
import useSWR from "swr";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import { categoryKeys } from "@/domains/categories/client";
import type { Category } from "@/domains/categories/schema";
import type { ApiClientError } from "@/lib/api/fetcher";

import { DeleteCategoryButton } from "./_components/delete-category-button";

export default function CategoriesPage() {
  const { data, error, isLoading } = useSWR<Category[], ApiClientError>(
    categoryKeys.list,
  );

  return (
    <div className="p-6">
      <header className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="font-semibold text-2xl">카테고리</h1>
          <p className="mt-1 text-muted-foreground text-sm">
            상품 분류 트리를 관리합니다.
          </p>
        </div>
        <Button asChild>
          <Link href="/categories/new">
            <PlusIcon className="size-4" />
            카테고리 등록
          </Link>
        </Button>
      </header>

      {error ? (
        <div className="rounded-md border border-destructive/40 bg-destructive/5 p-4 text-destructive text-sm">
          목록을 불러오지 못했습니다. ({error.message})
        </div>
      ) : (
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>이름</TableHead>
                <TableHead>경로</TableHead>
                <TableHead className="w-24 text-center">상태</TableHead>
                <TableHead className="w-24 text-right">정렬</TableHead>
                <TableHead className="w-32 text-right">관리</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 3 }).map((_, i) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: skeleton placeholder
                  <TableRow key={i}>
                    <TableCell colSpan={5}>
                      <Skeleton className="h-6 w-full" />
                    </TableCell>
                  </TableRow>
                ))
              ) : !data || data.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={5}
                    className="h-32 text-center text-muted-foreground text-sm"
                  >
                    등록된 카테고리가 없습니다.
                  </TableCell>
                </TableRow>
              ) : (
                data.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell className="font-medium">
                      <span
                        className="inline-flex items-center gap-1"
                        style={{ paddingLeft: `${c.depth * 16}px` }}
                      >
                        {c.depth > 0 && (
                          <ChevronRightIcon className="size-3 text-muted-foreground" />
                        )}
                        {c.name}
                      </span>
                    </TableCell>
                    <TableCell className="font-mono text-muted-foreground text-xs">
                      {c.path}
                    </TableCell>
                    <TableCell className="text-center">
                      {c.isActive ? (
                        <Badge variant="secondary">활성</Badge>
                      ) : (
                        <Badge variant="outline">비활성</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {c.sortOrder}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="icon" asChild>
                        <Link
                          href={`/categories/${c.id}/edit`}
                          aria-label="수정"
                        >
                          <PencilIcon className="size-4" />
                        </Link>
                      </Button>
                      <DeleteCategoryButton id={c.id} name={c.name} />
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
