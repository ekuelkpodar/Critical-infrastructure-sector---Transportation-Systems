import type { Metadata } from "next";
import { PageHeader } from "@/components/PageHeader";
import { Admin } from "./Admin";

export const metadata: Metadata = { title: "Administration", robots: { index: false, follow: false } };
export default function Page() {
  return <div><PageHeader title="Administration" crumbs={[{ href: "/", label: "Home" }, { href: "/browse/data", label: "Data" }, { label: "Administration" }]} actions={false} description="Correct or withdraw records, review new data and see who changed what. Only administrators can publish." /><Admin /></div>;
}
