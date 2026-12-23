"use client";
import { useCallback, useMemo } from "react";
import { useSearchParams } from "next/navigation";

/** View state kept in the query string, so every view has a reproducible, shareable URL. */
export function useUrlState<T extends Record<string, string>>(defaults: T): [T, (patch: Partial<T>) => void] {
  const params = useSearchParams();
  const key = params.toString();
  const state = useMemo(() => {
    const out: Record<string, string> = { ...defaults };
    for (const k of Object.keys(defaults)) { const v = params.get(k); if (v !== null) out[k] = v; }
    return out as T;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const set = useCallback((patch: Partial<T>) => {
    // Read the address bar, not the last render: two quick changes must both survive.
    const next = new URLSearchParams(window.location.search);
    for (const [k, v] of Object.entries(patch)) { if (v === undefined || v === "" || v === defaults[k]) next.delete(k); else next.set(k, v as string); }
    const qs = next.toString();
    // Next.js keeps useSearchParams in step with the History API, so no server request is needed.
    window.history.replaceState(null, "", window.location.pathname + (qs ? `?${qs}` : "") + window.location.hash);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return [state, set];
}
