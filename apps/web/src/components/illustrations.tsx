import type { ReactNode } from "react";

// Original line-and-shape illustrations drawn for this Atlas. They show generic vehicles, never a real place, operator or layout.
const INK = "var(--fg)", SOFT = "var(--surface-2)", LINE = "var(--line)", PAPER = "var(--surface)";
const s = (n: number) => `var(--series-${n})`;
const Wheels = ({ x, y, r = 6 }: { x: number[]; y: number; r?: number }) => <>{x.map((cx) => <g key={cx}><circle cx={cx} cy={y} r={r} fill={INK} /><circle cx={cx} cy={y} r={r * 0.4} fill={PAPER} /></g>)}</>;

/** The same shipping container wherever it travels. `x`,`y` is its top-left corner. */
export function Box({ x, y, w = 74, h = 30, color = s(2), label }: { x: number; y: number; w?: number; h?: number; color?: string; label?: string }) {
  const ribs = Math.floor(w / 8);
  return <g><rect x={x} y={y} width={w} height={h} rx={2} fill={color} stroke={INK} strokeWidth={1.2} />{Array.from({ length: ribs - 1 }, (_, i) => <line key={i} x1={x + (i + 1) * (w / ribs)} x2={x + (i + 1) * (w / ribs)} y1={y + 4} y2={y + h - 4} stroke={INK} strokeOpacity={0.28} />)}
    {label && <><rect x={x + w / 2 - 22} y={y + h / 2 - 7} width={44} height={14} rx={2} fill={PAPER} /><text x={x + w / 2} y={y + h / 2 + 3.5} textAnchor="middle" fontSize={9} fontWeight={700} fill={INK}>{label}</text></>}</g>;
}
/** Tractor and chassis. Ground line at y. */
export function TruckShape({ x, y, children }: { x: number; y: number; children?: ReactNode }) {
  return <g><rect x={x} y={y - 16} width={84} height={5} fill={INK} /><path d={`M${x + 88} ${y - 8} V${y - 40} h16 l12 14 v18 z`} fill={s(1)} stroke={INK} strokeWidth={1.2} /><path d={`M${x + 103} ${y - 36} l9 11 h-9 z`} fill={PAPER} /><rect x={x + 82} y={y - 14} width={36} height={6} fill={INK} /><Wheels x={[x + 12, x + 26, x + 92, x + 110]} y={y - 6} />{children}</g>;
}
export function FlatcarShape({ x, y, w = 96, children }: { x: number; y: number; w?: number; children?: ReactNode }) {
  return <g><rect x={x} y={y - 17} width={w} height={6} fill={INK} /><Wheels x={[x + 12, x + 24, x + w - 24, x + w - 12]} y={y - 6} r={5} /><line x1={x + w} x2={x + w + 8} y1={y - 13} y2={y - 13} stroke={INK} strokeWidth={3} />{children}</g>;
}
export function LocomotiveShape({ x, y }: { x: number; y: number }) {
  return <g><path d={`M${x} ${y - 12} v-26 h52 v-10 h22 l8 16 v20 z`} fill={s(3)} stroke={INK} strokeWidth={1.2} /><rect x={x + 56} y={y - 44} width={13} height={9} fill={PAPER} /><Wheels x={[x + 12, x + 26, x + 56, x + 70]} y={y - 6} r={5.5} /></g>;
}
const Track = ({ y, x1 = 0, x2 = 320 }: { y: number; x1?: number; x2?: number }) => <g><line x1={x1} x2={x2} y1={y} y2={y} stroke={INK} strokeWidth={2} />{Array.from({ length: Math.floor((x2 - x1) / 12) }, (_, i) => <line key={i} x1={x1 + 4 + i * 12} x2={x1 + 4 + i * 12} y1={y + 2} y2={y + 6} stroke={INK} strokeOpacity={0.5} strokeWidth={3} />)}</g>;
const Road = ({ y }: { y: number }) => <g><rect x={0} y={y} width={320} height={14} fill={INK} fillOpacity={0.75} /><line x1={0} x2={320} y1={y + 7} y2={y + 7} stroke={PAPER} strokeDasharray="14 10" strokeWidth={1.6} /></g>;
const Water = ({ y }: { y: number }) => <g><rect x={0} y={y} width={320} height={150 - y} fill={s(1)} fillOpacity={0.22} />{[0, 1].map((k) => <path key={k} d={`M0 ${y + 8 + k * 12} ${Array.from({ length: 16 }, () => "q5 -5 10 0 t10 0").join(" ")}`} fill="none" stroke={s(1)} strokeWidth={1.6} />)}</g>;
export const Person = ({ x, y, c = s(5) }: { x: number; y: number; c?: string }) => <g><circle cx={x} cy={y - 27} r={5} fill={c} stroke={INK} strokeWidth={1} /><path d={`M${x - 6} ${y} v-14 q0 -7 6 -7 t6 7 v14 z`} fill={c} stroke={INK} strokeWidth={1} /></g>;

