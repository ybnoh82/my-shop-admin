"use client";

import { PlusIcon, Trash2Icon } from "lucide-react";
import { Controller, useFieldArray, useFormContext } from "react-hook-form";

import { Button } from "@/components/ui/button";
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
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

import type { ProductInput } from "@/domains/products/schema";

export function ImagesSection() {
  const form = useFormContext<ProductInput>();
  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "images",
  });

  const thumbnailIndex = fields.findIndex(
    (_, i) => form.getValues(`images.${i}.isThumbnail`) === true,
  );

  return (
    <FieldSet>
      <FieldLegend>이미지 (선택)</FieldLegend>
      <FieldDescription>
        이미지 URL을 추가하세요. 썸네일은 1개만 지정할 수 있습니다.
      </FieldDescription>

      <FieldGroup>
        <RadioGroup
          value={thumbnailIndex >= 0 ? String(thumbnailIndex) : ""}
          onValueChange={(v) => {
            const target = Number(v);
            const all = form.getValues("images");
            form.setValue(
              "images",
              all.map((img, j) => ({ ...img, isThumbnail: j === target })),
              { shouldDirty: true },
            );
          }}
        >
          {fields.map((item, i) => (
            <div key={item.id} className="rounded-md border p-3" data-row={i}>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-[1fr_180px_80px_auto_auto]">
                <Controller
                  name={`images.${i}.url`}
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor={field.name}>이미지 URL</FieldLabel>
                      <Input
                        {...field}
                        id={field.name}
                        type="url"
                        placeholder="https://..."
                        aria-invalid={fieldState.invalid}
                      />
                      {fieldState.invalid && (
                        <FieldError errors={[fieldState.error]} />
                      )}
                    </Field>
                  )}
                />
                <Controller
                  name={`images.${i}.alt`}
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor={field.name}>ALT</FieldLabel>
                      <Input
                        {...field}
                        id={field.name}
                        placeholder="이미지 설명"
                      />
                    </Field>
                  )}
                />
                <Controller
                  name={`images.${i}.sortOrder`}
                  control={form.control}
                  render={({ field }) => (
                    <Field>
                      <FieldLabel htmlFor={field.name}>순서</FieldLabel>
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
                      />
                    </Field>
                  )}
                />
                <Field>
                  <FieldLabel>썸네일</FieldLabel>
                  <div className="flex h-9 items-center">
                    <RadioGroupItem value={String(i)} aria-label="썸네일" />
                  </div>
                </Field>
                <Field>
                  <FieldLabel>&nbsp;</FieldLabel>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => remove(i)}
                    aria-label="이미지 삭제"
                  >
                    <Trash2Icon className="size-4" />
                  </Button>
                </Field>
              </div>
            </div>
          ))}
        </RadioGroup>

        <Button
          type="button"
          variant="outline"
          size="sm"
          className="w-fit"
          onClick={() =>
            append({
              url: "",
              alt: "",
              sortOrder: fields.length,
              isThumbnail: fields.length === 0,
            })
          }
        >
          <PlusIcon className="size-4" />
          이미지 추가
        </Button>
      </FieldGroup>
    </FieldSet>
  );
}
