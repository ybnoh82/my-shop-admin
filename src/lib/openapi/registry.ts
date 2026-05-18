import { OpenAPIRegistry } from "@asteasolutions/zod-to-openapi";

import { z } from "@/lib/zod";

export const registry = new OpenAPIRegistry();

export { z };
