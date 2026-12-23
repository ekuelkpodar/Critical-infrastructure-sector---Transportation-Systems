import type { Metadata } from "next";
import { Suspense } from "react";
import { Badge, Loading } from "@atlas/ui";
import { getList } from "@/components/content";
import { PageHeader, crumbsFor } from "@/components/PageHeader";
import { Glossary } from "./Glossary";

export const metadata: Metadata = { title: "Glossary", description: "Transportation words in plain language, each with an example and a common mistake." };
export default async function Page() {
  const list = await getList("glossary_terms");
  return <div><PageHeader title="Glossary" crumbs={crumbsFor("/glossary")} badges={<Badge>{list.count} words</Badge>} description="Short definitions, each with an example and a mistake to avoid. Select a word to get a link to it." /><Suspense fallback={<Loading />}><Glossary terms={list.items as any} /></Suspense></div>;
}
