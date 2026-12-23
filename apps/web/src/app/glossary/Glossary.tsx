"use client";
import { useEffect } from "react";
import { Badge, Button, EmptyState, SourceList, cx, inputClass } from "@atlas/ui";
import { useUrlState } from "@/lib/urlstate";

type T = { slug: string; name: string; summary: string; category: string; details: Record<string, any>; sources?: any[] };
export function Glossary({ terms }: { terms: T[] }) {
  const [s, set] = useUrlState({ term: "", q: "", topic: "" });
  const cats = Array.from(new Set(terms.map((t) => t.category)));
  const ql = s.q.toLowerCase(), shown = terms.filter((t) => (!s.topic || t.category === s.topic) && (!ql || `${t.name} ${t.summary}`.toLowerCase().includes(ql)));
  const unknown = s.term && !terms.some((t) => t.slug === s.term);
  useEffect(() => { if (s.term) document.getElementById(`term-${s.term}`)?.scrollIntoView({ block: "center" }); }, [s.term]);
  return (
    <div>
      <div className="no-print mb-4 flex flex-wrap items-center gap-2">
        <label className="w-full max-w-xs"><span className="sr-only">Find a word</span><input type="search" className={inputClass} placeholder={`Find one of ${terms.length} words…`} value={s.q} onChange={(e) => set({ q: e.target.value, term: "" })} /></label>
        {["", ...cats].map((c) => <button key={c || "all"} type="button" aria-pressed={s.topic === c} onClick={() => set({ topic: c, term: "" })} className={cx("rounded-full border px-2.5 py-1 text-xs font-medium", s.topic === c ? "border-transparent bg-accent text-accent-fg" : "border-line bg-surface text-muted")}>{c || "All"}</button>)}
        {(s.q || s.topic || s.term) && <Button size="sm" variant="ghost" onClick={() => set({ q: "", topic: "", term: "" })}>Reset</Button>}
      </div>
      {unknown && <p role="status" className="mb-3 text-sm text-caution">That word is not in the published glossary.</p>}
      <p role="status" aria-live="polite" className="mb-2 text-xs text-muted">Showing {shown.length} of {terms.length} words</p>
      {!shown.length ? <EmptyState title="No word matches">Try a shorter word.</EmptyState> : <dl className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{shown.map((t) => (
        <div key={t.slug} id={`term-${t.slug}`} className={cx("scroll-mt-20 rounded-lg border bg-surface p-4", s.term === t.slug ? "border-accent ring-2 ring-accent" : "border-line")}>
          <dt className="flex flex-wrap items-center gap-2"><button type="button" className="text-left text-base font-semibold hover:text-accent" onClick={() => set({ term: t.slug })}>{t.name}</button><Badge>{t.category}</Badge></dt>
          <dd className="mt-1 text-sm">{t.summary}</dd>{t.details.example && <dd className="mt-2 text-sm"><span className="font-medium">Example. </span>{t.details.example}</dd>}{t.details.common_mistake && <dd className="mt-1 text-sm text-muted"><span className="font-medium text-fg">Common mistake. </span>{t.details.common_mistake}</dd>}
          {t.sources?.length ? <dd className="mt-2"><details className="text-xs"><summary className="cursor-pointer text-accent">Sources</summary><SourceList sources={t.sources} title="" /></details></dd> : null}
        </div>))}</dl>}
    </div>
  );
}
