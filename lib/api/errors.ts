import * as Sentry from "@sentry/nextjs";
import { NextResponse } from "next/server";

/** Log + report a handled API failure, then return JSON. */
export function apiFail(
  route: string,
  error: unknown,
  message: string,
  status = 502
) {
  console.error(`[${route}]`, error);
  Sentry.captureException(error, { extra: { route } });
  return NextResponse.json({ error: message }, { status });
}
