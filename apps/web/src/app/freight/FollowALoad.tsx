"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Contrast, Pause, Play, RotateCcw } from "lucide-react";
import { Badge, Button, Callout, Card, CardTitle, SyntheticBadge, cx } from "@atlas/ui";
import { BarChart } from "@/components/charts";
import { Box, FlatcarShape, LocomotiveShape, TruckShape } from "@/components/illustrations";
import { countDeliveries, freightActivity, money, num, reconcileReceipt } from "@/lib/accounting";
import { useUrlState } from "@/lib/urlstate";
import { DEFINITIONS, PRESETS, ROLES, type PresetKey, type Stage } from "./scenario";

const ACK = { ack_id: "FICT-ACK-001", shipment_id: "FICT-SHP-001", received: "complete" };

export function FollowALoad() {
  const [s, set] = useUrlState({ trip: "intermodal", step: "0", contrast: "" });
  const [playing, setPlaying] = useState(false);
  const key: PresetKey = s.trip === "direct" ? "direct" : "intermodal";
  const p = PRESETS[key], last = p.stages.length - 1;
  const step = Math.min(last, Math.max(0, Number.parseInt(s.step, 10) || 0));
  const st = p.stages[step];
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const go = (n: number, focus = false) => { const k = Math.min(last, Math.max(0, n)); set({ step: String(k) }); if (focus) tabs.current[k]?.focus(); };

  useEffect(() => {
    if (!playing) return;
    if (step >= last) { setPlaying(false); return; }
    const t = setTimeout(() => go(step + 1), 3500);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, step]);

  const total = useMemo(() => freightActivity(p.tons, p.legs), [p]);
  const soFar = st.legsDone ? freightActivity(p.tons, p.legs.slice(0, st.legsDone)) : null;
  const acks = step >= p.stages.findIndex((x) => x.key === "duplicate") ? [ACK, ACK] : st.delivered ? [ACK] : [];
  const deliveries = countDeliveries(acks);
  const ledger = p.stages.slice(0, step + 1).flatMap((x) => x.docs.map((d) => ({ ...d, stage: x.title })));
  const review = reconcileReceipt("1750", "1800");
  const onKey = (e: React.KeyboardEvent) => {
    const to = e.key === "ArrowRight" || e.key === "ArrowDown" ? step + 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? step - 1 : e.key === "Home" ? 0 : e.key === "End" ? last : null;
    if (to !== null) { e.preventDefault(); setPlaying(false); go(to, true); }
  };
  const counters: [string, string, string?][] = [
    ["Shipments", "1", "never changes"], ["Cargo", `${num(total.cargoShortTons)} short tons`, "never changes"], ["Loaded legs", String(soFar?.loadedLegs ?? 0)], ["Transfers between modes", String(st.at === "ramp" ? (soFar?.modalTransfers ?? 0) + 1 : soFar?.modalTransfers ?? 0)],
    ["Loaded miles", soFar ? num(soFar.loadedMiles) : "0"], ["Ton-miles", soFar ? num(soFar.tonMiles) : "0"], ["Deliveries", String(deliveries.deliveries), deliveries.duplicatesIgnored ? `${deliveries.duplicatesIgnored} duplicate ignored` : undefined],
  ];

  return (
    <div className={cx("space-y-5", s.contrast === "1" && "high-contrast")} id="follow-a-load">
      <Card>
        <CardTitle sub={p.note} action={<>
          <Button size="sm" aria-pressed={s.contrast === "1"} onClick={() => set({ contrast: s.contrast === "1" ? "" : "1" })}><Contrast size={14} aria-hidden />High contrast</Button>
          <Button size="sm" onClick={() => { setPlaying(false); set({ trip: "", step: "", contrast: "" }); }}><RotateCcw size={14} aria-hidden />Reset</Button></>}>Follow a load <SyntheticBadge label="Fictional trip" /></CardTitle>
        <div role="radiogroup" aria-label="Trip" className="no-print mb-4 inline-flex flex-wrap gap-1 rounded-lg bg-surface-2 p-1">
          {(Object.keys(PRESETS) as PresetKey[]).map((k) => <button key={k} type="button" role="radio" aria-checked={k === key} onClick={() => { setPlaying(false); set({ trip: k, step: "0" }); }} className={cx("rounded-md px-3 py-1.5 text-sm font-medium", k === key ? "bg-surface text-fg shadow-sm" : "text-muted hover:text-fg")}>{PRESETS[k].label}</button>)}
        </div>
        <Scene stage={st} trip={key} />
        <div className="no-print mt-3 flex flex-wrap items-center gap-2">
          <Button onClick={() => { setPlaying(false); go(step - 1); }} disabled={step === 0}><ChevronLeft size={15} aria-hidden />Back</Button>
          <Button variant="primary" onClick={() => { setPlaying(false); go(step + 1); }} disabled={step === last}>Next step<ChevronRight size={15} aria-hidden /></Button>
          <Button onClick={() => { if (step === last) go(0); setPlaying((v) => !v); }}>{playing ? <Pause size={14} aria-hidden /> : <Play size={14} aria-hidden />}{playing ? "Pause" : "Play"}</Button>
          <span className="text-xs text-muted">Or select a step and use the arrow keys.</span>
        </div>
        <div role="tablist" aria-label="Steps of the trip" onKeyDown={onKey} className="no-print mt-3 flex flex-wrap gap-1.5">
          {p.stages.map((x, i) => <button key={x.key} ref={(el) => { tabs.current[i] = el; }} type="button" role="tab" id={`step-${i}`} aria-selected={i === step} aria-controls="step-panel" tabIndex={i === step ? 0 : -1} onClick={() => { setPlaying(false); go(i); }}
            className={cx("rounded-full border px-2.5 py-1 text-xs font-medium", i === step ? "border-transparent bg-accent text-accent-fg" : i < step ? "border-accent bg-surface text-fg" : "border-line bg-surface text-muted")}>{i + 1}. {x.title}</button>)}
        </div>
        <div role="tabpanel" id="step-panel" aria-labelledby={`step-${step}`} aria-live="polite" className="mt-4 rounded-lg bg-surface-2 p-4">
          <h3 className="font-semibold">Step {step + 1} of {p.stages.length}. {st.title}</h3>
          <p className="mt-1 max-w-[75ch] text-[0.97rem]">{st.text}</p>
          {st.flag === "conflict" && <p className="mt-2 text-sm"><Badge tone="caution">Needs independent review</Badge> <span className="num">Receipt {money(review.versions[0])} · Invoice {money(review.versions[1])} · Difference {money(review.difference)} · Automatic change {money(review.financialChange)}</span></p>}
        </div>
        <dl className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4 xl:grid-cols-7" aria-label="Running counts">
          {counters.map(([l, v, h]) => <div key={l} className="rounded-md border border-line p-2.5"><dt className="text-xs text-muted">{l}</dt><dd className="num text-lg font-semibold">{v}</dd>{h && <dd className="text-[11px] text-muted">{h}</dd>}</div>)}
        </dl>
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardTitle sub="The highlighted roles act in this step. These are jobs, not real people or companies.">Who does what</CardTitle>
          <RoleGraph stage={st} />
          <ul className="mt-3 grid gap-x-4 gap-y-1 text-sm sm:grid-cols-2">{ROLES.map((r) => <li key={r.key}><span className={cx("font-medium", (r.key === st.from || r.key === st.to) && "text-accent")}>{r.label}.</span> <span className="text-muted">{r.does}</span></li>)}</ul>
        </Card>
        <Card>
          <CardTitle sub="Each document answers one question. It grows as you step.">Paper trail</CardTitle>
          <div className="overflow-x-auto"><table className="w-full text-sm"><caption className="sr-only">Documents created so far</caption>
            <thead className="text-left text-xs text-muted"><tr><th scope="col" className="py-1 pr-3">Document</th><th scope="col" className="py-1 pr-3">What it shows</th><th scope="col" className="py-1 pr-3">Fictional number</th><th scope="col" className="py-1">State</th></tr></thead>
            <tbody>{ledger.map((d, i) => <tr key={i} className="border-t border-line align-top"><td className="py-1.5 pr-3 font-medium">{d.name}</td><td className="py-1.5 pr-3 text-muted">{d.shows}</td><td className="py-1.5 pr-3 font-mono text-xs">{d.ref}</td><td className="py-1.5"><Badge tone={d.state ? "caution" : "positive"}>{d.state ?? "recorded"}</Badge></td></tr>)}</tbody></table></div>
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardTitle sub={`${num(total.cargoShortTons)} short tons × ${num(total.loadedMiles)} loaded miles = ${num(total.tonMiles)} ton-miles`}>Where the ton-miles come from</CardTitle>
          <BarChart title={`Ton-miles by leg, ${p.label.toLowerCase()}`} unit="ton-miles" horizontal labels categories={total.legs.map((l) => `Leg ${l.leg}: ${l.mode}, ${num(l.miles)} mi`)} series={[{ name: "Ton-miles", slot: 0, data: total.legs.map((l) => l.tonMiles.toNumber()) }]} height={60 + total.legs.length * 42} source="Synthetic teaching example" />
          <p className="mt-2 text-sm">{Object.entries(total.byMode).map(([m, v]) => `${m[0].toUpperCase()}${m.slice(1)}: ${num(v)}`).join(". ")}. The parts add up to the whole.</p>
          <div className="mt-3"><Callout tone="caution" title={key === "intermodal" ? "It is never 36 tons" : "Still 12 tons"}>{key === "intermodal" ? "The same 12 tons ride three legs. Adding 12 + 12 + 12 would count the cargo three times. What adds up is the work done: ton-miles." : "One leg or three, the cargo is counted once. Here it is easy to see, because there is only one leg."}</Callout></div>
        </Card>
        <Card>
          <CardTitle sub="The same cargo, moved two ways">Compare the two trips</CardTitle>
          <TripTable />
          <p className="mt-2 text-xs text-muted">This compares counts only. It does not say which trip is cheaper, faster or cleaner; that needs evidence this example does not have.</p>
        </Card>
      </div>

      <Card>
        <CardTitle sub="Seven words people often mix up">What each word means</CardTitle>
        <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{DEFINITIONS.map(([t, d, c]) => <div key={t} className="rounded-md border border-line p-3"><dt className="font-semibold">{t}</dt><dd className="mt-0.5 text-sm">{d}</dd><dd className="mt-1 text-xs text-muted">{c}</dd></div>)}</dl>
      </Card>

      <details className="rounded-lg border border-line bg-surface p-4" id="transcript"><summary className="cursor-pointer font-semibold">Read the whole trip as text</summary>
        <ol className="mt-3 max-w-[75ch] list-decimal space-y-2 pl-5 text-[0.95rem]">{p.stages.map((x) => <li key={x.key}><span className="font-medium">{x.title}.</span> {x.text} <span className="text-muted">Documents: {x.docs.map((d) => d.name.toLowerCase()).join(", ")}.</span></li>)}</ol>
        <p className="mt-3 max-w-[75ch] text-[0.95rem]">Result: 1 shipment, {num(total.cargoShortTons)} short tons, {total.loadedLegs} loaded {total.loadedLegs === 1 ? "leg" : "legs"}, {total.modalTransfers} modal transfers, {num(total.loadedMiles)} loaded miles, {num(total.tonMiles)} ton-miles and 1 delivery.</p>
      </details>
    </div>
  );
}

