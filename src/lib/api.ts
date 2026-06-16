import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { AppError } from "@/lib/errors";

// Consistent API envelope: { success, data, error }
export interface ApiResponse<T> {
  success: boolean;
  data: T | null;
  error: { code: string; message: string; details?: unknown } | null;
}

export function ok<T>(data: T, status = 200): NextResponse<ApiResponse<T>> {
  return NextResponse.json({ success: true, data, error: null }, { status });
}

export function fail(
  code: string,
  message: string,
  status: number,
  details?: unknown,
): NextResponse<ApiResponse<never>> {
  return NextResponse.json(
    { success: false, data: null, error: { code, message, details } },
    { status },
  );
}

// Wrap a route handler: convert thrown typed errors into the standard envelope.
export function handle<T>(
  fn: () => Promise<NextResponse<ApiResponse<T>>>,
): Promise<NextResponse<ApiResponse<T>>> {
  return fn().catch((err: unknown) => {
    if (err instanceof ZodError) {
      return fail("VALIDATION_ERROR", "Invalid input", 422, err.flatten());
    }
    if (err instanceof AppError) {
      return fail(err.code, err.message, err.status);
    }
    console.error("[api] unhandled error:", err);
    return fail("INTERNAL_ERROR", "Something went wrong", 500);
  });
}
