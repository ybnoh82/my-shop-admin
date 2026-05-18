"use client";

import Link from "next/link";

import { PencilIcon, PlusIcon } from "lucide-react";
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

import { brandKeys } from "@/domains/brands/client";
import type { Brand } from "@/domains/brands/schema";
import type { ApiClientError } from "@/lib/api/fetcher";

import { DeleteBrandButton } from "./_components/delete-brand-button";

export default function BrandsPage() {
  const { data, error, isLoading } = useSWR<Brand[], ApiClientError>(
    brandKeys.list,
  );

  return (
    <div className="p-6">
      <header className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="font-semibold text-2xl">브랜드</h1>
          <p className="mt-1 text-muted-foreground text-sm">
            상품에 연결할 브랜드를 관리합니다.
          </p>
        </div>
        <Button asChild>
          <Link href="/brands/new">
            <PlusIcon className="size-4" />
            브랜드 등록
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
                <TableHead>브랜드명</TableHead>
                <TableHead>슬러그</TableHead>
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
                    등록된 브랜드가 없습니다.
                  </TableCell>
                </TableRow>
              ) : (
                data.map((b) => (
                  <TableRow key={b.id}>
                    <TableCell className="font-medium">{b.name}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {b.slug}
                    </TableCell>
                    <TableCell className="text-center">
                      {b.isActive ? (
                        <Badge variant="secondary">활성</Badge>
                      ) : (
                        <Badge variant="outline">비활성</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {b.sortOrder}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="icon" asChild>
                        <Link href={`/brands/${b.id}/edit`} aria-label="수정">
                          <PencilIcon className="size-4" />
                        </Link>
                      </Button>
                      <DeleteBrandButton id={b.id} name={b.name} />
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
