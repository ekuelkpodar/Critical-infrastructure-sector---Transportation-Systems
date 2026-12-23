"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Badge, Card, CardTitle, DataTable, SourceList, SyntheticBadge, cx } from "@atlas/ui";
import { LineChart } from "@/components/charts";
import { backlogPath } from "@/lib/accounting";

type Flow = { from: string; to: string; from_label: string; to_label: string; exchanged: string; description: string; mechanism: string; uncertainty: string; alternative: string; lag: string; nature: string; confidence: string; reciprocal: boolean; direction: string; sources: any[]; other: string; other_name: string; route: string };

/** Fifteen sectors around one hub. Position is alphabetical and carries no meaning. */
export function SectorGraph({ flows }: { flows: Flow[] }) {
  const router = useRouter();
  const others = Array.from(new Map(flows.map((f) => [f.other, f.other_name]))).sort((a, b) => a[1].localeCompare(b[1]));
  const [on, setOn] = useState(others[0]?.[0]);
  const W = 900, H = 470, cx0 = W / 2, cy0 = H / 2;
  // Four along the top, four down the right, four along the bottom, three on the left.
  const spots: [number, number][] = [...[0, 1, 2, 3].map((i): [number, number] => [165 + i * 190, 36]), ...[0, 1, 2, 3].map((i): [number, number] => [828, 122 + i * 76]), ...[3, 2, 1, 0].map((i): [number, number] => [165 + i * 190, H - 36]), ...[2, 1, 0].map((i): [number, number] => [72, 140 + i * 96])];
  const sel = flows.filter((f) => f.other === on);
  const wrap = (t: string) => { const w = t.split(" "), out: string[] = [""]; for (const x of w) { if ((out[out.length - 1] + " " + x).trim().length > 16) out.push(x); else out[out.length - 1] = (out[out.length - 1] + " " + x).trim(); } return out; };
  return (
    <div className="grid gap-5 2xl:grid-cols-[minmax(0,1fr)_340px]">
      <div className="overflow-x-auto"><svg viewBox={`0 0 ${W} ${H}`} className="block w-full min-w-[700px]" role="group" aria-label="Transportation in the center, linked to fifteen other sectors">
        <defs>{["in", "out"].map((k) => <marker key={k} id={`arr-${k}`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill={k === "in" ? "var(--series-2)" : "var(--series-1)"} /></marker>)}</defs>
        {others.map(([slug], i) => { const [x, y] = spots[i], fs = flows.filter((f) => f.other === slug), dx = x - cx0, dy = y - cy0, len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len;
          // Leave each box at the edge the line crosses, with a small gap for the arrowhead.
          const edge = (w: number, h: number) => Math.min(w / Math.max(1e-6, Math.abs(ux)), h / Math.max(1e-6, Math.abs(uy))) + 5, r0 = edge(84, 26), r1 = len - edge(66, 27);
          return fs.map((f, k) => { const into = f.to === "transportation-systems", off = fs.length > 1 ? (k ? 6 : -6) : 0, at = (r: number): [number, number] => [cx0 + ux * r - uy * off, cy0 + uy * r + ux * off], p = into ? [at(r1), at(r0)] : [at(r0), at(r1)]; return <line key={`${slug}${k}`} x1={p[0][0]} y1={p[0][1]} x2={p[1][0]} y2={p[1][1]} stroke={into ? "var(--series-2)" : "var(--series-1)"} strokeWidth={slug === on ? 3 : 1.8} strokeOpacity={slug === on ? 1 : 0.6} strokeDasharray={into ? "7 4" : undefined} markerEnd={`url(#arr-${into ? "in" : "out"})`} />; }); })}
        <rect x={cx0 - 84} y={cy0 - 26} width={168} height={52} rx={10} fill="var(--accent)" /><text x={cx0} y={cy0 + 5} textAnchor="middle" fontSize={15} fontWeight={700} fill="var(--accent-fg)">Transportation</text>
        {others.map(([slug, name], i) => { const [x, y] = spots[i], lines = wrap(name); return (
          <g key={slug} role="button" tabIndex={0} aria-pressed={slug === on} aria-label={`${name}: show its links`} className="cursor-pointer" onClick={() => setOn(slug)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setOn(slug); } }} onDoubleClick={() => router.push(`/sectors/${slug}`)}>
            <rect x={x - 66} y={y - 10 - lines.length * 7} width={132} height={20 + lines.length * 14} rx={8} fill={slug === on ? "var(--accent-soft)" : "var(--surface)"} stroke={slug === on ? "var(--accent)" : "var(--line)"} strokeWidth={slug === on ? 2.5 : 1.2} />
            {lines.map((l, k) => <text key={k} x={x} y={y + 4 - (lines.length - 1) * 7 + k * 14} textAnchor="middle" fontSize={12} fontWeight={500} fill="var(--fg)">{l}</text>)}</g>); })}
      </svg>
        <p className="mt-1 flex flex-wrap gap-x-5 text-xs text-muted"><span><svg width="34" height="8" aria-hidden className="mr-1 inline"><line x1="0" x2="34" y1="4" y2="4" stroke="var(--series-1)" strokeWidth="3" /></svg>Transportation supplies this sector</span><span><svg width="34" height="8" aria-hidden className="mr-1 inline"><line x1="0" x2="34" y1="4" y2="4" stroke="var(--series-2)" strokeWidth="3" strokeDasharray="7 4" /></svg>This sector supplies transportation</span></p></div>
      <div aria-live="polite" className="space-y-4">{sel.map((f, i) => <div key={i} className="rounded-lg bg-surface-2 p-3 text-sm"><h3 className="font-semibold">{f.from_label} → {f.to_label}</h3><p className="mt-1">{f.exchanged}. {f.mechanism}.</p><p className="mt-2"><span className="font-medium">Not known: </span>{f.uncertainty}</p><p className="mt-1"><span className="font-medium">Other options: </span>{f.alternative}</p><p className="mt-1"><span className="font-medium">How soon it shows: </span>{f.lag}.</p><div className="mt-2"><SourceList sources={f.sources} title="" /></div></div>)}{on && <Link className="link text-sm" href={`/sectors/${on}`}>Open this sector’s page</Link>}</div>
    </div>
  );
}

