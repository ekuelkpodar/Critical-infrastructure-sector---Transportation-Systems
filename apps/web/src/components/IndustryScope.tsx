"use client";
import Link from "next/link";
import { Badge, Card, CardTitle, buttonClass } from "@atlas/ui";
import { useUrlState } from "@/lib/urlstate";

type Code = { code: string; title: string; note?: string };
type Group = { name: string; route: string; crosswalk: Code[] };

const inside = (code: string) => /^4[89]/.test(code);

/** Strict scope is NAICS 48-49. Broad scope adds the industries that serve it, without adding their numbers. */
export function IndustryScope({ groups, establishments, period }: { groups: Group[]; establishments: number | null; period: string | null }) {
  const [s, set] = useUrlState({ scope: "strict" });
  const broad = s.scope === "broad";
  const rows = groups.flatMap((g) => g.crosswalk.map((c) => ({ ...c, group: g.name, route: g.route }))).filter((c) => broad || inside(c.code));
  return (
    <Card>
      <CardTitle sub="Strict means only the transportation codes. Broad adds the industries that build, fund and oversee it.">Who is counted?</CardTitle>
      <div role="group" aria-label="Industry scope" className="flex flex-wrap gap-2">
        <button type="button" aria-pressed={!broad} className={buttonClass(broad ? "secondary" : "primary", "sm")} onClick={() => set({ scope: "strict" })}>Strict: NAICS 48-49</button>
        <button type="button" aria-pressed={broad} className={buttonClass(broad ? "primary" : "secondary", "sm")} onClick={() => set({ scope: "broad" })}>Broad: add related industries</button>
      </div>
      <p className="mt-3 text-sm" aria-live="polite">{broad
        ? <><strong>No total is shown for the broad scope.</strong> Only part of each added industry serves transportation, and the Atlas has no figure for that part.</>
        : establishments != null && <><strong className="num">{establishments.toLocaleString("en-US")}</strong> private business locations in {period}. Public transit agencies and most postal work are outside this count.</>}</p>
      <ul className="mt-3 grid gap-2 sm:grid-cols-2">{rows.map((c) => (
        <li key={c.code + c.group} className="rounded-lg border border-line p-3 text-sm">
          <div className="flex flex-wrap items-center gap-2"><strong className="num">{c.code}</strong><span>{c.title}</span>{!inside(c.code) && <Badge tone="caution">Added in broad</Badge>}</div>
          <p className="mt-1 text-muted">{c.note && <>{c.note}. </>}<Link className="link" href={c.route}>{c.group}</Link></p>
        </li>))}</ul>
    </Card>
  );
}
