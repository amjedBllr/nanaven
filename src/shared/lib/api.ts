import axios, { type AxiosRequestConfig } from "axios";

/** One shared HTTP client for the Nanaven API. Session cookies travel with each request. */
export const api = axios.create({
  baseURL: "/api",
  withCredentials: true,
  timeout: 30000,
});

function unwrap<T>(payload: unknown): T {
  return (payload as { data: T }).data;
}

export async function apiGet<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
  const res = await api.get(url, config);
  return unwrap<T>(res.data);
}

export async function apiPost<T>(url: string, body?: unknown): Promise<T> {
  const res = await api.post(url, body);
  return unwrap<T>(res.data);
}

export async function apiPatch<T>(url: string, body?: unknown): Promise<T> {
  const res = await api.patch(url, body);
  return unwrap<T>(res.data);
}

export async function apiDelete<T>(url: string): Promise<T> {
  const res = await api.delete(url);
  return unwrap<T>(res.data);
}

/** Upload a multipart form (images). Uses a longer timeout for large files. */
export async function apiUpload<T>(url: string, form: FormData): Promise<T> {
  const res = await api.post(url, form, { timeout: 120000 });
  return unwrap<T>(res.data);
}

/** Read a human message from an API error response. */
export function apiErrorMessage(error: unknown, fallback = "Something went wrong. Please try again."): string {
  if (axios.isAxiosError(error)) {
    const data = (error as { response?: { data?: { error?: unknown } } }).response?.data;
    if (data && typeof data.error === "string" && data.error) return data.error;
    if (!error.response) return "Could not reach the server. Check your connection and try again.";
  }
  return fallback;
}

/** HTTP status of an API error, when there is one. */
export function apiStatus(error: unknown): number | undefined {
  return axios.isAxiosError(error) ? error.response?.status : undefined;
}
