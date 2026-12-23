import type { Metadata } from "next";
import { ContainerExplainer } from "@/components/ContainerExplainer";
import { Library } from "@/components/Library";
import { getList } from "@/components/content";

export const metadata: Metadata = { title: "Encyclopedia", description: "General types of vehicles, infrastructure, services and cargo units, with how each one is counted." };
export default async function Page() {
  const modes = (await getList("transport_modes")).items;
  return <Library href="/encyclopedia" table="transport_archetypes" title="Encyclopedia" noun="entries" facets={[{ key: "category", label: "Kind" }, { key: "modes", label: "Mode", values: modes.map((m) => ({ value: m.slug, label: m.name })) }]}
    description="Plain descriptions of the things that move goods and people. These are general types. No real vehicle, station or site is described." after={<section aria-labelledby="box" className="space-y-3"><h2 id="box" className="text-lg font-semibold">The box that never changes</h2><ContainerExplainer /></section>} />;
}
