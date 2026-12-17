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
const REFRESH_LOCK_NAME = "tnhoa-auth-refresh";
const REFRESH_SUCCESS_KEY = "tnhoa.auth.refresh.completedAt";
const REFRESH_RECENT_WINDOW_MS = 5_000;

let refreshRequest: Promise<Response | null> | null = null;
let lastSuccessfulRefreshAt = 0;
let authMeRequestCount = 0;

export function apiUrl(path: string): string {
  return `${API_ORIGIN}/api/v1${path}`;
}

const authRoutesWithoutSession = new Set([
  "/auth/login",
  "/auth/register",
  "/auth/verify-otp",
  "/auth/resend-otp",
]);

async function fetchApi(
  path: string,
  init: RequestInit,
  addJsonContentType: boolean
): Promise<Response> {
  try {
    if (process.env.NODE_ENV === "development" && path === "/auth/me") {
      authMeRequestCount += 1;
      console.debug(
        `[auth] ${init.method ?? "GET"} ${path} request #${authMeRequestCount}`
      );
    }
    if (process.env.NODE_ENV === "development" && path === "/auth/refresh") {
      console.debug(`[auth] ${init.method ?? "POST"} ${path} request`);
    }
    const response = await fetch(apiUrl(path), {
      ...init,
      credentials: "include",
      headers: {
        ...(addJsonContentType && !(init.body instanceof FormData)
          ? { "Content-Type": "application/json" }
          : {}),
        ...init.headers,
      },
    });
    if (process.env.NODE_ENV === "development" && response.status === 429) {
      console.warn(
        `[api] ${init.method ?? "GET"} ${path} received 429 Too Many Requests`
      );
    }
    return response;
  } catch (error) {
    throw new Error(
      `Could not reach the TNHOA API at ${API_ORIGIN}. Check that the backend is running and NEXT_PUBLIC_API_URL is correct.`,
      { cause: error }
    );
  }
}

function wasRefreshedRecently(): boolean {
  const now = Date.now();
  const inMemoryAge = now - lastSuccessfulRefreshAt;
  if (inMemoryAge >= 0 && inMemoryAge < REFRESH_RECENT_WINDOW_MS) return true;
  if (typeof window === "undefined") return false;
  try {
    const completedAt = Number(
      window.localStorage.getItem(REFRESH_SUCCESS_KEY)
    );
    const storedAge = now - completedAt;
    return completedAt > 0 && storedAge >= 0 && storedAge < REFRESH_RECENT_WINDOW_MS;
  } catch {
    return false;
  }
}

function rememberSuccessfulRefresh(): void {
  lastSuccessfulRefreshAt = Date.now();
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      REFRESH_SUCCESS_KEY,
      String(lastSuccessfulRefreshAt)
    );
  } catch {
    // In-memory single-flight still protects this tab when storage is unavailable.
  }
}

async function requestRefresh(): Promise<Response | null> {
  const performRefresh = async (): Promise<Response | null> => {
    if (wasRefreshedRecently()) return null;
    if (process.env.NODE_ENV === "development") {
      console.debug("[auth] POST /auth/refresh started");
    }
    const response = await fetchApi(
      "/auth/refresh",
      { method: "POST" },
      false
    );
    if (response.ok) rememberSuccessfulRefresh();
    if (process.env.NODE_ENV === "development") {
      const state = response.ok ? "completed" : "failed";
      console.debug(
        `[auth] POST /auth/refresh ${state} status=${response.status}`
      );
    }
    return response;
  };

  if (typeof navigator !== "undefined" && navigator.locks) {
    return navigator.locks.request(REFRESH_LOCK_NAME, performRefresh);
  }
  return performRefresh();
}

function refreshSession(): Promise<Response | null> {
  if (!refreshRequest) {
    const request = requestRefresh();
    refreshRequest = request;
    void request.then(
      () => {
        if (refreshRequest === request) refreshRequest = null;
      },
      () => {
        if (refreshRequest === request) refreshRequest = null;
      }
    );
  }
  return refreshRequest;
}

async function fetchWithSession(
  path: string,
  init: RequestInit,
  addJsonContentType: boolean
): Promise<Response> {
  const response = await fetchApi(path, init, addJsonContentType);
  if (
    response.status !== 401 ||
    path === "/auth/refresh" ||
    authRoutesWithoutSession.has(path)
  ) {
    return response;
  }

  const sharedRefreshResponse = await refreshSession();
  if (sharedRefreshResponse === null || sharedRefreshResponse.ok) {
    return fetchApi(path, init, addJsonContentType);
  }
  const refreshResponse = sharedRefreshResponse.clone();
  return refreshResponse.status === 401 ? response : refreshResponse;
}

async function readError(response: Response): Promise<ApiError> {
  const contentType = response.headers.get("content-type") ?? "";
  const body: unknown = contentType.includes("application/json")
    ? await response.json()
    : await response.text();
  const payload =
    typeof body === "object" && body !== null
      ? (body as { error?: string; details?: unknown })
      : undefined;
  return new ApiError(
    payload?.error ?? `TNHOA API request failed (${response.status}).`,
    response.status,
    payload?.details
  );
}

export async function apiRequest<T>(
  path: string,
  init: RequestInit = {}
): Promise<T> {
  const response = await fetchWithSession(path, init, true);

  if (response.status === 204) return undefined as T;
  if (!response.ok) throw await readError(response);

  const contentType = response.headers.get("content-type") ?? "";
  const body: unknown = contentType.includes("application/json")
    ? await response.json()
    : await response.text();

  return body as T;
}

export async function apiDownload(path: string): Promise<Blob> {
  const response = await fetchWithSession(path, {}, false);
  if (!response.ok) {
    throw await readError(response);
  }
  return response.blob();
}

export function isUnauthorized(error: unknown): boolean {
  return error instanceof ApiError && error.status === 401;
}
