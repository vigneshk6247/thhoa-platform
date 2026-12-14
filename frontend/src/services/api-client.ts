export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly details?: unknown
  ) {
    super(message);
    this.name = "ApiError";
  }
}

const API_ORIGIN = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000"
).replace(/\/+$/, "");

export function apiUrl(path: string): string {
  return `${API_ORIGIN}/api/v1${path}`;
}

export async function apiRequest<T>(
  path: string,
  init: RequestInit = {}
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(apiUrl(path), {
      ...init,
      credentials: "include",
      headers: {
        ...(init.body instanceof FormData
          ? {}
          : { "Content-Type": "application/json" }),
        ...init.headers,
      },
    });
  } catch (error) {
    throw new Error(
      `Could not reach the TNHOA API at ${API_ORIGIN}. Check that the backend is running and NEXT_PUBLIC_API_URL is correct.`,
      { cause: error }
    );
  }

  if (response.status === 204) return undefined as T;

  const contentType = response.headers.get("content-type") ?? "";
  const body: unknown = contentType.includes("application/json")
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    const payload =
      typeof body === "object" && body !== null
        ? (body as { error?: string; details?: unknown })
        : undefined;
    throw new ApiError(
      payload?.error ?? `TNHOA API request failed (${response.status}).`,
      response.status,
      payload?.details
    );
  }

  return body as T;
}

export async function apiDownload(path: string): Promise<Blob> {
  let response: Response;
  try {
    response = await fetch(apiUrl(path), {
      credentials: "include",
    });
  } catch (error) {
    throw new Error(
      `Could not reach the TNHOA API at ${API_ORIGIN}. Check that the backend is running and NEXT_PUBLIC_API_URL is correct.`,
      { cause: error }
    );
  }
  if (!response.ok) {
    const body = await response.json().catch(() => undefined);
    throw new ApiError(
      typeof body === "object" && body !== null && "error" in body
        ? String(body.error)
        : `TNHOA API request failed (${response.status}).`,
      response.status
    );
  }
  return response.blob();
}

export function isUnauthorized(error: unknown): boolean {
  return error instanceof ApiError && error.status === 401;
}
