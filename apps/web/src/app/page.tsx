import Link from "next/link";
import { ArrowRight, Compass } from "lucide-react";
import type { Kpi } from "@atlas/types";
import { Callout, Card, buttonClass, formatPeriod, formatValue, unitLabel } from "@atlas/ui";
import { Explainer } from "@/components/Explainer";
import { Icon } from "@/components/Icon";
import { ModeIllustration } from "@/components/illustrations";
import { api } from "@/lib/api";
import { EXTRA_LINKS, NAV } from "@/lib/nav";
import { getList } from "@/components/content";

const TRACKS = [
  { title: "New here", body: "No background needed. Follow one load, then one traveler.", links: [["/freight", "Follow a load"], ["/passengers", "Take a passenger journey"], ["/glossary", "Look up a word"]] },
  { title: "Working in transportation", body: "Check the math, the rules and the paperwork practices.", links: [["/dispatch", "Compare two loads"], ["/regulations", "See rules by status"], ["/defense", "Protect your records"]] },
  { title: "Teaching or researching", body: "Dated numbers with definitions, limits and downloads.", links: [["/overview", "National measures"], ["/atlas?a=13&b=US", "Georgia and the nation"], ["/sources", "Sources and methods"]] },
];

export default async function Home() {
  const [overview, modes] = await Promise.all([api<{ headline: Kpi[] }>("/overview").catch(() => null), getList("transport_modes").catch(() => null)]);
  return (
    <div className="space-y-8">
      <section className="rounded-xl bg-nav px-5 py-7 text-white sm:px-9 sm:py-9">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#5fd3bd]">Transportation Systems Intelligence Atlas</p>
        <h1 className="mt-2 max-w-3xl text-3xl font-semibold tracking-tight sm:text-4xl">How many trips does it take to deliver one shipment?</h1>
        <p className="mt-3 max-w-2xl text-base text-nav-fg">One shipment can ride a truck, a train and another truck. It is still one shipment. This Atlas shows how goods and people move, and how to count them without counting twice.</p>
        <div className="mt-5 flex flex-wrap gap-2.5">
          <Link href="/freight" className="inline-flex items-center gap-1.5 rounded-md bg-[#1c7c6c] px-4 py-2 text-sm font-semibold text-white hover:bg-[#18695c]">Follow a load<ArrowRight size={15} aria-hidden /></Link>
          <Link href="/modes" className="inline-flex items-center gap-1.5 rounded-md border border-white/25 px-4 py-2 text-sm font-semibold text-white hover:bg-white/10">Compare modes</Link>
          <Link href="/passengers" className="inline-flex items-center gap-1.5 rounded-md border border-white/25 px-4 py-2 text-sm font-semibold text-white hover:bg-white/10">Take a passenger journey</Link>
        </div>
        {overview && (
          <dl className="mt-7 grid gap-x-8 gap-y-4 border-t border-white/15 pt-5 sm:grid-cols-3">
            {overview.headline.map((k) => (
              <div key={k.id}>
                <dt className="text-xs text-nav-muted">{k.label}</dt>
                <dd className="num mt-0.5 text-2xl font-semibold">{formatValue(k.observation.value, k.observation.unit)} <span className="text-sm font-normal text-nav-fg">{unitLabel(k.observation.unit)}</span></dd>
                <dd className="text-xs text-nav-muted">{k.observation.region.name} · {formatPeriod(k.observation.period, k.observation.period_type)} · <a className="underline" href={k.observation.source.url ?? "/sources"} target="_blank" rel="noreferrer noopener">{k.observation.source.publisher}</a></dd>
              </div>
            ))}
          </dl>
        )}
      </section>
      {!overview && <Callout tone="caution" title="The data service is not running">Pages that show statistics need the API. Start it with <code>pnpm dev:api</code> and reload.</Callout>}

      <Explainer />

      {modes && (
        <section aria-labelledby="modes">
          <h2 id="modes" className="mb-1 text-lg font-semibold">Seven ways to move goods and people</h2>
          <p className="mb-3 text-sm text-muted">Each one starts with a question.</p>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {modes.items.map((m) => <li key={m.slug}><Link href={m.route} className="group block h-full overflow-hidden rounded-lg border border-line bg-surface hover:border-accent"><ModeIllustration slug={m.slug} className="block w-full" /><span className="block p-3"><span className="block font-semibold group-hover:text-accent">{m.name}</span><span className="mt-0.5 block text-sm text-muted">{String((m as any).question ?? m.summary)}</span></span></Link></li>)}
          </ul>
        </section>
      )}

      <section aria-labelledby="tracks">
        <h2 id="tracks" className="mb-3 flex items-center gap-2 text-lg font-semibold"><Compass size={18} aria-hidden className="text-accent" />Where would you like to start?</h2>
        <div className="grid gap-3 lg:grid-cols-3">
          {TRACKS.map((t) => <Card key={t.title} as="div"><h3 className="font-semibold">{t.title}</h3><p className="mt-1 text-sm text-muted">{t.body}</p><div className="mt-3 flex flex-wrap gap-2">{t.links.map(([h, l]) => <Link key={h} href={h} className={buttonClass("secondary", "sm")}>{l}</Link>)}</div></Card>)}
        </div>
      </section>

      <section aria-labelledby="modules">
        <h2 id="modules" className="mb-1 text-lg font-semibold">Everything in the Atlas</h2>
        <p className="mb-4 text-sm text-muted">Press <kbd className="rounded border border-line px-1 text-xs">Ctrl K</kbd> or <kbd className="rounded border border-line px-1 text-xs">/</kbd> to search.</p>
        <div className="space-y-6">
          {[...NAV, { key: "tools", title: "Tools", blurb: "", modules: EXTRA_LINKS }].map((g) => (
            <div key={g.key}>
              <div className="mb-2 flex flex-wrap items-baseline gap-x-3"><h3 className="font-semibold">{g.key === "tools" ? g.title : <Link href={`/browse/${g.key}`} className="hover:underline">{g.title}</Link>}</h3><p className="text-sm text-muted">{g.blurb}</p></div>
              <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {g.modules.map((m) => <li key={m.href}><Link href={m.href} className="group flex h-full items-start gap-3 rounded-lg border border-line bg-surface p-3 hover:border-accent"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-accent-soft text-accent"><Icon name={m.icon} /></span><span className="min-w-0"><span className="block text-sm font-semibold group-hover:text-accent">{m.title}</span><span className="block text-xs text-muted">{m.purpose}</span></span></Link></li>)}
              </ul>
            </div>
          ))}
        </div>
      </section>
      <Callout title="How to read this Atlas">Statistics are public, aggregate and dated. Missing values say so and are never shown as zero. Loads, journeys and labs marked “fictional” or “synthetic” are made up for teaching. See <Link className="link" href="/sources">sources and methods</Link>.</Callout>
    </div>
  );
}
