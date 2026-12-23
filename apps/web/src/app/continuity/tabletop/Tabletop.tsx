"use client";
import { useState } from "react";
import Link from "next/link";
import { Printer, RotateCcw } from "lucide-react";
import { Badge, Button, Callout, Card, CardTitle, buttonClass, cx } from "@atlas/ui";
import { reconcileReceipt, money, backlogPath } from "@/lib/accounting";
import { LineChart } from "@/components/charts";
import { useUrlState } from "@/lib/urlstate";

type Opt = { text: string; ok: boolean; why: string };
const STAGES: { time: string; title: string; facts: string; question: string; role: string; options: Opt[]; control: [string, string] }[] = [
  { time: "8:00", title: "The records system stops", role: "Receiving clerk", facts: "A fictional load has arrived. The clerk cannot open the delivery record. Staff want to keep working.", question: "What should the clerk do first?", options: [
    { text: "Use the numbered paper form and tell the incident lead", ok: true, why: "The numbered form keeps one record per delivery. The lead now knows the clock is running." }, { text: "Wait until the system comes back", ok: false, why: "Deliveries keep arriving. Waiting builds a pile of work with no record." }, { text: "Take notes on a personal phone", ok: false, why: "Private notes are hard to find, protect and check later." }], control: ["/continuity/records-recovery", "Bring records back"] },
  { time: "9:30", title: "The same receipt arrives twice", role: "Receiving clerk", facts: "The signed receipt was photographed and sent twice. Both copies carry the same receipt number.", question: "How many deliveries happened?", options: [
    { text: "One. Match the receipt number and keep both messages", ok: true, why: "A second copy is not a second delivery. The number shows that both describe one event." }, { text: "Two. There are two messages", ok: false, why: "That would count 24 tons delivered when 12 tons arrived." }, { text: "None. Delete both to be safe", ok: false, why: "Deleting removes the only proof that the goods arrived." }], control: ["/glossary?term=proof-of-delivery", "Proof of delivery"] },
  { time: "11:00", title: "The totals do not match", role: "Billing reviewer", facts: "The receipt supports $1,750.00. The invoice asks for $1,800.00. Someone wants it fixed before lunch.", question: "What happens to the $50.00 difference?", options: [
    { text: "Keep both versions and send them to an independent reviewer", ok: true, why: "Nobody changes the money until a person who did not write either document has looked." }, { text: "Change the receipt to match the invoice", ok: false, why: "That alters evidence. The first version must stay as it was." }, { text: "Let the software pay the lower amount", ok: false, why: "An automatic change hides the disagreement and may be wrong." }], control: ["/defense/stop-automatic-changes", "Pause automatic changes"] },
  { time: "13:00", title: "A message asks for new bank details", role: "Billing reviewer", facts: "An email says the carrier has a new bank account because of the outage. It sounds urgent.", question: "What do you do?", options: [
    { text: "Call the carrier on a number you already had", ok: true, why: "A known number does not depend on the message. An outage is a common excuse for fraud." }, { text: "Reply and ask if it is real", ok: false, why: "If the sender is a fraudster, the fraudster will answer." }, { text: "Update it now and check later", ok: false, why: "Money sent to the wrong account is hard to get back." }], control: ["/threats/freight-identity-fraud", "Freight identity fraud"] },
  { time: "Next day", title: "The system is back", role: "Incident lead", facts: "Paper forms have piled up. New records are arriving too. Everyone is tired.", question: "How do you catch up?", options: [
    { text: "Enter forms in number order, check a sample and record what was late", ok: true, why: "The numbers show gaps. A sample check finds typing errors before they spread." }, { text: "Enter only today’s records and drop the paper", ok: false, why: "Yesterday’s deliveries would have no record and nobody could be paid correctly." }, { text: "Skip checks to save time", ok: false, why: "Fast errors turn into slow disputes." }], control: ["/continuity/after-action-review", "After-action review"] },
];

