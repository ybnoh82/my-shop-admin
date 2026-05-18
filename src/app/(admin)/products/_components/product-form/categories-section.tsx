"use client";

import { ChevronRightIcon } from "lucide-react";
import { Controller, useFormContext } from "react-hook-form";
import useSWR from "swr";

import { Checkbox } from "@/components/ui/checkbox";
import { FieldDescription, FieldLegend, FieldSet } from "@/components/ui/field";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";

import { categoryKeys } from "@/domains/categories/client";
import type { Category } from "@/domains/categories/schema";
import type { ProductInput } from "@/domains/products/schema";

export function CategoriesSection() {
  const form = useFormContext<ProductInput>();
  const { data, isLoading } = useSWR<Category[]>(categoryKeys.list);

  return (
    <FieldSet>
      <FieldLegend>카테고리 (선택)</FieldLegend>
      <FieldDescription>
        상품이 속할 카테고리를 모두 선택하세요. 트리에서 다중 선택 가능합니다.
      </FieldDescription>

      <Controller
        name="categoryIds"
        control={form.control}
        render={({ field }) => {
          const selected = new Set(field.value);
          const toggle = (id: string) => {
            const next = new Set(selected);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            field.onChange(Array.from(next));
          };
          return (
            <ScrollArea className="h-64 rounded-md border">
              <div className="p-3">
                {isLoading ? (
                  <div className="space-y-2">
                    <Skeleton className="h-6 w-full" />
                    <Skeleton className="h-6 w-3/4" />
                    <Skeleton className="h-6 w-2/3" />
                  </div>
                ) : !data || data.length === 0 ? (
                  <p className="text-muted-foreground text-sm">
                    등록된 카테고리가 없습니다.
                  </p>
                ) : (
                  data.map((c) => (
                    <label
                      key={c.id}
                      htmlFor={`cat-${c.id}`}
                      className="flex cursor-pointer items-center gap-2 rounded px-1 py-1 hover:bg-muted"
                      style={{ paddingLeft: `${4 + c.depth * 16}px` }}
                    >
                      <Checkbox
                        id={`cat-${c.id}`}
                        checked={selected.has(c.id)}
                        onCheckedChange={() => toggle(c.id)}
                      />
                      {c.depth > 0 && (
                        <ChevronRightIcon className="size-3 text-muted-foreground" />
                      )}
                      <span className="text-sm">{c.name}</span>
                      <span className="ml-auto font-mono text-muted-foreground text-xs">
                        {c.path}
                      </span>
                    </label>
                  ))
                )}
              </div>
            </ScrollArea>
          );
        }}
      />
    </FieldSet>
  );
}
