"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { Button, Card, cx } from "@atlas/ui";
import { Box, FlatcarShape, Person, TruckShape } from "./illustrations";

// Six captions, fifteen seconds each: ninety seconds from start to finish.
const SECONDS = 15;
const G = ({ children }: { children: React.ReactNode }) => <svg viewBox="0 0 360 150" className="block w-full" aria-hidden>{children}</svg>;
const CARDS: { title: string; text: string; art: React.ReactNode }[] = [
  { title: "One shipment", text: "A sender has 12 tons of goods in one container. That is one shipment, with one set of papers.", art: <G><Box x={130} y={50} w={100} h={44} label="12 tons" /><text x={180} y={122} textAnchor="middle" fontSize={15} fill="var(--fg)">1 shipment</text></G> },
  { title: "Three legs", text: "A truck, a train and another truck each carry it part of the way. Those parts are called legs.", art: <G><g transform="translate(-6 6) scale(.8)"><TruckShape x={12} y={110}><Box x={16} y={66} w={76} h={28} /></TruckShape><FlatcarShape x={172} y={110} w={96}><Box x={180} y={64} w={78} h={28} /></FlatcarShape><TruckShape x={318} y={110}><Box x={322} y={66} w={76} h={28} /></TruckShape></g><text x={180} y={130} textAnchor="middle" fontSize={15} fill="var(--fg)">3 legs, still 1 shipment</text></G> },
  { title: "Count the cargo once", text: "It weighs 12 tons on every leg. Adding 12 three times would be wrong. It is the same 12 tons.", art: <G><text x={180} y={66} textAnchor="middle" fontSize={26} fill="var(--muted)" textDecoration="line-through">12 + 12 + 12 = 36</text><text x={180} y={108} textAnchor="middle" fontSize={32} fontWeight={700} fill="var(--fg)">12 tons</text></G> },
  { title: "Add up the work", text: "Weight times distance does add up. 12 tons moved 700 miles is 8,400 ton-miles.", art: <G><text x={180} y={64} textAnchor="middle" fontSize={24} fill="var(--fg)">12 tons × 700 miles</text><text x={180} y={104} textAnchor="middle" fontSize={30} fontWeight={700} fill="var(--accent)">8,400 ton-miles</text></G> },
  { title: "People work the same way", text: "One person who rides a bus and then a train makes one journey with two boardings.", art: <G><Person x={90} y={92} /><rect x={130} y={60} width={70} height={28} rx={5} fill="var(--series-4)" stroke="var(--fg)" /><rect x={226} y={60} width={92} height={28} rx={5} fill="var(--series-1)" stroke="var(--fg)" /><text x={165} y={79} textAnchor="middle" fontSize={13} fontWeight={600} fill="#0b1a30">bus</text><text x={272} y={79} textAnchor="middle" fontSize={13} fontWeight={600} fill="#fff">train</text><text x={180} y={125} textAnchor="middle" fontSize={15} fill="var(--fg)">1 journey, 2 boardings</text></G> },
  { title: "Then comes the paperwork", text: "The trip ends with a signed receipt and an invoice. If the records are down, the goods may arrive and the work still piles up.", art: <G>{[["Receipt", 92], ["Invoice", 212]].map(([l, x]) => <g key={l as string}><rect x={x as number} y={28} width={62} height={78} rx={3} fill="var(--surface)" stroke="var(--fg)" strokeWidth={1.6} />{[46, 56, 66].map((y) => <line key={y} x1={(x as number) + 9} x2={(x as number) + 53} y1={y} y2={y} stroke="var(--muted)" strokeWidth={2.5} />)}<text x={(x as number) + 31} y={124} textAnchor="middle" fontSize={14} fill="var(--fg)">{l}</text></g>)}</G> },
];

export function Explainer() {
  const [i, setI] = useState(0), [play, setPlay] = useState(false);
  useEffect(() => { if (!play) return; const t = setTimeout(() => { if (i === CARDS.length - 1) setPlay(false); else setI(i + 1); }, SECONDS * 1000); return () => clearTimeout(t); }, [play, i]);
  const c = CARDS[i];
  return (
    <Card aria-label="The idea in 90 seconds">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-semibold">The idea in 90 seconds</h2><Button size="sm" onClick={() => { if (!play && i === CARDS.length - 1) setI(0); setPlay((v) => !v); }}>{play ? <Pause size={14} aria-hidden /> : <Play size={14} aria-hidden />}{play ? "Pause" : "Play"}</Button></div>
      <div className="grid items-center gap-4 rounded-lg bg-surface-2 p-3 sm:grid-cols-2 sm:p-5">
        {c.art}
        <div aria-live="polite"><p className="text-xs font-medium text-muted">{i + 1} of {CARDS.length}</p><h3 className="text-xl font-semibold">{c.title}</h3><p className="mt-1.5 text-[1.02rem]">{c.text}</p></div>
      </div>
      <div className="mt-3 flex items-center justify-between gap-2">
        <Button size="sm" disabled={i === 0} onClick={() => { setPlay(false); setI(i - 1); }}><ChevronLeft size={14} aria-hidden />Back</Button>
        <div className="flex gap-1.5" role="group" aria-label="Go to a card">{CARDS.map((x, k) => <button key={x.title} type="button" aria-label={`${k + 1}. ${x.title}`} aria-current={k === i ? "step" : undefined} onClick={() => { setPlay(false); setI(k); }} className="grid h-6 w-6 place-items-center"><span className={cx("block h-2.5 w-2.5 rounded-full border", k === i ? "border-accent bg-accent" : "border-muted")} /></button>)}</div>
        {i < CARDS.length - 1 ? <Button size="sm" variant="primary" onClick={() => { setPlay(false); setI(i + 1); }}>Next<ChevronRight size={14} aria-hidden /></Button> : <Link href="/freight" className="rounded-md bg-accent px-2 py-1 text-sm font-medium text-accent-fg">Follow a load</Link>}
      </div>
    </Card>
  );
}