export function Tabletop() {
  const [s, set] = useUrlState({ step: "1" });
  const [picks, setPicks] = useState<Record<number, number>>({}), [notes, setNotes] = useState("");
  const i = Math.min(STAGES.length, Math.max(1, Number.parseInt(s.step, 10) || 1)) - 1, st = STAGES[i], pick = picks[i], rec = reconcileReceipt("1750", "1800"), done = Object.keys(picks).length === STAGES.length;
  const path = backlogPath({ initial: 10, arrivals: 50, constrainedCapacity: 0, constrainedDays: 1, recoveryCapacity: 60 });
  return (
    <div className="space-y-5">
      <ol className="flex flex-wrap gap-1.5" aria-label="Stages">{STAGES.map((x, k) => <li key={x.title}><button type="button" aria-current={k === i ? "step" : undefined} onClick={() => set({ step: String(k + 1) })} className={cx("rounded-full border px-3 py-1 text-xs font-medium", k === i ? "border-transparent bg-accent text-accent-fg" : picks[k] !== undefined ? "border-accent" : "border-line text-muted")}>{x.time}: {x.title}</button></li>)}</ol>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
        <Card>
          <div className="flex flex-wrap items-center gap-2"><Badge>{st.time}</Badge><Badge tone="accent">Your role: {st.role}</Badge></div>
          <h2 className="mt-2 text-xl font-semibold">{st.title}</h2><p className="mt-1">{st.facts}</p>
          <fieldset className="mt-4"><legend className="font-semibold">{st.question}</legend><div className="mt-2 space-y-2">{st.options.map((o, k) => <label key={o.text} className={cx("flex cursor-pointer gap-2 rounded-lg border p-3", pick === k ? (o.ok ? "border-positive" : "border-caution") : "border-line hover:border-accent")}><input type="radio" className="mt-1" name={`stage-${i}`} checked={pick === k} onChange={() => setPicks((p) => ({ ...p, [i]: k }))} /><span>{o.text}</span></label>)}</div></fieldset>
          <div role="status" aria-live="polite" className="mt-3">{pick !== undefined && <Callout tone={st.options[pick].ok ? "info" : "caution"} title={st.options[pick].ok ? "Good choice" : "Think again"}>{st.options[pick].why} <Link className="link" href={st.control[0]}>Read: {st.control[1]}</Link></Callout>}</div>
          <div className="no-print mt-4 flex flex-wrap justify-between gap-2"><Button disabled={i === 0} onClick={() => set({ step: String(i) })}>Back</Button>{i < STAGES.length - 1 && <Button variant="primary" onClick={() => set({ step: String(i + 2) })}>Next stage</Button>}</div>
        </Card>
        <div className="space-y-5">
          <Card><CardTitle sub="Fictional documents">On the desk</CardTitle><dl className="space-y-1.5 text-sm"><div className="flex justify-between"><dt>Receipt supports</dt><dd className="num font-medium">{money(rec.versions[0])}</dd></div><div className="flex justify-between"><dt>Invoice asks for</dt><dd className="num font-medium">{money(rec.versions[1])}</dd></div><div className="flex justify-between border-t border-line pt-1.5"><dt>Difference</dt><dd className="num font-semibold">{money(rec.difference)}</dd></div><div className="flex justify-between"><dt>Automatic change</dt><dd className="num font-semibold">{money(rec.financialChange)}</dd></div></dl><p className="mt-2 text-xs text-muted">Both versions are kept. An independent reviewer decides.</p></Card>
          <Card className="no-print"><label className="text-sm font-semibold" htmlFor="tt">What would your team do?</label><textarea id="tt" rows={5} className="mt-1 w-full rounded-md border border-line bg-surface p-2 text-sm" value={notes} onChange={(e) => setNotes(e.target.value)} /><p className="text-xs text-muted">These lines stay on this page until you leave it. They are not saved or shared. Leave out real names and systems.</p></Card>
        </div>
      </div>
      {done && <Card><CardTitle sub="Look back at the whole day" action={<><Button size="sm" onClick={() => window.print()}><Printer size={14} aria-hidden />Print</Button><Button size="sm" onClick={() => { setPicks({}); setNotes(""); set({ step: "1" }); }}><RotateCcw size={14} aria-hidden />Start again</Button></>}>After the exercise</CardTitle>
        <div className="grid gap-5 lg:grid-cols-2"><div><ul className="space-y-2 text-sm">{STAGES.map((x, k) => <li key={x.title}><span className="font-medium">{x.title}.</span> {x.options.find((o) => o.ok)!.text}.{picks[k] !== undefined && !x.options[picks[k]].ok && <span className="text-caution"> You chose: {x.options[picks[k]].text}.</span>}</li>)}</ul><h3 className="mt-4 font-semibold">Talk about it</h3><ul className="list-disc space-y-1 pl-5 text-sm"><li>Who is your independent reviewer, and who stands in for them?</li><li>Where are the numbered paper forms today?</li><li>How long can you work this way before customers notice?</li></ul>{notes && <div className="mt-3 text-sm"><h3 className="font-semibold">Your team’s answer</h3><p className="whitespace-pre-wrap">{notes}</p></div>}</div>
          <div><LineChart title="Paper forms still to enter" unit="records" xName="Day" zeroBased height={230} series={[{ name: "Forms waiting", slot: 0, data: path.rows.map((r) => [r.day, r.outstanding] as [number, number]) }]} source="Synthetic teaching example" /><p className="mt-1 text-sm text-muted">One day without the system leaves 60 forms. Then 50 new ones arrive each day and staff can enter 60. Only 10 a day come off the pile, so one bad day takes {path.recoveryDays} days to clear.</p><Link className={`${buttonClass()} mt-3`} href="/lab?model=paperwork-continuity">Try other numbers</Link></div></div></Card>}
    </div>
  );
}