const SCENES: Record<string, { alt: string; art: ReactNode }> = {
  aviation: { alt: "A passenger jet above a control tower and a terminal, with travelers waiting.", art: <>
    <path d="M40 58 q-10 -10 4 -12 l130 -4 q36 2 46 16 q-8 10 -40 10 z" fill={PAPER} stroke={INK} strokeWidth={1.6} /><path d="M118 62 l-34 34 h16 l52 -32 z" fill={s(1)} stroke={INK} /><path d="M48 46 l-16 -24 h14 l26 22 z" fill={s(1)} stroke={INK} />{Array.from({ length: 10 }, (_, i) => <rect key={i} x={78 + i * 11} y={49} width={5} height={6} rx={2} fill={s(1)} />)}
    <rect x={250} y={74} width={12} height={62} fill={SOFT} stroke={INK} /><path d="M240 74 l6 -20 h20 l6 20 z" fill={s(3)} stroke={INK} /><rect x={0} y={136} width={320} height={4} fill={INK} /><path d="M20 136 v-22 q50 -14 100 0 v22 z" fill={SOFT} stroke={INK} /><Person x={150} y={136} /><Person x={168} y={136} c={s(2)} /></> },
  "highway-motor-carrier": { alt: "A truck carrying one container on a highway, with a bus behind it.", art: <>
    <path d="M0 96 q60 -40 120 -8 t200 -12 v50 H0 z" fill={s(2)} fillOpacity={0.2} /><Road y={118} /><TruckShape x={150} y={118}><Box x={154} y={66} w={78} h={36} /></TruckShape>
    <rect x={22} y={78} width={88} height={32} rx={5} fill={s(4)} stroke={INK} /><rect x={28} y={84} width={62} height={11} rx={2} fill={PAPER} /><rect x={94} y={84} width={11} height={24} rx={2} fill={PAPER} /><Wheels x={[40, 90]} y={111} /></> },
  maritime: { alt: "A container ship on the water beside a dock crane.", art: <>
    <Water y={112} /><path d="M30 92 h190 l-14 30 H48 z" fill={s(7)} stroke={INK} strokeWidth={1.4} /><rect x={40} y={58} width={24} height={34} fill={PAPER} stroke={INK} />{[0, 1, 2, 3].map((i) => [0, 1].map((k) => <Box key={`${i}${k}`} x={72 + i * 34} y={76 - k * 16} w={32} h={15} color={s([2, 1, 3, 4][(i + k) % 4])} />))}
    <path d="M262 112 V34 M290 112 V34 M210 40 H300 M262 60 H290" stroke={INK} strokeWidth={4} fill="none" /><line x1={226} x2={226} y1={42} y2={56} stroke={INK} strokeWidth={2} /><rect x={250} y={112} width={70} height={38} fill={SOFT} stroke={INK} /></> },
  "mass-transit-passenger-rail": { alt: "A bus and a train at one stop, with four people changing between them.", art: <>
    <Track y={74} /><path d="M20 66 v-32 q0 -6 6 -6 h180 q22 4 28 38 z" fill={s(1)} stroke={INK} strokeWidth={1.4} />{Array.from({ length: 6 }, (_, i) => <rect key={i} x={32 + i * 28} y={36} width={20} height={13} rx={2} fill={PAPER} />)}<Wheels x={[42, 60, 160, 178]} y={68} r={5} />
    <Road y={132} /><rect x={186} y={92} width={104} height={34} rx={6} fill={s(4)} stroke={INK} /><rect x={193} y={98} width={72} height={12} rx={2} fill={PAPER} /><rect x={270} y={98} width={13} height={26} rx={2} fill={PAPER} /><Wheels x={[208, 268]} y={128} />{[60, 84, 108, 132].map((x, i) => <Person key={x} x={x} y={126} c={s([5, 2, 3, 7][i])} />)}</> },
  pipeline: { alt: "A cut-away view of a buried pipe with a marker post above ground.", art: <>
    <rect x={0} y={70} width={320} height={80} fill={s(3)} fillOpacity={0.18} /><line x1={0} x2={320} y1={70} y2={70} stroke={INK} strokeWidth={2} /><rect x={0} y={96} width={320} height={26} fill={SOFT} stroke={INK} strokeWidth={1.6} /><rect x={90} y={100} width={150} height={18} rx={9} fill={s(1)} /><path d="M108 109 h50 m-8 -6 l8 6 l-8 6 M176 109 h44 m-8 -6 l8 6 l-8 6" stroke={PAPER} strokeWidth={2.4} fill="none" />{[52, 268].map((x) => <rect key={x} x={x} y={91} width={8} height={36} fill={s(1)} stroke={INK} />)}
    <rect x={148} y={28} width={5} height={42} fill={INK} /><rect x={134} y={22} width={33} height={20} rx={2} fill={s(3)} stroke={INK} /><path d="M20 70 q8 -18 16 0 M34 70 q8 -24 18 0 M250 70 q10 -22 20 0" fill={s(2)} fillOpacity={0.6} stroke={INK} /></> },
  "freight-rail": { alt: "A freight train: a locomotive, a flatcar with a container, and a covered hopper car.", art: <>
    <path d="M0 80 l60 -40 l50 34 l70 -48 l140 66 v30 H0 z" fill={s(2)} fillOpacity={0.18} /><Track y={122} /><FlatcarShape x={10} y={122} w={92}><rect x={16} y={72} width={80} height={33} rx={8} fill={s(4)} stroke={INK} /><path d="M26 105 l7 8 h8 l7 -8 M64 105 l7 8 h8 l7 -8" fill={s(4)} stroke={INK} /></FlatcarShape><FlatcarShape x={112} y={122} w={92}><Box x={119} y={72} w={78} h={33} /></FlatcarShape><LocomotiveShape x={216} y={122} /></> },
  "postal-shipping": { alt: "A delivery van, a stack of parcels and a mailbox outside a house.", art: <>
    <Road y={126} /><path d="M40 118 v-44 h78 l20 22 h14 v22 z" fill={PAPER} stroke={INK} strokeWidth={1.4} /><path d="M118 78 l18 18 h-18 z" fill={s(1)} /><rect x={40} y={92} width={78} height={6} fill={s(1)} /><Wheels x={[62, 132]} y={119} r={8} />
    <path d="M232 126 V78 l34 -26 l34 26 v48 z" fill={SOFT} stroke={INK} strokeWidth={1.4} /><rect x={258} y={96} width={16} height={30} fill={s(3)} stroke={INK} /><rect x={206} y={102} width={4} height={24} fill={INK} /><path d="M198 102 v-8 q0 -7 7 -7 h12 v15 z" fill={s(1)} stroke={INK} />{[[168, 108, 18], [170, 92, 14]].map(([x, y, w]) => <g key={y}><rect x={x} y={y} width={w} height={w} fill={s(7)} stroke={INK} /><line x1={x + w / 2} x2={x + w / 2} y1={y} y2={y + w} stroke={PAPER} strokeWidth={2} /></g>)}</> },
};

export function ModeIllustration({ slug, className }: { slug: string; className?: string }) {
  const sc = SCENES[slug];
  if (!sc) return null;
  return <svg viewBox="0 0 320 150" role="img" aria-label={sc.alt} className={className} style={{ background: "var(--surface-2)", borderRadius: 8 }}>{sc.art}</svg>;
}
export const MODE_ICON: Record<string, string> = { aviation: "Plane", "highway-motor-carrier": "Truck", maritime: "Ship", "mass-transit-passenger-rail": "Bus", pipeline: "GitBranch", "freight-rail": "TrainTrack", "postal-shipping": "Mail" };
