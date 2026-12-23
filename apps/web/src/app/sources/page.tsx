import Link from "next/link";
import type { Metadata } from "next";
import { Badge, Callout, Card, CardTitle } from "@atlas/ui";
import { PageHeader, crumbsFor } from "@/components/PageHeader";
import { api } from "@/lib/api";
import { Suspense } from "react";
import { Compatibility } from "./Compatibility";
import { DatasetTable, MetricTable, SourceTable } from "./tables";

export const metadata: Metadata = { title: "Sources and Methods", description: "Where every number comes from, how it is checked and what the Atlas will not publish." };
const CLASS: Record<string, string> = {
  public_educational: "Original explanatory content. Public.", public_statistical: "Aggregated statistics from public sources. Public.", synthetic: "Fictional data for simulations and examples. Public, always labeled.",
  private_organizational: "A user's own assessment responses. Visible only to that user.", restricted: "Held back pending review or unsuitable for the public site. Never public.", rejected: "Failed review. Never public.",
};
const STEP: Record<string, string> = {
  "Source discovery": "Sources are registered with publisher, license and access method before any data is fetched.", Ingestion: "Adapters download from the official endpoint with rate limits and retries, and record a checksum.",
  Validation: "Rows are checked against the data dictionary: known metric, permitted geography, unit, sign, duplicates, and missing-versus-suppressed.", Normalization: "Units, periods, industry codes and state codes are put in one form.",
  Aggregation: "Agency reports are summed to state and nation in memory. The names of the agencies are not stored.", "Disclosure review": "Small cells are suppressed and source suppression is preserved.",
  "Entity resolution": "Observations are matched to registered modes, goods, industries and states.", Storage: "Each load creates an immutable dataset version; earlier observations are never overwritten.",
  Review: "New versions enter a review queue with a quality report.", Publication: "Only an administrator can publish; only published, public-classified records reach the site, search, graph, exports and assistant.",
};

export default async function Page() {
  const [d, m] = await Promise.all([api<any>("/data/registry"), api<{ metrics: any[] }>("/metrics")]);
  const loaded = d.datasets.filter((x: any) => x.loaded).length;
  return (
    <div className="space-y-6">
      <PageHeader title="Sources and Methods" crumbs={crumbsFor("/sources")} badges={<><Badge>{d.sources.length} registered sources</Badge><Badge>{loaded} of {d.datasets.length} datasets loaded</Badge><Badge>{m.metrics.length} measures</Badge></>}
        description="Where does each number come from? See the file, the date and the limits, and learn what the Atlas will not publish." />
      <Card>
        <CardTitle sub="Each load is a dated version. Earlier versions are kept, so a bad load can be undone.">Datasets</CardTitle>
        <DatasetTable rows={d.datasets} />
      </Card>
      <Card>
        <CardTitle sub="Ten steps from source to publication">Data pipeline</CardTitle>
        <ol className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">{d.pipeline.map((s: string, i: number) => <li key={s} className="rounded-lg border border-line p-3"><p className="text-xs font-medium text-muted">Step {i + 1}</p><p className="font-semibold">{s}</p><p className="mt-1 text-sm text-muted">{STEP[s]}</p></li>)}</ol>
        <p className="mt-3 text-sm text-muted">Publication workflow: {d.workflow.map((w: string) => w[0].toUpperCase() + w.slice(1)).join(" → ")}. Nothing is published automatically.</p>
      </Card>
      <Suspense><Compatibility metrics={m.metrics.filter((x: any) => x.observations).map((x: any) => ({ slug: x.slug, name: x.name }))} /></Suspense>
      <Card>
        <CardTitle sub="What each measure counts, in which unit, and where it stops">Measures</CardTitle>
        <MetricTable rows={m.metrics} />
      </Card>
      <div className="grid gap-5 lg:grid-cols-2">
        <Card id="disclosure" className="scroll-mt-20">
          <CardTitle>Disclosure policy</CardTitle>
          <ul className="list-disc space-y-1.5 pl-5 text-sm">
            <li>The finest geography published is the <strong>{d.disclosure.finest_geography}</strong>. There are no facility locations, routes or start-and-end pairs in the Atlas.</li>
            <li>A state total from fewer than <strong>{d.disclosure.min_cell_size}</strong> reporting agencies is hidden; values withheld by the source stay withheld.</li>
            <li>Vehicles, stations and terminals are general types. Dependencies link whole sectors, not named companies or sites.</li>
            <li>The Atlas does not combine public data into profiles of real sites, does not publish layouts, trip histories or security details, and does not rank anyone by weakness.</li>
            <li>Safety and security content is defensive and educational; labs use only made-up examples.</li>
            <li>That a source is public does not make every combination of its data appropriate to republish; combinations are reviewed against these rules on the server.</li>
          </ul>
        </Card>
        <Card id="privacy" className="scroll-mt-20">
          <CardTitle>Privacy</CardTitle>
          <ul className="list-disc space-y-1.5 pl-5 text-sm">
            <li>No account is needed to read, learn, run a lab or use the self-check. Guest bookmarks, course progress and answers stay in your browser. Practice files are never uploaded.</li>
            <li>Accounts store an e-mail address, an optional display name and a salted password hash. You can delete your account and its data at any time.</li>
            <li>Saved assessments are private to their owner, are never included in search, the knowledge graph, exports, share links or assistant answers, and are not used for analytics or ranking.</li>
            <li>There are no advertising or third-party tracking scripts; maps and charts are served from this site.</li>
          </ul>
        </Card>
      </div>
      <Card>
        <CardTitle sub="How records are classified. The classification decides who can ever see a record.">Data classifications</CardTitle>
        <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">{d.classifications.map((c: string) => <div key={c}><dt className="font-medium capitalize">{c.replace(/_/g, " ")}</dt><dd className="text-muted">{CLASS[c]}</dd></div>)}</dl>
      </Card>
      <Card>
        <CardTitle sub="Publishers, licenses and how many published records cite each source">Source registry</CardTitle>
        <SourceTable rows={d.sources} />
      </Card>
      {d.ingestion_jobs.length > 0 && (
        <Card>
          <CardTitle sub="Most recent ingestion runs recorded in this database">Ingestion log</CardTitle>
          <ul className="divide-y divide-line text-sm">{d.ingestion_jobs.map((j: any) => <li key={j.id} className="flex flex-wrap items-baseline gap-x-4 gap-y-1 py-1.5"><span className="font-mono">{j.adapter}</span><span className="text-muted">{j.dataset}</span><Badge tone={j.status === "succeeded" ? "positive" : "caution"}>{j.status}</Badge><span className="num ml-auto text-muted">{j.rows_loaded?.toLocaleString() ?? 0} loaded · {j.rows_rejected ?? 0} rejected · {String(j.started_at).slice(0, 10)}</span></li>)}</ul>
        </Card>
      )}
      <Callout title="For developers">The public API is documented at <a className="link" href="/api/docs">/api/docs</a> (OpenAPI). Observations can be downloaded as CSV with full provenance columns from any statistics page. Contributors: see <code>DATA_DICTIONARY.md</code>, <code>DISCLOSURE_POLICY.md</code> and <code>METHODOLOGY.md</code> in the repository. Reviewers manage the queue in <Link className="link" href="/admin">Administration</Link>.</Callout>
    </div>
  );
}
