import { notFound } from "next/navigation";
import { Badge, Card, SourceList } from "@atlas/ui";
import { RelatedPanel, detailMetadata, getDetail, getList } from "@/components/content";
import { PageHeader, crumbsFor } from "@/components/PageHeader";
import { CoursePlayer } from "./CoursePlayer";

type P = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: P) { return detailMetadata("learning_courses", (await params).slug); }
export default async function Page({ params }: P) {
  const { slug } = await params;
  const d = await getDetail("learning_courses", slug);
  if (!d) notFound();
  const all = (await getList("learning_courses")).items, next = all[(all.findIndex((c) => c.slug === slug) + 1) % all.length];
  return (
    <article>
      <PageHeader title={d.name} description={d.summary} crumbs={crumbsFor("/academy", d.name)} badges={<><Badge tone="accent">{d.level === "professional" ? "Professional" : "Beginner"}</Badge><Badge>{d.modules.length} lessons</Badge><Badge>{d.quiz.length} quiz questions</Badge>{d.last_verified && <Badge tone="positive">Reviewed {d.last_verified}</Badge>}</>} />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0 space-y-5">
          <CoursePlayer slug={d.slug} name={d.name} modules={d.modules} quiz={d.quiz} next={next ? { name: next.name, route: next.route } : null} />
          <RelatedPanel related={d.related} graphKey={d.key} />
        </div>
        <aside className="space-y-4">
          {(d.details.objectives as string[] | undefined)?.length ? <Card><h2 className="mb-2 text-base font-semibold">You will learn to</h2><ul className="list-disc space-y-1 pl-5 text-sm">{(d.details.objectives as string[]).map((o) => <li key={o}>{o}</li>)}</ul></Card> : null}
          <Card><SourceList sources={d.sources} title="Sources and further reading" /><p className="mt-3 text-xs text-muted">The lessons are original summaries. Check rules and technical details in the sources. A finished course is not a license or certificate.</p></Card>
        </aside>
      </div>
    </article>
  );
}
