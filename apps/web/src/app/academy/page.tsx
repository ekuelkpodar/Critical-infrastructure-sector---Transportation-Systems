import type { Metadata } from "next";
import { Badge, Callout } from "@atlas/ui";
import { getList } from "@/components/content";
import { PageHeader, crumbsFor } from "@/components/PageHeader";
import { CourseGrid } from "./CourseGrid";

export const metadata: Metadata = { title: "Academy", description: "Short free courses on seven modes, freight math, passenger counts and protecting records." };
export default async function Page() {
  const list = await getList("learning_courses");
  const lessons = list.items.reduce((a, c: any) => a + (c.lessons ?? 0), 0), questions = list.items.reduce((a, c: any) => a + (c.questions ?? 0), 0);
  return (
    <div className="space-y-5">
      <PageHeader title="Academy" crumbs={crumbsFor("/academy")} badges={<><Badge>{list.count} courses</Badge><Badge>{lessons} lessons</Badge><Badge>{questions} quiz questions</Badge><Badge tone="positive">No account needed</Badge></>}
        description="Learn one mode in a few minutes, or build a skill for work. Each course has short lessons and a quiz with answers explained." />
      <Callout title="Guest mode">Your progress is saved in this browser only. Nothing about your learning is sent to the server, and clearing your browser data clears it.</Callout>
      <CourseGrid courses={list.items as any} />
    </div>
  );
}