function TripTable() {
  const a = freightActivity(PRESETS.intermodal.tons, PRESETS.intermodal.legs), b = freightActivity(PRESETS.direct.tons, PRESETS.direct.legs);
  const rows: [string, string, string][] = [["Shipments", "1", "1"], ["Cargo (short tons)", num(a.cargoShortTons), num(b.cargoShortTons)], ["Loaded legs", String(a.loadedLegs), String(b.loadedLegs)], ["Modal transfers", String(a.modalTransfers), String(b.modalTransfers)], ["Loaded miles", num(a.loadedMiles), `${num(b.loadedMiles)} (hypothetical)`], ["Ton-miles", num(a.tonMiles), num(b.tonMiles)], ["  by truck", num(a.byMode.truck), num(b.byMode.truck)], ["  by rail", num(a.byMode.rail), "0"]];
  return <table className="w-full text-sm"><caption className="sr-only">Two fictional trips compared</caption><thead className="text-left text-xs text-muted"><tr><th scope="col" className="py-1.5 pr-3">Count</th><th scope="col" className="py-1.5 pr-3 text-right">Truck, train, truck</th><th scope="col" className="py-1.5 text-right">One truck</th></tr></thead>
    <tbody>{rows.map(([l, x, y]) => <tr key={l} className="border-t border-line"><th scope="row" className={cx("py-1.5 pr-3 text-left font-normal", l.startsWith(" ") && "pl-4 text-muted")}>{l.trim()}</th><td className="num py-1.5 pr-3 text-right font-medium">{x}</td><td className="num py-1.5 text-right font-medium">{y}</td></tr>)}</tbody></table>;
}

