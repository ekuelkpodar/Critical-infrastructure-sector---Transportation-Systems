"use client";
import { useState } from "react";
import { Callout, Card, CardTitle, SyntheticBadge, cx } from "@atlas/ui";
import { teu } from "@/lib/accounting";
import { Box, FlatcarShape, TruckShape } from "./illustrations";

const ON = [{ k: "truck", l: "On a truck", t: "The box sits on a chassis. The chassis has its own number and stays behind when the box moves on." }, { k: "train", l: "On a train", t: "The box sits on a railcar. The railcar has its own number too." }, { k: "ship", l: "On a ship", t: "The box is one of many in a stack. The voyage number belongs to the ship." }] as const;
export function ContainerExplainer() {
  const [i, setI] = useState(0); const v = ON[i];
  const a = teu([[20, 2]]), b = teu([[40, 1]]);
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Card>
        <CardTitle sub="Move the box between vehicles. Watch what stays the same.">One box, three vehicles <SyntheticBadge label="Fictional box" /></CardTitle>
        <div role="radiogroup" aria-label="Vehicle" className="no-print flex flex-wrap gap-1.5">{ON.map((x, k) => <button key={x.k} type="button" role="radio" aria-checked={k === i} onClick={() => setI(k)} className={cx("rounded-md border px-3 py-1.5 text-sm font-medium", k === i ? "border-transparent bg-accent text-accent-fg" : "border-line bg-surface")}>{x.l}</button>)}</div>
        <svg viewBox="0 0 360 150" role="img" aria-label={`The same container ${v.l.toLowerCase()}.`} className="mt-3 block w-full rounded-lg bg-surface-2">
          {v.k === "truck" && <><line x1={0} x2={360} y1={126} y2={126} stroke="var(--fg)" strokeWidth={3} /><TruckShape x={96} y={126}><Box x={98} y={72} w={82} h={36} label="FICT 1" /></TruckShape></>}
          {v.k === "train" && <><line x1={0} x2={360} y1={126} y2={126} stroke="var(--fg)" strokeWidth={3} /><FlatcarShape x={126} y={126} w={108}><Box x={139} y={73} w={82} h={36} label="FICT 1" /></FlatcarShape></>}
          {v.k === "ship" && <><rect x={0} y={118} width={360} height={32} fill="var(--series-1)" fillOpacity={0.25} /><path d="M60 104 h240 l-16 30 H80 z" fill="var(--series-7)" stroke="var(--fg)" /><Box x={78} y={82} w={60} h={22} color="var(--series-3)" /><Box x={222} y={82} w={60} h={22} color="var(--series-4)" /><Box x={139} y={68} w={82} h={36} label="FICT 1" /></>}
        </svg>
        <p className="mt-2 text-sm" aria-live="polite">{v.t}</p>
        <dl className="mt-3 grid grid-cols-3 gap-2 text-sm"><div className="rounded-md bg-surface-2 p-2"><dt className="text-xs text-muted">Box number</dt><dd className="font-mono font-semibold">FICT 1</dd></div><div className="rounded-md bg-surface-2 p-2"><dt className="text-xs text-muted">Cargo weight</dt><dd className="num font-semibold">12 short tons</dd></div><div className="rounded-md bg-surface-2 p-2"><dt className="text-xs text-muted">Shipments</dt><dd className="num font-semibold">1</dd></div></dl>
      </Card>
      <Card>
        <CardTitle sub="A slot size, not a weight">What is a TEU?</CardTitle>
        <svg viewBox="0 0 360 120" role="img" aria-label="Two 20-foot boxes take the same nominal space as one 40-foot box." className="block w-full rounded-lg bg-surface-2"><Box x={60} y={16} w={118} h={36} color="var(--series-1)" label="20 ft" /><Box x={182} y={16} w={118} h={36} color="var(--series-1)" label="20 ft" /><Box x={60} y={68} w={240} h={36} color="var(--series-2)" label="40 ft" /></svg>
        <table className="mt-3 w-full text-sm"><caption className="sr-only">Boxes and nominal TEU</caption><thead className="text-left text-xs text-muted"><tr><th scope="col" className="py-1 pr-3">Boxes</th><th scope="col" className="py-1 pr-3 text-right">Count</th><th scope="col" className="py-1 pr-3 text-right">Nominal TEU</th><th scope="col" className="py-1 text-right">Weight</th></tr></thead><tbody>{([["Two 20-foot boxes", a], ["One 40-foot box", b]] as const).map(([l, x]) => <tr key={l} className="border-t border-line"><th scope="row" className="py-1.5 pr-3 text-left font-normal">{l}</th><td className="num py-1.5 pr-3 text-right">{x.boxes}</td><td className="num py-1.5 pr-3 text-right font-semibold">{x.nominalTeu}</td><td className="py-1.5 text-right text-muted">Unknown</td></tr>)}</tbody></table>
        <div className="mt-3"><Callout tone="caution" title="You cannot get tons from TEU">An empty box and a full box take the same space. The weight must be measured and written down.</Callout></div>
      </Card>
    </div>
  );
}
