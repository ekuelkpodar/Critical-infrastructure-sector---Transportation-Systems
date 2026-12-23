import Link from "next/link";
import type { Metadata } from "next";
import { Callout } from "@atlas/ui";
import { Library } from "@/components/Library";

export const metadata: Metadata = { title: "Threats to Records", description: "Common ways that records and services are disrupted, and how to prevent, notice and respond." };
export default function Page() { return <Library href="/threats" table="threat_categories" title="Threats to Records" noun="threats" description="A trip can go well and still end in trouble if the records are lost, changed or locked. Learn what to look for and what to do first."
  notice={<Callout title="Defense only">Each page says how to prevent, notice and respond. None explains how an attack is carried out. If you suspect a problem now, follow your own incident plan and see <Link className="link" href="/organizations/cisa">CISA</Link>.</Callout>} />; }
