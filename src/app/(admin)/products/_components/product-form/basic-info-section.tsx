"use client";

import { Controller, useFormContext, useWatch } from "react-hook-form";
import useSWR from "swr";

import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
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
import { Textarea } from "@/components/ui/textarea";

import { brandKeys } from "@/domains/brands/client";
import type { Brand } from "@/domains/brands/schema";
import type { ProductInput } from "@/domains/products/schema";

const BRAND_NONE = "__none__";

export function BasicInfoSection() {
  const form = useFormContext<ProductInput>();
  const { data: brands } = useSWR<Brand[]>(brandKeys.list);
  const optionGroups = useWatch({
    control: form.control,
    name: "optionGroups",
  });
  const hasOptions = (optionGroups ?? []).length > 0;

  return (
    <FieldSet>
      <FieldLegend>기본 정보</FieldLegend>
      <FieldGroup>
        <Controller
          name="name"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor={field.name}>상품명</FieldLabel>
              <Input
                {...field}
                id={field.name}
                placeholder="예: 무선 마우스"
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
                placeholder="wireless-mouse"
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
          name="brandId"
          control={form.control}
          render={({ field }) => (
            <Field>
              <FieldLabel htmlFor={field.name}>브랜드 (선택)</FieldLabel>
              <Select
                value={field.value ? field.value : BRAND_NONE}
                onValueChange={(v) => field.onChange(v === BRAND_NONE ? "" : v)}
              >
                <SelectTrigger id={field.name} className="w-full">
                  <SelectValue placeholder="브랜드를 선택하세요" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={BRAND_NONE}>— 미지정 —</SelectItem>
                  {(brands ?? []).map((b) => (
                    <SelectItem key={b.id} value={b.id}>
                      {b.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          )}
        />

        <Controller
          name="status"
          control={form.control}
          render={({ field }) => (
            <Field>
              <FieldLabel htmlFor={field.name}>상태</FieldLabel>
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id={field.name} className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="draft">임시</SelectItem>
                  <SelectItem value="active">판매중</SelectItem>
                  <SelectItem value="inactive">중지</SelectItem>
                </SelectContent>
              </Select>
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
                id={field.name}
                rows={5}
                placeholder="상품 설명"
                aria-invalid={fieldState.invalid}
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />

        <Controller
          name="basePrice"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor={field.name}>대표 가격 (원)</FieldLabel>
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
                min={0}
                aria-invalid={fieldState.invalid}
              />
              <FieldDescription>
                옵션이 있는 상품도 대표 가격을 입력하세요. (목록 표시용)
              </FieldDescription>
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />

        <Controller
          name="stock"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor={field.name}>재고</FieldLabel>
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
                min={0}
                disabled={hasOptions}
                aria-invalid={fieldState.invalid}
              />
              <FieldDescription>
                {hasOptions
                  ? "옵션이 있는 상품은 옵션별(variant) 재고를 사용합니다."
                  : "옵션이 없는 단순 상품의 재고입니다."}
              </FieldDescription>
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />

        <Controller
          name="isFeatured"
          control={form.control}
          render={({ field }) => (
            <Field orientation="horizontal">
              <Switch
                id={field.name}
                checked={field.value}
                onCheckedChange={field.onChange}
              />
              <FieldLabel htmlFor={field.name}>추천 상품</FieldLabel>
            </Field>
          )}
        />
      </FieldGroup>
    </FieldSet>
  );
}
