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

import { brandKeys, deleteBrand } from "@/domains/brands/client";
import { ApiClientError } from "@/lib/api/fetcher";

export function DeleteBrandButton({ id, name }: { id: string; name: string }) {
  const [isPending, startTransition] = useTransition();

  const onConfirm = () => {
    startTransition(async () => {
      try {
        await deleteBrand(id);
      } catch (e) {
        toast.error(
          e instanceof ApiClientError
            ? e.message
            : "삭제 중 오류가 발생했습니다.",
        );
        return;
      }
      await mutate(brandKeys.list);
      toast.success(`'${name}' 브랜드를 삭제했습니다.`);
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
          <AlertDialogTitle>브랜드를 삭제할까요?</AlertDialogTitle>
          <AlertDialogDescription>
            '{name}' 브랜드를 삭제합니다. 목록에서 즉시 사라지며, 필요하면
            관리자가 복구할 수 있습니다.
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
