"use client";

import { useEffect, useMemo } from "react";

import { PlusIcon, Trash2Icon } from "lucide-react";
import {
  Controller,
  useFieldArray,
  useFormContext,
  useWatch,
} from "react-hook-form";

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
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import type { ProductInput } from "@/domains/products/schema";

type VariantInput = ProductInput["variants"][number];

function cartesian(groups: ProductInput["optionGroups"]): string[][] {
  if (groups.length === 0) return [];
  let combos: string[][] = [[]];
  for (const g of groups) {
    const next: string[][] = [];
    for (const combo of combos) {
      for (const v of g.values) {
        next.push([...combo, v.key]);
      }
    }
    combos = next;
  }
  return combos;
}

function OptionGroupRow({
  groupIndex,
  onRemove,
}: {
  groupIndex: number;
  onRemove: () => void;
}) {
  const form = useFormContext<ProductInput>();
  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: `optionGroups.${groupIndex}.values`,
  });

  return (
    <div className="space-y-3 rounded-md border p-4">
      <div className="flex items-center gap-2">
        <Controller
          name={`optionGroups.${groupIndex}.name`}
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid} className="flex-1">
              <FieldLabel htmlFor={field.name}>옵션 그룹명</FieldLabel>
              <Input
                {...field}
                id={field.name}
                placeholder="예: 색상"
                aria-invalid={fieldState.invalid}
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={onRemove}
          aria-label="옵션 그룹 삭제"
        >
          <Trash2Icon className="size-4" />
        </Button>
      </div>

      <div className="space-y-2">
        <FieldLabel>옵션값</FieldLabel>
        {fields.map((item, vi) => (
          <div key={item.id} className="flex items-center gap-2">
            <Controller
              name={`optionGroups.${groupIndex}.values.${vi}.value`}
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid} className="flex-1">
                  <Input
                    {...field}
                    placeholder="예: 빨강"
                    aria-invalid={fieldState.invalid}
                  />
                  {fieldState.invalid && (
                    <FieldError errors={[fieldState.error]} />
                  )}
                </Field>
              )}
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => remove(vi)}
              disabled={fields.length <= 1}
              aria-label="옵션값 삭제"
            >
              <Trash2Icon className="size-4" />
            </Button>
          </div>
        ))}
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() =>
            append({
              key: crypto.randomUUID(),
              value: "",
              sortOrder: fields.length,
            })
          }
        >
          <PlusIcon className="size-4" />
          옵션값 추가
        </Button>
      </div>
    </div>
  );
}

