"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";

import { zodResolver } from "@hookform/resolvers/zod";
import { FormProvider, useForm } from "react-hook-form";
import { toast } from "sonner";
import { mutate } from "swr";

import { Button } from "@/components/ui/button";
import { Field, FieldGroup } from "@/components/ui/field";
import { Separator } from "@/components/ui/separator";

import {
  createProduct,
  productKeys,
  updateProduct,
} from "@/domains/products/client";
import {
  type ProductInput,
  productInputSchema,
} from "@/domains/products/schema";
import { ApiClientError } from "@/lib/api/fetcher";

import { BasicInfoSection } from "./product-form/basic-info-section";
import { CategoriesSection } from "./product-form/categories-section";
import { ImagesSection } from "./product-form/images-section";
import { OptionsAndVariantsSection } from "./product-form/options-and-variants-section";

type Props =
  | { mode: "create"; productId?: undefined; defaultValues: ProductInput }
  | { mode: "edit"; productId: string; defaultValues: ProductInput };

export function ProductForm({ mode, productId, defaultValues }: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const form = useForm<ProductInput>({
    resolver: zodResolver(productInputSchema),
    defaultValues,
    mode: "onChange",
  });

  const onSubmit = form.handleSubmit((values) => {
    startTransition(async () => {
      try {
        if (mode === "create") {
          await createProduct(values);
        } else {
          await updateProduct(productId, values);
        }
      } catch (e) {
        toast.error(
          e instanceof ApiClientError
            ? e.message
            : "요청 중 오류가 발생했습니다.",
        );
        return;
      }

      await mutate(
        (key) =>
          typeof key === "string" && key.startsWith(productKeys.listPrefix),
        undefined,
        { revalidate: true },
      );
      if (mode === "edit") await mutate(productKeys.detail(productId));

      toast.success(
        mode === "create" ? "상품을 등록했습니다." : "상품을 수정했습니다.",
      );
      router.push("/products");
    });
  });

  const submitting = isPending || form.formState.isSubmitting;

  return (
    <FormProvider {...form}>
      <form onSubmit={onSubmit} noValidate>
        <FieldGroup className="gap-8">
          <BasicInfoSection />
          <Separator />
          <CategoriesSection />
          <Separator />
          <ImagesSection />
          <Separator />
          <OptionsAndVariantsSection />

          <Field orientation="horizontal" className="justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push("/products")}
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
    </FormProvider>
  );
}
