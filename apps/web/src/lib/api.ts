// Server-side data access. Client components use `useApi` from ./client.
const BASE = process.env.ATLAS_API_URL ?? "http://127.0.0.1:8000";

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

export async function api<T = any>(path: string, init?: RequestInit & { revalidate?: number }): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${BASE}/api/v1${path}`, { ...init, next: { revalidate: init?.revalidate ?? 30 } });
  } catch {
    throw new ApiError(503, "The Atlas data service is not reachable. Start it with `pnpm dev:api`.");
  }
  if (!res.ok) throw new ApiError(res.status, res.status === 404 ? "Not found" : `The data service returned ${res.status}`);
  return res.json() as Promise<T>;
}

export async function apiOrNull<T = any>(path: string): Promise<T | null> {
  // 404: never published. 410: published once and since withdrawn. Neither discloses anything about the record.
  try { return await api<T>(path, { revalidate: 0 }); } catch (e) { if (e instanceof ApiError && (e.status === 404 || e.status === 410)) return null; throw e; }
}

export const SITE = { name: "Transportation Systems Intelligence Atlas", org: "Applied Insight", tagline: "How goods and people move, how we count them, and how services keep going",
  url: process.env.ATLAS_PUBLIC_URL ?? "http://localhost:3000" };
