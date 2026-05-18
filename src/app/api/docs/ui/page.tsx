"use client";

import { ApiReferenceReact } from "@scalar/api-reference-react";
import "@scalar/api-reference-react/style.css";

export default function ApiDocsUiPage() {
  return (
    <ApiReferenceReact
      configuration={{
        url: "/api/docs",
        hideClientButton: true,
      }}
    />
  );
}
