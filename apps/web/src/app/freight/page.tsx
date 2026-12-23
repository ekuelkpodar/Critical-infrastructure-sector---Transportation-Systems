import Link from "next/link";
import type { Metadata } from "next";
import { Suspense } from "react";
import { Badge, Callout, Card, CardTitle, Loading, SyntheticBadge, buttonClass } from "@atlas/ui";
import { BarChart } from "@/components/charts";
import { PageHeader, crumbsFor } from "@/components/PageHeader";
import { getObs, sourceLine } from "@/lib/series";
import { FollowALoad } from "./FollowALoad";

export const metadata: Metadata = { title: "Follow a Load", description: "Follow one fictional shipment by truck, train and truck, and see why 12 tons stay 12 tons while ton-miles add up." };
const MODES = ["fafmode:truck", "fafmode:pipeline", "fafmode:rail", "fafmode:multiple", "fafmode:water", "fafmode:other", "fafmode:air"];
const BANDS = Array.from({ length: 8 }, (_, i) => `band:${i + 1}`);

export default async function Page() {
  const [tons, tm, value] = await Promise.all(["freight-tons", "freight-ton-miles", "freight-value"].map((x) => getObs(`metric=${x}&region=US&limit=1000`)));
  const pick = (r: typeof tons, k: string) => r.rows.find((x) => x.entity_key === k && x.period === "2024");
  const label = (k: string) => pick(tons, k)?.entity_label ?? pick(tm, k)?.entity_label ?? k;
  const src = sourceLine(Object.values(tons.provenance)[0]);
  return (
    <div className="space-y-5">
      <PageHeader title="Follow a Load" crumbs={crumbsFor("/freight")} badges={<><SyntheticBadge label="Fictional shipment" /><Badge>No real carrier, customer or route</Badge></>}
        description="How many trips does it take to deliver one shipment? Step through one load from order to receipt. Watch which counts grow and which never change." />
      <Suspense fallback={<Loading label="Loading the trip" />}><FollowALoad /></Suspense>
      <section aria-labelledby="nat" className="space-y-3">
        <h2 id="nat" className="text-lg font-semibold">Now the real national picture</h2>
        <p className="max-w-[80ch] text-sm text-muted">These are modeled estimates for 2024 from the Freight Analysis Framework, not the example above. The three charts use different units, so a mode can lead in one and trail in another.</p>
        <div className="grid gap-5 xl:grid-cols-3">
          {([["Tons moved by mode", tons, "thousand short tons", "Weight, counted once per shipment"], ["Ton-miles by mode", tm, "million short ton-miles", "Weight times distance"], ["Value moved by mode", value, "million 2017 dollars", "Dollars adjusted to 2017 prices"]] as const).map(([t, r, u, sub], i) => (
            <Card key={t}><CardTitle sub={`${sub}. United States, 2024.`}>{t}</CardTitle><BarChart title={`${t}, United States, 2024`} unit={u} horizontal labels categories={MODES.map(label)} series={[{ name: t, slot: 0, data: MODES.map((m) => pick(r, m)?.value ?? null) }]} height={280} source={src} /></Card>
          ))}
        </div>
        <div className="grid gap-5 xl:grid-cols-2">
          <Card><CardTitle sub="Share of the weight by how far it goes. United States, 2024.">Most weight travels a short way</CardTitle><BarChart title="Freight tons by distance band, United States, 2024" unit="thousand short tons" horizontal labels categories={BANDS.map(label)} series={[{ name: "Tons", slot: 0, data: BANDS.map((b) => pick(tons, b)?.value ?? null) }]} height={300} source={src} /></Card>
          <Card><CardTitle sub="The same bands, measured as weight times distance. United States, 2024.">Long trips do more of the work</CardTitle><BarChart title="Freight ton-miles by distance band, United States, 2024" unit="million short ton-miles" horizontal labels categories={BANDS.map(label)} series={[{ name: "Ton-miles", slot: 0, data: BANDS.map((b) => pick(tm, b)?.value ?? null) }]} height={300} source={src} /></Card>
        </div>
        <Callout title="Read the mode names carefully">“Multiple modes and mail” holds shipments that used more than one mode, so its train miles are not in the rail bar. Years after 2017 are modeled. FAF5 figures must not be joined to FAF4 or FAF6 to draw a trend.</Callout>
      </section>
      <div className="flex flex-wrap gap-2"><Link className={buttonClass("primary")} href="/dispatch">Next: compare two loads</Link><Link className={buttonClass()} href="/encyclopedia/container">What is a container?</Link><Link className={buttonClass()} href="/commodities">What kinds of goods move?</Link></div>
    </div>
  );
}
