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

import { categoryKeys, deleteCategory } from "@/domains/categories/client";
import { ApiClientError } from "@/lib/api/fetcher";

export function DeleteCategoryButton({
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
        await deleteCategory(id);
      } catch (e) {
        toast.error(
          e instanceof ApiClientError
            ? e.message
            : "삭제 중 오류가 발생했습니다.",
        );
        return;
      }
      await mutate(categoryKeys.list);
      toast.success(`'${name}' 카테고리를 삭제했습니다.`);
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
          <AlertDialogTitle>카테고리를 삭제할까요?</AlertDialogTitle>
          <AlertDialogDescription>
            '{name}' 카테고리를 삭제합니다. 하위 카테고리가 있으면 삭제되지
            않습니다.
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