/** Original schematic. The container keeps one position scale (0 to 1) so the eye follows one object through the trip. */
function Scene({ stage, trip }: { stage: Stage; trip: PresetKey }) {
  const x0 = 60, x1 = 660, X = (t: number) => x0 + (x1 - x0) * t, cx0 = X(stage.pos), y = 112;
  const moving = stage.at === "truck" || stage.at === "rail";
  const boxY = stage.at === "truck" ? y - 46 : stage.at === "rail" ? y - 47 : stage.at === "ramp" ? y - 78 : y - 31;
  const label = `${stage.title}. The container is ${stage.pos === 0 ? "at the sender" : stage.pos === 1 ? "at the receiver" : "at a transfer point"}${moving ? `, on a ${stage.at === "rail" ? "train" : "truck"}` : ""}.`;
  return (
    <div className="overflow-x-auto rounded-lg bg-surface-2">
      <svg viewBox="0 0 780 170" role="img" aria-label={label} className="block w-full min-w-[620px]">
        {trip === "intermodal" ? <>
          <line x1={X(0)} x2={X(0.2)} y1={y} y2={y} stroke="var(--fg)" strokeWidth={5} /><line x1={X(0.8)} x2={X(1)} y1={y} y2={y} stroke="var(--fg)" strokeWidth={5} />
          <line x1={X(0.2)} x2={X(0.8)} y1={y} y2={y} stroke="var(--fg)" strokeWidth={2} />{Array.from({ length: 36 }, (_, i) => <line key={i} x1={X(0.2) + 5 + i * 10} x2={X(0.2) + 5 + i * 10} y1={y + 2} y2={y + 7} stroke="var(--muted)" strokeWidth={3} />)}
        </> : <line x1={X(0)} x2={X(1)} y1={y} y2={y} stroke="var(--fg)" strokeWidth={5} />}
        {(trip === "intermodal" ? [[0, "Sender"], [0.2, "Rail ramp"], [0.8, "Rail ramp"], [1, "Receiver"]] as [number, string][] : [[0, "Sender"], [1, "Receiver"]] as [number, string][]).map(([t, l], i) => <g key={i}><circle cx={X(t)} cy={y} r={7} fill="var(--surface)" stroke="var(--accent)" strokeWidth={3} /><text x={X(t)} y={y + 28} textAnchor="middle" fontSize={13} fill="var(--fg)">{l}</text></g>)}
        {(trip === "intermodal" ? [[0.1, "truck, 40 mi"], [0.5, "rail, 600 mi"], [0.9, "truck, 60 mi"]] as [number, string][] : [[0.5, "truck, 650 mi (hypothetical)"]] as [number, string][]).map(([t, l]) => <text key={l} x={X(t)} y={y + 46} textAnchor="middle" fontSize={12} fill="var(--muted)">{l}</text>)}
        <g style={{ transform: `translateX(${cx0 - 37}px)`, transition: "transform 1.2s ease-in-out" }}>
          {stage.at === "truck" && <TruckShape x={-4} y={y} />}
          {stage.at === "rail" && <><FlatcarShape x={-10} y={y} w={94} /><LocomotiveShape x={92} y={y} /></>}
          {stage.at === "ramp" && <path d={`M-12 ${y} V${y - 100} H86 V${y} M37 ${y - 100} V${y - 78}`} fill="none" stroke="var(--fg)" strokeWidth={4} />}
          <Box x={0} y={boxY} label="12 tons" />
        </g>
        <text x={16} y={22} fontSize={12} fill="var(--muted)">Not to scale. Fictional.</text>
      </svg>
    </div>
  );
}

