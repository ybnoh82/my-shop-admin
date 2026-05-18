"use client";

import { useTransition } from "react";

import { Trash2Icon } from "lucide-react";
import { toast } from "sonner";
import { mutate } from "swr";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

import { deleteProduct, productKeys } from "@/domains/products/client";
import { ApiClientError } from "@/lib/api/fetcher";

export function DeleteProductButton({
  id,
  name,
}: {
  id: string;
  name: string;
}) {
  const [isPending, startTransition] = useTransition();

  const onConfirm = () => {
    startTransition(async () => {
      try {
        await deleteProduct(id);
      } catch (e) {
        toast.error(
          e instanceof ApiClientError
            ? e.message
            : "삭제 중 오류가 발생했습니다.",
        );
        return;
      }
      // 목록의 모든 페이지 변형을 무효화 (key prefix로 매칭)
      await mutate(
        (key) =>
          typeof key === "string" && key.startsWith(productKeys.listPrefix),
        undefined,
        { revalidate: true },
      );
      toast.success(`'${name}' 상품을 삭제했습니다.`);
    });
  };

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="삭제">
          <Trash2Icon className="size-4" />
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>상품을 삭제할까요?</AlertDialogTitle>
          <AlertDialogDescription>
            '{name}' 상품을 삭제합니다. 옵션/이미지/카테고리 매핑은 함께
            정리됩니다.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>취소</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm} disabled={isPending}>
            {isPending ? "삭제 중..." : "삭제"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
