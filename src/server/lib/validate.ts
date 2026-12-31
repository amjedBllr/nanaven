import { badRequest } from "./errors";

/** A username: 3 to 24 letters, numbers, or underscores. No email or phone. */
export const USERNAME_PATTERN = /^[a-zA-Z0-9_]{3,24}$/;
export const COLOR_PATTERN = /^#[0-9a-fA-F]{3,8}$/;

export interface TextOptions {
  min?: number;
  max?: number;
}

/** Require a non-empty text field. */
export function requireText(value: unknown, label: string, options: TextOptions = {}): string {
  if (typeof value !== "string") throw badRequest(`${label} is required.`);
  const text = value.trim();
  const min = options.min ?? 1;
  const max = options.max ?? 500;
  if (text.length < min) throw badRequest(`${label} is required.`);
  if (text.length > max) throw badRequest(`${label} must be ${max} characters or less.`);
  return text;
}

/** Read an optional text field. Returns undefined when the field is absent. */
export function optionalText(value: unknown, label: string, options: TextOptions = {}): string | undefined {
  if (value === undefined) return undefined;
  if (value === null) return "";
  if (typeof value !== "string") throw badRequest(`${label} must be text.`);
  const text = value.trim();
  const max = options.max ?? 2000;
  const min = options.min ?? 0;
  if (text.length < min) throw badRequest(`${label} must be at least ${min} characters.`);
  if (text.length > max) throw badRequest(`${label} must be ${max} characters or less.`);
  return text;
}

/** Normalize and check a username. Always stored in lowercase. */
export function readUsername(value: unknown): string {
  const username = requireText(value, "Username", { min: 3, max: 24 }).toLowerCase();
  if (!USERNAME_PATTERN.test(username)) {
    throw badRequest("Username must be 3 to 24 characters: letters, numbers, or underscores.");
  }
  return username;
}

/** Check a password. Never trim a password. */
export function readPassword(value: unknown): string {
  if (typeof value !== "string" || value.length < 6) {
    throw badRequest("Password must be at least 6 characters.");
  }
  if (value.length > 100) throw badRequest("Password must be 100 characters or less.");
  return value;
}

/** Read an optional hex color. */
export function optionalColor(value: unknown, label: string): string | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== "string" || !COLOR_PATTERN.test(value.trim())) {
    throw badRequest(`${label} must be a hex color.`);
  }
  return value.trim();
}

/** Read an optional number inside a range. */
export function optionalNumber(value: unknown, label: string, min: number, max: number): number | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== "number" || !Number.isFinite(value) || value < min || value > max) {
    throw badRequest(`${label} must be a number between ${min} and ${max}.`);
  }
  return value;
}

/** Check one of a fixed set of values. */
export function optionalEnum<T extends string>(value: unknown, label: string, allowed: readonly T[]): T | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== "string" || !allowed.includes(value as T)) {
    throw badRequest(`${label} must be one of: ${allowed.join(", ")}.`);
  }
  return value as T;
}

/** Read a plain object field. */
export function optionalObject(value: unknown, label: string): Record<string, unknown> | undefined {
  if (value === undefined) return undefined;
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw badRequest(`${label} must be an object.`);
  }
  return value as Record<string, unknown>;
}

/** Read an optional boolean. */
export function optionalBoolean(value: unknown, label: string): boolean | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== "boolean") throw badRequest(`${label} must be true or false.`);
  return value;
}

/** Replace characters that have a special meaning in a regex. */
export function escapeRegex(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
