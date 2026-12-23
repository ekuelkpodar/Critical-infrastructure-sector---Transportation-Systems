import type { Metadata } from "next";
import { PageHeader } from "@/components/PageHeader";
import { Assistant } from "./Assistant";

export const metadata: Metadata = { title: "Ask the Atlas", description: "Ask how trips, tons and boardings are counted. Answers come from published pages, with sources." };
export default function Page() {
  return (
    <div>
      <PageHeader title="Ask the Atlas" crumbs={[{ href: "/", label: "Home" }, { label: "Assistant" }]} actions={false}
        description="Ask in your own words. Answers come only from published pages, and the math is shown step by step." />
      <Assistant />
    </div>
  );
}
