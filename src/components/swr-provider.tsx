"use client";

import type { ReactNode } from "react";

import { SWRConfig } from "swr";

import { fetcher } from "@/lib/api/fetcher";

export function SwrProvider({ children }: { children: ReactNode }) {
  return (
    <SWRConfig
      value={{
        fetcher,
        revalidateOnFocus: false,
        shouldRetryOnError: false,
      }}
    >
      {children}
    </SWRConfig>
  );
}
