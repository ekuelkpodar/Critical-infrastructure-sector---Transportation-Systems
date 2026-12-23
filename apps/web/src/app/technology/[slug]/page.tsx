import { ContentDetailPage, detailMetadata } from "@/components/content";

type P = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: P) { return detailMetadata("technologies", (await params).slug); }
export default async function Page({ params }: P) { return <ContentDetailPage table="technologies" slug={(await params).slug} moduleHref="/technology" skip={["layer"]} order={["why_it_matters", "where_it_is_used", "limits", "safe_use"]} />; }
