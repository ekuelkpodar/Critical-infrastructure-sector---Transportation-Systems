"use client";
import { RotateCcw } from "lucide-react";
import { Button, Callout, Card, CardTitle, Field, SyntheticBadge, cx, inputClass } from "@atlas/ui";
import { BarChart } from "@/components/charts";
import { Person } from "@/components/illustrations";
import { num, passengerActivity } from "@/lib/accounting";
import { useUrlState } from "@/lib/urlstate";

const TRANSFER = [{ mode: "bus", miles: "3" }, { mode: "rail", miles: "7" }], DIRECT = [{ mode: "direct", miles: "10" }];

export function PassengerJourney() {
  const [s, set] = useUrlState({ people: "1" });
  const n = Math.min(50, Math.max(1, Number.parseInt(s.people, 10) || 1));
  const a = passengerActivity(n, TRANSFER), b = passengerActivity(n, DIRECT);
  const rows: [string, string, string, string][] = [
    ["Travelers", String(a.travelers), String(b.travelers), "People"], ["Journeys", String(a.linkedJourneys), String(b.linkedJourneys), "Door to door, counted once"], ["Boardings", String(a.unlinkedTrips), String(b.unlinkedTrips), "Each time someone gets on"],
    ["Transfers", String(a.transfers), String(b.transfers), "Changes between vehicles"], ["Passenger-miles", num(a.passengerMiles), num(b.passengerMiles), "People times distance"],
  ];
  return (
    <div className="space-y-5">
      <Card>
        <CardTitle sub="A made-up journey: 3 miles by bus, then 7 miles by train." action={<Button size="sm" onClick={() => set({ people: "" })}><RotateCcw size={14} aria-hidden />Reset</Button>}>One journey, two boardings <SyntheticBadge label="Fictional journey" /></CardTitle>
        <div className="no-print mb-3 flex flex-wrap items-end gap-3">
          <div className="flex gap-1" role="group" aria-label="Number of travelers">{[1, 4].map((k) => <Button key={k} size="md" variant={n === k ? "primary" : "secondary"} aria-pressed={n === k} onClick={() => set({ people: String(k) })}>{k} {k === 1 ? "traveler" : "travelers"}</Button>)}</div>
          <div className="w-40"><Field label="Or choose, 1 to 50" htmlFor="people"><input id="people" type="number" min={1} max={50} step={1} className={inputClass} value={n} onChange={(e) => set({ people: e.target.value })} /></Field></div>
        </div>
        <div className="overflow-x-auto rounded-lg bg-surface-2">
          <svg viewBox="0 0 720 170" role="img" className="block w-full min-w-[560px]" aria-label={`${n} ${n === 1 ? "traveler rides" : "travelers ride"} a bus for 3 miles, changes once, and rides a train for 7 miles. Another path goes direct for 10 miles.`}>
            <line x1={90} x2={262} y1={70} y2={70} stroke="var(--series-4)" strokeWidth={8} /><line x1={262} x2={650} y1={70} y2={70} stroke="var(--series-1)" strokeWidth={8} /><path d="M90 70 Q370 200 650 70" fill="none" stroke="var(--muted)" strokeWidth={3} strokeDasharray="8 6" />
            {([[90, "Home"], [262, "Change here"], [650, "Work"]] as const).map(([x, l]) => <g key={l}><circle cx={x} cy={70} r={9} fill="var(--surface)" stroke="var(--fg)" strokeWidth={3} /><text x={x} y={100} textAnchor="middle" fontSize={13} fill="var(--fg)">{l}</text></g>)}
            <text x={176} y={56} textAnchor="middle" fontSize={13} fontWeight={600} fill="var(--fg)">bus, 3 mi</text><text x={470} y={56} textAnchor="middle" fontSize={13} fontWeight={600} fill="var(--fg)">train, 7 mi</text><text x={370} y={158} textAnchor="middle" fontSize={13} fill="var(--muted)">direct ride, 10 mi</text>
            {Array.from({ length: Math.min(n, 6) }, (_, i) => <Person key={i} x={22 + (i % 3) * 16} y={62 + Math.floor(i / 3) * 34} />)}
          </svg>
        </div>
        <p className="mt-3 max-w-[75ch]" role="status" aria-live="polite">{n} {n === 1 ? "person makes" : "people make"} {a.linkedJourneys} {n === 1 ? "journey" : "journeys"}. With one change that is <strong>{a.unlinkedTrips} boardings</strong>; going direct it is <strong>{b.unlinkedTrips}</strong>. Either way it is <strong>{num(a.passengerMiles)} passenger-miles</strong>.</p>
      </Card>
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardTitle sub="Same people, same distance, different boarding count">Bus and train, or direct?</CardTitle>
          <table className="w-full text-sm"><caption className="sr-only">Counts for {n} {n === 1 ? "traveler" : "travelers"}</caption><thead className="text-left text-xs text-muted"><tr><th scope="col" className="py-1.5 pr-3">Count</th><th scope="col" className="py-1.5 pr-3 text-right">Bus and train</th><th scope="col" className="py-1.5 pr-3 text-right">Direct</th><th scope="col" className="py-1.5">Meaning</th></tr></thead>
            <tbody>{rows.map(([l, x, y, d]) => <tr key={l} className="border-t border-line"><th scope="row" className="py-1.5 pr-3 text-left font-medium">{l}</th><td className={cx("num py-1.5 pr-3 text-right", x !== y && "font-semibold text-accent")}>{x}</td><td className={cx("num py-1.5 pr-3 text-right", x !== y && "font-semibold text-accent")}>{y}</td><td className="py-1.5 text-muted">{d}</td></tr>)}</tbody></table>
        </Card>
        <Card>
          <CardTitle sub="Boardings double. People and distance do not.">What changes with a transfer</CardTitle>
          <BarChart title={`Counts for ${n} ${n === 1 ? "traveler" : "travelers"}`} categories={["Travelers", "Journeys", "Boardings"]} series={[{ name: "Bus and train", slot: 0, data: [a.travelers, a.linkedJourneys, a.unlinkedTrips] }, { name: "Direct", slot: 1, data: [b.travelers, b.linkedJourneys, b.unlinkedTrips] }]} height={230} source="Synthetic teaching example" />
          <Callout tone="caution" title="Boardings are not people">If boardings rise, more people may be riding, or the same people may be changing more often. The count alone cannot tell you.</Callout>
        </Card>
      </div>
    </div>
  );
}
