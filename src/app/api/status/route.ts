import { NextResponse } from "next/server";
import { resolveProvider } from "@/lib/llm";

export async function GET() {
  const serverProvider = resolveProvider(undefined);
  return NextResponse.json({
    hasServerProvider: Boolean(serverProvider),
    serverProviderName: serverProvider?.provider ?? null,
    serverModel: serverProvider?.model ?? null,
  });
}
