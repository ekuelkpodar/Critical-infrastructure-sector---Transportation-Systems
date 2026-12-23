import Link from "next/link";
import { ContentDetailPage, detailMetadata } from "@/components/content";
import { ContainerExplainer } from "@/components/ContainerExplainer";
import { ModeIllustration } from "@/components/illustrations";
import { Card } from "@atlas/ui";

type P = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: P) { return detailMetadata("transport_archetypes", (await params).slug); }
export default async function Page({ params }: P) {
  const { slug } = await params;
  return <ContentDetailPage table="transport_archetypes" slug={slug} moduleHref="/encyclopedia" order={["what_it_carries", "who_runs_it", "how_it_is_counted", "easily_confused_with", "lifecycle", "who_works_on_it", "environment"]}
    after={() => (["container", "container-chassis", "container-ship", "well-car"].includes(slug) ? <ContainerExplainer /> : null)}
    aside={(d) => <Card className="!p-0 overflow-hidden"><ModeIllustration slug={d.modes?.[0]} className="block w-full" /><p className="p-3 text-xs text-muted">The scene shows the mode, not this item. {d.modes?.map((m: string, i: number) => <span key={m}>{i > 0 && ", "}<Link className="link" href={`/modes/${m}`}>{m.replace(/-/g, " ")}</Link></span>)}</p></Card>} />;
}
