"use client";
import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { Badge, cx } from "@atlas/ui";
import { ConfirmButton } from "@/components/ConfirmButton";
import { useLocal } from "@/lib/client";

export type Progress = Record<string, { lessons: string[]; quiz?: { correct: number; total: number; passed: boolean; at: string } }>;
export const PROGRESS_KEY = "transport-atlas.progress";
type Course = { slug: string; name: string; summary: string; route: string; level: string; category: string; lessons: number; questions: number };
const SECTIONS: [string, string, (c: Course) => boolean][] = [["One course for each mode", "Start anywhere. No background needed.", (c) => c.category === "Mode primers"], ["Skills for everyone", "Beginner courses that cross all modes", (c) => c.category !== "Mode primers" && c.level === "beginner"], ["Skills for work", "Professional courses with more math and more judgment", (c) => c.category !== "Mode primers" && c.level === "professional"]];
const PATHS: [string, string[]][] = [["I want the basics", ["highway-primer", "freight-rail-primer", "intermodal-transfers"]], ["I run a small carrier", ["dispatch-economics-course", "freight-accounting", "continuity-planning"]], ["I work in public transit", ["transit-primer", "passenger-counting-course", "accessible-transport"]], ["I build logistics software", ["data-quality", "vendor-assurance", "cyber-governance"]]];

export function CourseGrid({ courses }: { courses: Course[] }) {
  const [progress, setProgress, ready] = useLocal<Progress>(PROGRESS_KEY, {});
  const done = courses.filter((c) => progress[c.slug]?.quiz?.passed).length;
  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-center gap-4 rounded-lg border border-line bg-surface p-4">
        <div className="min-w-48 flex-1">
          <p className="text-sm font-medium">Your progress: {ready ? done : "…"} of {courses.length} courses completed</p>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-valuemin={0} aria-valuemax={courses.length} aria-valuenow={done} aria-label="Courses completed"><div className="h-full rounded-full bg-positive" style={{ width: `${(done / Math.max(1, courses.length)) * 100}%` }} /></div>
        </div>
        {Object.keys(progress).length > 0 && <ConfirmButton confirmLabel="Clear all progress" onConfirm={() => setProgress({})}>Clear my progress</ConfirmButton>}
      </div>
      <section aria-labelledby="paths"><h2 id="paths" className="text-lg font-semibold">Choose a path</h2><ul className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{PATHS.map(([who, slugs]) => { const cs = slugs.map((s) => courses.find((c) => c.slug === s)).filter((c): c is Course => !!c), next = cs.find((c) => !progress[c.slug]?.quiz?.passed); return <li key={who} className="rounded-lg border border-line bg-surface p-4"><h3 className="font-semibold">{who}</h3><ol className="mt-1 list-decimal space-y-0.5 pl-5 text-sm">{cs.map((c) => <li key={c.slug}><Link className="link" href={c.route}>{c.name}</Link>{progress[c.slug]?.quiz?.passed && <span className="text-positive"> done</span>}</li>)}</ol><p className="mt-2 text-xs text-muted">{ready && !next ? "Path complete" : next && ready ? `Next: ${next.name}` : ""}</p></li>; })}</ul></section>
      {SECTIONS.map(([label, hint, test], key) => {
        const cs = courses.filter(test);
        if (!cs.length) return null;
        return (
          <section key={key} aria-labelledby={`lvl-${key}`}>
            <h2 id={`lvl-${key}`} className="text-lg font-semibold">{label} <span className="ml-2 text-sm font-normal text-muted">{hint}</span></h2>
            <ul className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {cs.map((c) => {
                const p = progress[c.slug]; const read = p?.lessons.length ?? 0; const passed = !!p?.quiz?.passed;
                return (
                  <li key={c.slug}>
                    <Link href={c.route} className={cx("group flex h-full flex-col rounded-lg border bg-surface p-4 hover:border-accent", passed ? "border-positive" : "border-line")}>
                      <span className="flex items-start gap-2"><span className="font-semibold group-hover:text-accent">{c.name}</span>{passed && <CheckCircle2 size={16} aria-label="Completed" className="ml-auto mt-0.5 shrink-0 text-positive" />}</span>
                      <span className="mt-1 line-clamp-3 text-sm text-muted">{c.summary}</span>
                      <span className="mt-auto flex flex-wrap gap-1.5 pt-3"><Badge>{c.lessons} lessons</Badge><Badge>{c.questions} questions</Badge>{ready && read > 0 && !passed && <Badge tone="accent">{read} of {c.lessons} read</Badge>}{passed && <Badge tone="positive">Completed {p!.quiz!.correct}/{p!.quiz!.total}</Badge>}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
