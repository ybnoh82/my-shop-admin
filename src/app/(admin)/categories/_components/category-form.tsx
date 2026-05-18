"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import useSWR, { mutate } from "swr";

import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";

import {
  categoryKeys,
  createCategory,
  updateCategory,
} from "@/domains/categories/client";
import {
  type Category,
  type CategoryInput,
  categoryInputSchema,
} from "@/domains/categories/schema";
import { ApiClientError } from "@/lib/api/fetcher";

type Props =
  | { mode: "create"; categoryId?: undefined; defaultValues: CategoryInput }
  | { mode: "edit"; categoryId: string; defaultValues: CategoryInput };

const ROOT_VALUE = "__root__";

export function CategoryForm({ mode, categoryId, defaultValues }: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const { data: all } = useSWR<Category[]>(categoryKeys.list);

  const form = useForm<CategoryInput>({
    resolver: zodResolver(categoryInputSchema),
    defaultValues,
    mode: "onChange",
  });

  // 부모 후보: 수정 모드면 자기 + 자손 제외
  const current =
    mode === "edit" ? all?.find((c) => c.id === categoryId) : null;
  const parentOptions = (all ?? []).filter((c) => {
    if (!current) return true;
    if (c.id === current.id) return false;
    if (c.path === current.path) return false;
    return !c.path.startsWith(`${current.path}/`);
  });

  const onSubmit = form.handleSubmit((values) => {
    startTransition(async () => {
      try {
        if (mode === "create") {
          await createCategory(values);
        } else {
          await updateCategory(categoryId, values);
        }
      } catch (e) {
        toast.error(
          e instanceof ApiClientError
            ? e.message
            : "요청 중 오류가 발생했습니다.",
        );
        return;
      }

      await mutate(categoryKeys.list);
      if (mode === "edit") await mutate(categoryKeys.detail(categoryId));

      toast.success(
        mode === "create"
          ? "카테고리를 등록했습니다."
          : "카테고리를 수정했습니다.",
      );
      router.push("/categories");
    });
  });

  const submitting = isPending || form.formState.isSubmitting;

  return (
    <form onSubmit={onSubmit} noValidate>
      <FieldGroup>
        <Controller
          name="parentId"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor={field.name}>상위 카테고리</FieldLabel>
              <Select
                value={field.value ? field.value : ROOT_VALUE}
                onValueChange={(v) => field.onChange(v === ROOT_VALUE ? "" : v)}
              >
                <SelectTrigger id={field.name} className="w-full">
                  <SelectValue placeholder="상위 카테고리를 선택하세요" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ROOT_VALUE}>— 최상위 —</SelectItem>
                  {parentOptions.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {"·  ".repeat(c.depth)}
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FieldDescription>
                선택하지 않으면 최상위 카테고리가 됩니다.
              </FieldDescription>
            </Field>
          )}
        />

        <Controller
          name="name"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor={field.name}>이름</FieldLabel>
              <Input
                {...field}
                id={field.name}
                placeholder="예: 노트북"
                aria-invalid={fieldState.invalid}
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />

        <Controller
          name="slug"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor={field.name}>슬러그</FieldLabel>
              <Input
                {...field}
                id={field.name}
                placeholder="laptops"
                autoComplete="off"
                aria-invalid={fieldState.invalid}
              />
              <FieldDescription>
                같은 상위 카테고리 안에서 유일해야 합니다.
              </FieldDescription>
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />

        <Controller
          name="sortOrder"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor={field.name}>정렬 순서</FieldLabel>
              <Input
                id={field.name}
                name={field.name}
                ref={field.ref}
                onBlur={field.onBlur}
                value={Number.isFinite(field.value) ? field.value : ""}
                onChange={(e) => {
                  const v = e.target.valueAsNumber;
                  field.onChange(Number.isNaN(v) ? 0 : v);
                }}
                type="number"
                inputMode="numeric"
                aria-invalid={fieldState.invalid}
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />

        <Controller
          name="isActive"
          control={form.control}
          render={({ field }) => (
            <Field orientation="horizontal">
              <Switch
                id={field.name}
                checked={field.value}
                onCheckedChange={field.onChange}
              />
              <FieldLabel htmlFor={field.name}>활성화</FieldLabel>
            </Field>
          )}
        />

        <Field orientation="horizontal" className="justify-end">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.push("/categories")}
            disabled={submitting}
          >
            취소
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting ? "저장 중..." : mode === "create" ? "등록" : "수정"}
          </Button>
        </Field>
      </FieldGroup>
    </form>
  );
}
