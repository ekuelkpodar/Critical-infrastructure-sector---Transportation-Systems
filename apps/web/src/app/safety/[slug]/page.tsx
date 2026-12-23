import { Callout } from "@atlas/ui";
import { ContentDetailPage, detailMetadata } from "@/components/content";

type P = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: P) { return detailMetadata("safety_controls", (await params).slug); }
export default async function Page({ params }: P) { return <ContentDetailPage table="safety_controls" slug={(await params).slug} moduleHref="/safety" skip={["scope_note"]} order={["why_it_matters", "key_elements", "common_pitfalls"]} after={(d) => d.details.scope_note ? <Callout tone="caution" title="Scope">{d.details.scope_note as string}</Callout> : null} />; }
