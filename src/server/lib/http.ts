import { NextResponse } from "next/server";
import { ApiError, badRequest } from "./errors";

/** Success response: { data: ... } */
export function ok<T>(data: T, status = 200) {
  return NextResponse.json({ data }, { status });
}

/** Created response: { data: ... } with status 201. */
export function created<T>(data: T) {
  return ok(data, 201);
}

/** Error response: { error: "message" } */
export function fail(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

/** Read a JSON body and require it to be an object. */
export async function readJson(request: Request): Promise<Record<string, unknown>> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw badRequest("The request body must be valid JSON.");
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw badRequest("The request body must be an object.");
  }
  return body as Record<string, unknown>;
}

/** Read a multipart form body. */
export async function readForm(request: Request): Promise<FormData> {
  try {
    return await request.formData();
  } catch {
    throw badRequest("The request body must be form data.");
  }
}

function isMongoError(error: unknown): error is { code?: number; name?: string } {
  return typeof error === "object" && error !== null;
}

/**
 * Runs a route handler and turns known errors into JSON responses.
 * Unexpected errors are logged and hidden from the client.
 */
export async function handle(run: () => Promise<Response>): Promise<Response> {
  try {
    return await run();
  } catch (error) {
    if (error instanceof ApiError) return fail(error.message, error.status);
    if (isMongoError(error)) {
      if (error.code === 11000) return fail("That value is already in use.", 409);
      if (error.name === "ValidationError" || error.name === "CastError") {
        return fail("Some fields are not valid.", 400);
      }
    }
    console.error("[api] Unexpected error:", error);
    return fail("Something went wrong on the server.", 500);
  }
}