const POS: Record<string, [number, number]> = { shipper: [70, 40], broker: [230, 40], dispatcher: [390, 40], carrier: [390, 130], receiving: [230, 130], billing: [70, 130] };
const LINKS: [string, string][] = [["shipper", "broker"], ["broker", "dispatcher"], ["dispatcher", "carrier"], ["carrier", "receiving"], ["receiving", "billing"], ["carrier", "billing"]];
function RoleGraph({ stage }: { stage: Stage }) {
  const on = (a: string, b: string) => stage.to && ((a === stage.from && b === stage.to) || (b === stage.from && a === stage.to));
  const label = (k: string) => ROLES.find((r) => r.key === k)!.label;
  return (
    <svg viewBox="0 0 460 176" role="img" aria-label={`In this step the ${label(stage.from).toLowerCase()} acts${stage.to && stage.to !== stage.from ? ` and hands over to the ${label(stage.to).toLowerCase()}` : ""}.`} className="w-full">
      {LINKS.map(([a, b]) => { const [x1, y1] = POS[a], [x2, y2] = POS[b]; const arc = a === "carrier" && b === "billing"; return <path key={a + b} d={arc ? `M${x1} ${y1} Q230 205 ${x2} ${y2}` : `M${x1} ${y1} L${x2} ${y2}`} fill="none" stroke={on(a, b) ? "var(--accent)" : "var(--line)"} strokeWidth={on(a, b) ? 4 : 2} strokeDasharray={on(a, b) ? undefined : "5 5"} />; })}
      {ROLES.map((r) => { const [x, y] = POS[r.key], act = r.key === stage.from || r.key === stage.to; return <g key={r.key}><rect x={x - 58} y={y - 17} width={116} height={34} rx={8} fill={act ? "var(--accent)" : "var(--surface)"} stroke={act ? "var(--accent)" : "var(--line)"} strokeWidth={2} /><text x={x} y={y + 4.5} textAnchor="middle" fontSize={12.5} fontWeight={act ? 700 : 500} fill={act ? "var(--accent-fg)" : "var(--fg)"}>{r.label}</text></g>; })}
    </svg>
  );
}
