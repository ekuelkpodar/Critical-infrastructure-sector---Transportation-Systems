import Link from "next/link";
import type { Metadata } from "next";
import { Card, buttonClass } from "@atlas/ui";
import { Library } from "@/components/Library";

export const metadata: Metadata = { title: "Continuity", description: "Keep serving people when records, fares, payroll or suppliers stop working." };
export default function Page() { return <Library href="/continuity" table="guidance_topics" title="Continuity" noun="topics" facets={[{ key: "category", label: "Area" }]} description="What if the trucks can roll but nobody can prove what was delivered? Plan how to keep working, then catch up without losing records."
  before={() => <div className="grid gap-4 lg:grid-cols-2"><Card><h2 className="text-lg font-semibold">Practice: the records are down</h2><p className="mt-1 text-sm text-muted">A fictional receipt and invoice do not match, and the records system is out. Work through the day with your team.</p><Link className={`${buttonClass("primary")} mt-3`} href="/continuity/tabletop">Start the exercise</Link></Card><Card><h2 className="text-lg font-semibold">Lab: how long is the catch-up?</h2><p className="mt-1 text-sm text-muted">Change how many records arrive and how many can be handled. See when the pile is gone.</p><Link className={`${buttonClass()} mt-3`} href="/lab?model=paperwork-continuity">Open the lab</Link></Card></div>} />; }
