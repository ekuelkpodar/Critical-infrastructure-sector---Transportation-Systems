"use client";
import { Badge, Card, CardTitle, ErrorState, Loading, Select } from "@atlas/ui";
import { useApi } from "@/lib/client";
import { useUrlState } from "@/lib/urlstate";

type R = { comparable: boolean; reasons: string[]; suggestion: string };
/** Asks the server whether two measures may share a chart, and says why not. */
export function Compatibility({ metrics }: { metrics: { slug: string; name: string }[] }) {
  const [s, set] = useUrlState({ a: "transit-boardings", b: "airline-enplanements" });
  const r = useApi<R>(s.a && s.b ? `/compatibility?a=${encodeURIComponent(s.a)}&b=${encodeURIComponent(s.b)}` : null), opts = metrics.map((m) => ({ value: m.slug, label: m.name }));
  return <Card id="compare" className="scroll-mt-20"><CardTitle sub="Choose two measures. The check looks at unit, period, place and what each one counts.">Can these two share a chart?</CardTitle>
    <div className="flex flex-wrap gap-3"><Select label="First measure" value={s.a} onChange={(v) => set({ a: v })} options={opts} /><Select label="Second measure" value={s.b} onChange={(v) => set({ b: v })} options={opts} /></div>
    <div role="status" aria-live="polite" className="mt-3 text-sm">{r.loading && !r.data ? <Loading rows={1} /> : r.error ? <ErrorState message={r.error} /> : r.data && <><p>{r.data.comparable ? <Badge tone="positive">Yes, they can</Badge> : <Badge tone="caution">No, keep them apart</Badge>}</p>{r.data.reasons.length > 0 && <ul className="mt-2 list-disc space-y-1 pl-5">{r.data.reasons.map((x) => <li key={x}>{x}</li>)}</ul>}<p className="mt-2 text-muted">{r.data.suggestion}</p></>}</div></Card>;
}
