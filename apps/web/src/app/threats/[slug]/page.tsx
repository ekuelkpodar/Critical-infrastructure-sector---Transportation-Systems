import { ContentDetailPage, detailMetadata } from "@/components/content";

type P = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: P) { return detailMetadata("threat_categories", (await params).slug); }
export default async function Page({ params }: P) { return <ContentDetailPage table="threat_categories" slug={(await params).slug} moduleHref="/threats" order={["what_it_can_do", "how_to_notice_it", "first_response", "how_to_prevent_it", "what_staff_should_know"]} />; }
