import { ContentDetailPage, detailMetadata } from "@/components/content";

type P = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: P) { return detailMetadata("guidance_topics", (await params).slug); }
export default async function Page({ params }: P) { return <ContentDetailPage table="guidance_topics" slug={(await params).slug} moduleHref="/continuity" order={["principles", "checklist", "training_points"]} />; }