function VariantsTable() {
  const form = useFormContext<ProductInput>();
  const variants = useWatch({ control: form.control, name: "variants" });
  const optionGroups = useWatch({
    control: form.control,
    name: "optionGroups",
  });

  const valueLookup = useMemo(() => {
    const m = new Map<string, string>();
    for (const g of optionGroups ?? []) {
      for (const v of g.values) m.set(v.key, v.value);
    }
    return m;
  }, [optionGroups]);

  if (!variants || variants.length === 0) {
    return (
      <p className="rounded-md border border-dashed p-6 text-center text-muted-foreground text-sm">
        옵션 그룹을 추가하면 옵션값 조합에 따라 variants가 자동으로 생성됩니다.
      </p>
    );
  }

  return (
    <div className="overflow-x-auto rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>옵션 조합</TableHead>
            <TableHead className="w-40">SKU</TableHead>
            <TableHead className="w-32 text-right">가격</TableHead>
            <TableHead className="w-24 text-right">재고</TableHead>
            <TableHead className="w-20 text-center">활성</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {variants.map((v, vi) => (
            <TableRow key={v.optionValueKeys.join("|")}>
              <TableCell className="text-sm">
                {v.optionValueKeys
                  .map((k) => valueLookup.get(k) ?? "?")
                  .join(" / ")}
              </TableCell>
              <TableCell>
                <Controller
                  name={`variants.${vi}.sku`}
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <Input
                        {...field}
                        placeholder="SKU-001"
                        aria-invalid={fieldState.invalid}
                      />
                      {fieldState.invalid && (
                        <FieldError errors={[fieldState.error]} />
                      )}
                    </Field>
                  )}
                />
              </TableCell>
              <TableCell>
                <Controller
                  name={`variants.${vi}.price`}
                  control={form.control}
                  render={({ field }) => (
                    <Input
                      value={Number.isFinite(field.value) ? field.value : ""}
                      onChange={(e) => {
                        const n = e.target.valueAsNumber;
                        field.onChange(Number.isNaN(n) ? 0 : n);
                      }}
                      type="number"
                      inputMode="numeric"
                      min={0}
                      className="text-right"
                    />
                  )}
                />
              </TableCell>
              <TableCell>
                <Controller
                  name={`variants.${vi}.stock`}
                  control={form.control}
                  render={({ field }) => (
                    <Input
                      value={Number.isFinite(field.value) ? field.value : ""}
                      onChange={(e) => {
                        const n = e.target.valueAsNumber;
                        field.onChange(Number.isNaN(n) ? 0 : n);
                      }}
                      type="number"
                      inputMode="numeric"
                      min={0}
                      className="text-right"
                    />
                  )}
                />
              </TableCell>
              <TableCell className="text-center">
                <Controller
                  name={`variants.${vi}.isActive`}
                  control={form.control}
                  render={({ field }) => (
                    <Switch
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  )}
                />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

export function OptionsAndVariantsSection() {
  const form = useFormContext<ProductInput>();
  const {
    fields: groupFields,
    append: appendGroup,
    remove: removeGroup,
  } = useFieldArray({
    control: form.control,
    name: "optionGroups",
  });

  const { getValues, setValue } = form;
  const watchedGroups = useWatch({
    control: form.control,
    name: "optionGroups",
  });
  const snapshot = JSON.stringify(watchedGroups ?? []);

  // 옵션 그룹/값 변경 시 variants 자동 동기화 (기존 SKU/가격/재고 보존)
  // snapshot은 watchedGroups의 직렬화로, 옵션 변경 감지용 트리거임
  // biome-ignore lint/correctness/useExhaustiveDependencies: snapshot가 변경 감지 키
  useEffect(() => {
    const groups = getValues("optionGroups");
    const current = getValues("variants");

    if (groups.length === 0) {
      if (current.length > 0) {
        setValue("variants", [], { shouldDirty: true });
      }
      return;
    }

    const combos = cartesian(groups);
    const newVariants: VariantInput[] = combos.map((combo) => {
      const existing = current.find(
        (v) =>
          v.optionValueKeys.length === combo.length &&
          v.optionValueKeys.every((k, idx) => k === combo[idx]),
      );
      if (existing) return existing;
      return {
        optionValueKeys: combo,
        sku: "",
        price: getValues("basePrice") ?? 0,
        stock: 0,
        isActive: true,
      };
    });

    const sameLength = newVariants.length === current.length;
    const sameOrder =
      sameLength &&
      newVariants.every(
        (nv, i) =>
          nv.optionValueKeys.join("|") === current[i].optionValueKeys.join("|"),
      );
    if (!sameOrder) {
      setValue("variants", newVariants, { shouldDirty: true });
    }
  }, [snapshot, getValues, setValue]);

  return (
    <FieldSet>
      <FieldLegend>옵션 / Variants</FieldLegend>
      <FieldDescription>
        옵션 그룹(예: 색상, 사이즈)을 추가하면 옵션값 조합에 따라 variants가
        자동 생성됩니다. SKU/가격/재고는 variants 표에서 입력하세요.
      </FieldDescription>

      <FieldGroup>
        {groupFields.map((g, gi) => (
          <OptionGroupRow
            key={g.id}
            groupIndex={gi}
            onRemove={() => removeGroup(gi)}
          />
        ))}

        <Button
          type="button"
          variant="outline"
          size="sm"
          className="w-fit"
          onClick={() =>
            appendGroup({
              name: "",
              sortOrder: groupFields.length,
              values: [
                {
                  key: crypto.randomUUID(),
                  value: "",
                  sortOrder: 0,
                },
              ],
            })
          }
        >
          <PlusIcon className="size-4" />
          옵션 그룹 추가
        </Button>

        <Field>
          <FieldLabel>Variants</FieldLabel>
          <VariantsTable />
        </Field>
      </FieldGroup>
    </FieldSet>
  );
}
