import { NextResponse } from "next/server";

import { generateOpenApiDocument } from "@/lib/openapi/generator";

export function GET() {
  return NextResponse.json(generateOpenApiDocument());
}
