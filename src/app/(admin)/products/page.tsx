"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";

import { PencilIcon, PlusIcon, SearchIcon } from "lucide-react";
import useSWR from "swr";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
import { productKeys } from "@/domains/products/client";
import type {
  ProductListResponse,
  ProductStatus,
} from "@/domains/products/schema";
import type { ApiClientError } from "@/lib/api/fetcher";
import { formatKRW } from "@/lib/format";

import { DeleteProductButton } from "./_components/delete-product-button";

const ALL_BRAND = "__all__";
const ALL_STATUS = "__all__";

const statusLabel: Record<ProductStatus, string> = {
  draft: "임시",
  active: "판매중",
  inactive: "중지",
};

export default function ProductsPage() {
  const [qInput, setQInput] = useState("");
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<ProductStatus | undefined>(undefined);
  const [brandId, setBrandId] = useState<string | undefined>(undefined);
  const [page, setPage] = useState(1);
  const pageSize = 20;

  const key = productKeys.list({ q, status, brandId, page, pageSize });
  const { data, error, isLoading } = useSWR<
    ProductListResponse,
    ApiClientError
  >(key);

  const { data: brandsData } = useSWR<Brand[]>(brandKeys.list);

  const totalPages = data ? Math.max(1, Math.ceil(data.total / pageSize)) : 1;

  const applyFilters = (e: React.FormEvent) => {
    e.preventDefault();
    setQ(qInput.trim());
    setPage(1);
  };

  return (
    <div className="p-6">
      <header className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="font-semibold text-2xl">상품</h1>
          <p className="mt-1 text-muted-foreground text-sm">
            판매 상품과 옵션/재고를 관리합니다.
          </p>
        </div>
        <Button asChild>
          <Link href="/products/new">
            <PlusIcon className="size-4" />
            상품 등록
          </Link>
        </Button>
      </header>

      <form
        onSubmit={applyFilters}
        className="mb-4 flex flex-wrap items-center gap-2"
      >
        <div className="relative min-w-[200px] flex-1">
          <SearchIcon className="-translate-y-1/2 absolute top-1/2 left-2.5 size-4 text-muted-foreground" />
          <Input
            value={qInput}
            onChange={(e) => setQInput(e.target.value)}
            placeholder="상품명 검색"
            className="pl-8"
          />
        </div>
        <Select
          value={status ?? ALL_STATUS}
          onValueChange={(v) => {
            setStatus(v === ALL_STATUS ? undefined : (v as ProductStatus));
            setPage(1);
          }}
        >
          <SelectTrigger className="w-32">
            <SelectValue placeholder="상태" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL_STATUS}>전체 상태</SelectItem>
            <SelectItem value="draft">임시</SelectItem>
            <SelectItem value="active">판매중</SelectItem>
            <SelectItem value="inactive">중지</SelectItem>
          </SelectContent>
        </Select>
        <Select
          value={brandId ?? ALL_BRAND}
          onValueChange={(v) => {
            setBrandId(v === ALL_BRAND ? undefined : v);
            setPage(1);
          }}
        >
          <SelectTrigger className="w-44">
            <SelectValue placeholder="브랜드" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL_BRAND}>전체 브랜드</SelectItem>
            {(brandsData ?? []).map((b) => (
              <SelectItem key={b.id} value={b.id}>
                {b.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button type="submit" variant="secondary">
          검색
        </Button>
      </form>

      {error ? (
        <div className="rounded-md border border-destructive/40 bg-destructive/5 p-4 text-destructive text-sm">
          목록을 불러오지 못했습니다. ({error.message})
        </div>
      ) : (
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-16">이미지</TableHead>
                <TableHead>상품명</TableHead>
                <TableHead className="w-32">브랜드</TableHead>
                <TableHead className="w-24 text-center">상태</TableHead>
                <TableHead className="w-28 text-right">가격</TableHead>
                <TableHead className="w-20 text-right">재고</TableHead>
                <TableHead className="w-32 text-right">관리</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: skeleton placeholder
                  <TableRow key={i}>
                    <TableCell colSpan={7}>
                      <Skeleton className="h-10 w-full" />
                    </TableCell>
                  </TableRow>
                ))
              ) : !data || data.items.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={7}
                    className="h-32 text-center text-muted-foreground text-sm"
                  >
                    조건에 맞는 상품이 없습니다.
                  </TableCell>
                </TableRow>
              ) : (
                data.items.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell>
                      {p.thumbnailUrl ? (
                        <Image
                          src={p.thumbnailUrl}
                          alt={p.name}
                          width={40}
                          height={40}
                          unoptimized
                          className="size-10 rounded object-cover"
                        />
                      ) : (
                        <div className="size-10 rounded bg-muted" />
                      )}
                    </TableCell>
                    <TableCell className="font-medium">
                      <Link
                        href={`/products/${p.id}/edit`}
                        className="hover:underline"
                      >
                        {p.name}
                      </Link>
                      <div className="text-muted-foreground text-xs">
                        {p.slug}
                      </div>
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm">
                      {p.brandName ?? "-"}
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge
                        variant={
                          p.status === "active" ? "secondary" : "outline"
                        }
                      >
                        {statusLabel[p.status]}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatKRW(p.basePrice)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {p.stock}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="icon" asChild>
                        <Link href={`/products/${p.id}/edit`} aria-label="수정">
                          <PencilIcon className="size-4" />
                        </Link>
                      </Button>
                      <DeleteProductButton id={p.id} name={p.name} />
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      )}

      {data && data.total > pageSize && (
        <div className="mt-4 flex items-center justify-between text-sm">
          <div className="text-muted-foreground">
            총 {data.total}건 · {page} / {totalPages} 페이지
          </div>
          <Pagination className="m-0 w-auto">
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious
                  href="#"
                  onClick={(e) => {
                    e.preventDefault();
                    if (page > 1) setPage(page - 1);
                  }}
                  aria-disabled={page <= 1}
                />
              </PaginationItem>
              <PaginationItem>
                <PaginationNext
                  href="#"
                  onClick={(e) => {
                    e.preventDefault();
                    if (page < totalPages) setPage(page + 1);
                  }}
                  aria-disabled={page >= totalPages}
                />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        </div>
      )}
    </div>
  );
}
