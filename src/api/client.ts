import { getAccessToken } from "../auth";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "";

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export const isUnauthorizedError = (error: unknown): error is ApiError =>
  error instanceof ApiError && error.status === 401;

const buildUrl = (path: string) => {
  if (!API_BASE_URL) return path;
  return `${API_BASE_URL.replace(/\/$/, "")}${path}`;
};

export async function fetchJson<T>(path: string, init?: RequestInit): Promise<T> {
  const token = getAccessToken();
  const response = await fetch(buildUrl(path), {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init?.headers ?? {}),
    },
  });

  if (!response.ok) {
    throw new ApiError(response.status, `API ${response.status} ${response.statusText}`);
  }

  return response.json() as Promise<T>;
}

export const normalizeList = <T>(payload: unknown): T[] => {
  if (Array.isArray(payload)) return payload as T[];
  if (payload && typeof payload === "object" && "items" in payload) {
    return (payload as { items: T[] }).items;
  }
  return [];
};

type PaginatedPayload<T> = {
  items?: T[];
  nextToken?: string;
};

export const fetchAllPages = async <T>(path: string): Promise<T[]> => {
  const items: T[] = [];
  const seenTokens = new Set<string>();
  let nextToken: string | undefined;

  while (true) {
    const url = nextToken
      ? `${path}${path.includes("?") ? "&" : "?"}nextToken=${encodeURIComponent(nextToken)}`
      : path;
    const payload = await fetchJson<unknown>(url);

    if (Array.isArray(payload)) return payload as T[];
    if (!payload || typeof payload !== "object" || !("items" in payload)) return [];

    const page = payload as PaginatedPayload<T>;
    if (page.items?.length) items.push(...page.items);

    if (!page.nextToken || seenTokens.has(page.nextToken)) break;
    seenTokens.add(page.nextToken);
    nextToken = page.nextToken;
  }

  return items;
};
