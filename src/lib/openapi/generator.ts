import { OpenApiGeneratorV31 } from "@asteasolutions/zod-to-openapi";

import { registry } from "./registry";

// Side-effect import: ensure all route registrations are loaded
import "./routes";

export function generateOpenApiDocument() {
  const generator = new OpenApiGeneratorV31(registry.definitions);
  return generator.generateDocument({
    openapi: "3.1.0",
    info: {
      title: "My Shop Admin API",
      version: "0.1.0",
      description: "어드민 운영용 내부 API.",
    },
    servers: [{ url: "/" }],
  });
}
