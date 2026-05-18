"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { mutate } from "swr";

import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

import { brandKeys, createBrand, updateBrand } from "@/domains/brands/client";
import { type BrandInput, brandInputSchema } from "@/domains/brands/schema";
import { ApiClientError } from "@/lib/api/fetcher";

type Props =
  | { mode: "create"; brandId?: undefined; defaultValues: BrandInput }
  | { mode: "edit"; brandId: string; defaultValues: BrandInput };

export function BrandForm({ mode, brandId, defaultValues }: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const form = useForm<BrandInput>({
    resolver: zodResolver(brandInputSchema),
    defaultValues,
    mode: "onChange",
  });

  const onSubmit = form.handleSubmit((values) => {
    startTransition(async () => {
      try {
        if (mode === "create") {
          await createBrand(values);
        } else {
          await updateBrand(brandId, values);
        }
      } catch (e) {
        if (e instanceof ApiClientError) {
          toast.error(e.message);
        } else {
          toast.error("요청 중 오류가 발생했습니다.");
        }
        return;
      }

      await mutate(brandKeys.list);
      if (mode === "edit" && brandId) {
        await mutate(brandKeys.detail(brandId));
      }

      toast.success(
        mode === "create" ? "브랜드를 등록했습니다." : "브랜드를 수정했습니다.",
      );
      router.push("/brands");
    });
  });

  const submitting = isPending || form.formState.isSubmitting;

  return (
    <form onSubmit={onSubmit} noValidate>
      <FieldGroup>
        <Controller
          name="name"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor={field.name}>브랜드명</FieldLabel>
              <Input
                {...field}
                id={field.name}
                placeholder="예: 나이키"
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
                placeholder="nike"
                autoComplete="off"
                aria-invalid={fieldState.invalid}
              />
              <FieldDescription>
                URL에 사용됩니다. 영소문자/숫자/하이픈만.
              </FieldDescription>
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />

        <Controller
          name="logoUrl"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor={field.name}>로고 URL (선택)</FieldLabel>
              <Input
                {...field}
                value={field.value ?? ""}
                id={field.name}
                type="url"
                placeholder="https://..."
                aria-invalid={fieldState.invalid}
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />

        <Controller
          name="description"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor={field.name}>설명 (선택)</FieldLabel>
              <Textarea
                {...field}
                value={field.value ?? ""}
                id={field.name}
                rows={4}
                placeholder="브랜드 소개"
                aria-invalid={fieldState.invalid}
              />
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
              <FieldDescription>
                숫자가 작을수록 먼저 노출됩니다.
              </FieldDescription>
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
            onClick={() => router.push("/brands")}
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