export function FlowTable({ flows }: { flows: Flow[] }) {
  return <DataTable caption="Links between transportation and other sectors" rows={flows} pageSize={20} columns={[
    { key: "from_label", header: "Supplier and user", cell: (f) => <span>{f.from_label} <span aria-hidden>→</span><span className="sr-only"> supplies </span> {f.to_label}</span>, value: (f) => f.other_name }, { key: "exchanged", header: "What passes between them", cell: (f) => <span>{f.exchanged}<span className="block text-xs text-muted">{f.nature}</span></span>, value: (f) => f.exchanged },
    { key: "reciprocal", header: "Direction", cell: (f) => f.reciprocal ? <Badge tone="accent">Both ways</Badge> : <Badge>One way shown</Badge>, value: (f) => (f.reciprocal ? 1 : 0) },
    { key: "uncertainty", header: "What is not known" }, { key: "alternative", header: "Other options" }, { key: "lag", header: "How soon it shows" },
    { key: "source", header: "Source", cell: (f) => <span>{f.sources.map((s: any, i: number) => <span key={s.slug}>{i > 0 && ", "}<a className="link" href={s.url ?? "#"} target="_blank" rel="noreferrer noopener">{s.name}</a></span>)}</span>, value: (f) => f.sources[0]?.name ?? "" }]} />;
}

const MEASURES = [{ key: "none", label: "No backup", accept: 40, cap: 10, text: "One counter handles every delivery record. When it slows down, everything waits there." }, { key: "paper", label: "Numbered paper forms", accept: 40, cap: 25, text: "Staff log deliveries on numbered forms, so more records are finished each day." }, { key: "both", label: "Paper forms and a second reviewer", accept: 40, cap: 40, text: "A trained stand-in keeps up with the day’s work. No pile builds up." }];
export function Interruption() {
  const [k, setK] = useState(0);
  const run = (cap: number) => backlogPath({ initial: 0, arrivals: 40, constrainedCapacity: cap, constrainedDays: 5, recoveryCapacity: 70 });
  const paths = MEASURES.map((x) => run(x.cap)), days = Math.max(...paths.map((p) => p.rows.length)), sel = paths[k];
  return (
    <Card>
      <CardTitle sub="A made-up depot receives 40 delivery records a day. For five days its records counter is slow. What does a backup change?">Try it: a fictional interruption <SyntheticBadge label="Fictional depot" /></CardTitle>
      <div role="radiogroup" aria-label="Backup" className="no-print flex flex-wrap gap-1.5">{MEASURES.map((x, i) => <button key={x.key} type="button" role="radio" aria-checked={i === k} onClick={() => setK(i)} className={cx("rounded-md border px-3 py-1.5 text-sm font-medium", i === k ? "border-transparent bg-accent text-accent-fg" : "border-line bg-surface")}>{x.label}</button>)}</div>
      <div className="mt-3 grid gap-5 lg:grid-cols-[280px_minmax(0,1fr)]">
        <div role="status" aria-live="polite" className="text-sm"><p>{MEASURES[k].text}</p><dl className="mt-3 space-y-2"><div className="rounded-md bg-surface-2 p-3"><dt className="text-xs text-muted">Records waiting after five days</dt><dd className="num text-2xl font-semibold">{sel.after.outstanding}</dd></div><div className="rounded-md bg-surface-2 p-3"><dt className="text-xs text-muted">Extra days to catch up</dt><dd className="num text-2xl font-semibold">{sel.recoveryDays ?? "Never at this pace"}</dd></div></dl></div>
        <LineChart title="Delivery records waiting, by backup" unit="records" xName="Day" zeroBased height={260} source="Synthetic teaching example" series={MEASURES.map((x, i) => ({ name: x.label, slot: i, data: Array.from({ length: days }, (_, d) => [d, paths[i].rows[d]?.outstanding ?? 0] as [number, number]) }))} />
      </div>
      <p className="mt-2 text-xs text-muted">The numbers are invented. They do not describe any company, place or sector.</p>
    </Card>
  );
}
