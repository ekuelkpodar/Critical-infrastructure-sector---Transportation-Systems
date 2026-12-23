// The browser mirror of services/simulation/atlas_simulation/accounting.py. Both are tested against
// data/synthetic/accounting_fixtures.json, so a change to one without the other fails the build.
// Amounts are exact decimals (BigInt with a scale). Rounding happens only when a value is displayed.

export class AccountingError extends Error {}

export class Dec {
  private constructor(readonly n: bigint, readonly scale: number) {}
  static ZERO = new Dec(0n, 0);
  static parse(v: string | number | Dec | null | undefined, name = "value", opts: { allowNegative?: boolean } = {}): Dec {
    if (v instanceof Dec) return v;
    if (v === null || v === undefined || String(v).trim() === "") throw new AccountingError(`${name} is missing`);
    const m = /^([+-]?)(\d{1,15})?(?:\.(\d{0,9}))?$/.exec(String(v).trim());
    if (!m || (!m[2] && !m[3])) throw new AccountingError(`${name} must be a plain number`);
    const frac = m[3] ?? "";
    const n = BigInt((m[2] ?? "0") + frac) * (m[1] === "-" ? -1n : 1n);
    if (n < 0n && !opts.allowNegative) throw new AccountingError(`${name} cannot be negative`);
    return new Dec(n, frac.length);
  }
  private align(b: Dec): [bigint, bigint, number] { const s = Math.max(this.scale, b.scale); return [this.n * 10n ** BigInt(s - this.scale), b.n * 10n ** BigInt(s - b.scale), s]; }
  add(b: Dec): Dec { const [x, y, s] = this.align(b); return new Dec(x + y, s); }
  sub(b: Dec): Dec { const [x, y, s] = this.align(b); return new Dec(x - y, s); }
  mul(b: Dec): Dec { return new Dec(this.n * b.n, this.scale + b.scale); }
  cmp(b: Dec): number { const [x, y] = this.align(b); return x < y ? -1 : x > y ? 1 : 0; }
  isZero(): boolean { return this.n === 0n; }
  /** this / b, rounded half away from zero to `places`. Null when dividing by zero: there is no such rate. */
  div(b: Dec, places = 10): Dec | null {
    if (b.n === 0n) return null;
    const num = this.n * 10n ** BigInt(b.scale + places), den = b.n * 10n ** BigInt(this.scale);
    return new Dec(roundDiv(num, den), places);
  }
  /** Display rounding, half away from zero. */
  fixed(places: number): string {
    const n = this.scale <= places ? this.n * 10n ** BigInt(places - this.scale) : roundDiv(this.n, 10n ** BigInt(this.scale - places));
    const neg = n < 0n, s = (neg ? -n : n).toString().padStart(places + 1, "0");
    return `${neg ? "-" : ""}${places ? `${s.slice(0, -places)}.${s.slice(-places)}` : s}`;
  }
  toString(): string { const s = this.fixed(this.scale); return s.includes(".") ? s.replace(/\.?0+$/, "") : s; }
  toNumber(): number { return Number(this.toString()); }
}
function roundDiv(a: bigint, b: bigint): bigint {
  const neg = a < 0n !== b < 0n, x = a < 0n ? -a : a, y = b < 0n ? -b : b;
  const q = (2n * x + y) / (2n * y);
  return neg ? -q : q;
}

type Num = string | number | Dec;
export const money = (d: Dec | null): string => {
  if (!d) return "Not defined";
  const s = d.fixed(2), neg = s.startsWith("-"), [w, c] = s.replace("-", "").split(".");
  return `${neg ? "-" : ""}$${w.replace(/\B(?=(\d{3})+$)/g, ",")}.${c}`;
};
export const num = (d: Dec): string => { const [w, f] = d.toString().split("."); return w.replace(/\B(?=(\d{3})+$)/g, ",") + (f ? `.${f}` : ""); };

// ------------------------------------------------------------------ freight
export type Leg = { mode: string; miles: Num };
export function freightActivity(shortTons: Num, legs: Leg[]) {
  const tons = Dec.parse(shortTons, "cargo weight");
  if (!legs.length) throw new AccountingError("a shipment needs at least one leg");
  let miles = Dec.ZERO, tonMiles = Dec.ZERO, transfers = 0;
  const byMode: Record<string, Dec> = {};
  const rows = legs.map((l, i) => {
    const mi = Dec.parse(l.miles, `leg ${i + 1} distance`), tm = tons.mul(mi);
    miles = miles.add(mi); tonMiles = tonMiles.add(tm);
    byMode[l.mode] = (byMode[l.mode] ?? Dec.ZERO).add(tm);
    if (i > 0 && legs[i - 1].mode !== l.mode) transfers += 1;
    return { leg: i + 1, mode: l.mode, miles: mi, tonMiles: tm };
  });
  return { shipments: 1, cargoShortTons: tons, loadedLegs: legs.length, modalTransfers: transfers, loadedMiles: miles, tonMiles, byMode, legs: rows };
}

export type Ack = { ack_id: string; shipment_id: string } & Record<string, string>;
/** Idempotent by acknowledgement id: a repeat is logged and never counted; a repeat with different content is a conflict. */
export function countDeliveries(acks: Ack[]) {
  const same = (a: Ack, b: Ack) => { const k = Object.keys(a).sort(), l = Object.keys(b).sort(); return k.join() === l.join() && k.every((x) => a[x] === b[x]); };
  const seen = new Map<string, Ack>(); let duplicates = 0; const conflicts: { ack_id: string; original: Ack; later: Ack }[] = [];
  for (const a of acks) {
    const first = seen.get(a.ack_id);
    if (!first) seen.set(a.ack_id, a); else if (same(first, a)) duplicates += 1; else conflicts.push({ ack_id: a.ack_id, original: first, later: a });
  }
  return { deliveries: new Set([...seen.values()].map((a) => a.shipment_id)).size, received: acks.length, duplicatesIgnored: duplicates, conflicts };
}

/** A mismatch opens an independent review. It changes no amount by itself. */
export function reconcileReceipt(receipt: Num, invoice: Num) {
  const r = Dec.parse(receipt, "receipt total"), i = Dec.parse(invoice, "invoice total"), match = r.cmp(i) === 0;
  return { status: match ? "matched" as const : "needs_independent_review" as const, difference: i.sub(r), versions: [r, i] as const, routeTo: match ? null : "independent reviewer (fictional)", financialChange: Dec.ZERO };
}

// ------------------------------------------------------------------ dispatch
export type LoadInput = { offered_revenue: Num; loaded_miles: Num; empty_miles: Num; variable_cost_per_mile: Num | null; fixed_allocation: Num | null; fuel_surcharge?: Num | null; surcharge_included?: boolean; adjustment?: Num | null };
const blank = (v: unknown) => v === null || v === undefined || v === "";
export function loadEconomics(i: LoadInput) {
  const loaded = Dec.parse(i.loaded_miles, "loaded miles"), empty = Dec.parse(i.empty_miles, "empty miles");
  const quoted = Dec.parse(i.offered_revenue, "offered revenue"), fsc = blank(i.fuel_surcharge) ? Dec.ZERO : Dec.parse(i.fuel_surcharge, "fuel surcharge");
  const adj = blank(i.adjustment) ? Dec.ZERO : Dec.parse(i.adjustment, "adjustment", { allowNegative: true });
  const included = i.surcharge_included ?? true;
  if (included && fsc.cmp(quoted) > 0) throw new AccountingError("an included surcharge cannot exceed the quoted amount");
  const revenue = quoted.add(included ? Dec.ZERO : fsc).add(adj), total = loaded.add(empty);
  const missing: string[] = [];
  if (blank(i.variable_cost_per_mile)) missing.push("variable cost per mile");
  if (blank(i.fixed_allocation)) missing.push("allocated fixed cost");
  const variable = blank(i.variable_cost_per_mile) ? null : Dec.parse(i.variable_cost_per_mile, "variable cost per mile").mul(total);
  const fixed = blank(i.fixed_allocation) ? null : Dec.parse(i.fixed_allocation, "allocated fixed cost");
  const cost = variable && fixed ? variable.add(fixed) : null;
  return {
    revenue, linehaul: included ? quoted.sub(fsc) : quoted, fuelSurcharge: fsc, adjustment: adj, loadedMiles: loaded, emptyMiles: empty, totalMiles: total,
    revenuePerLoadedMile: revenue.div(loaded), revenuePerTotalMile: revenue.div(total), emptySharePercent: empty.mul(Dec.parse(100)).div(total),
    variableCost: variable, fixedAllocation: fixed, totalCost: cost, contribution: variable && revenue.sub(variable), surplus: cost && revenue.sub(cost), missing,
  };
}
export const LOAD_A: LoadInput = { offered_revenue: "1800", loaded_miles: "600", empty_miles: "100", variable_cost_per_mile: "1.50", fixed_allocation: "200", fuel_surcharge: "0", surcharge_included: true };
export const LOAD_B: LoadInput = { ...LOAD_A, offered_revenue: "1700", empty_miles: "20" };

// ------------------------------------------------------------------ passengers
export function passengerActivity(travelers: number, legs: Leg[]) {
  if (!Number.isInteger(travelers) || travelers < 0) throw new AccountingError("travelers must be a whole number");
  if (!legs.length) throw new AccountingError("a journey needs at least one leg");
  const per = legs.reduce((a, l) => a.add(Dec.parse(l.miles, "leg distance")), Dec.ZERO);
  return { travelers, linkedJourneys: travelers, unlinkedTrips: travelers * legs.length, transfers: travelers * (legs.length - 1), milesPerJourney: per, passengerMiles: per.mul(Dec.parse(travelers)) };
}

// ------------------------------------------------------------------ units
export function teu(boxes: [length: number, count: number][]) {
  let total = 0, count = 0;
  for (const [len, k] of boxes) { if (len !== 20 && len !== 40) throw new AccountingError(`no nominal TEU factor defined here for a ${len}-foot box`); total += (len / 20) * k; count += k; }
  return { boxes: count, nominalTeu: total, cargoWeight: null };
}
export function emissionIntensity(kg: Num, activity: Num) { return Dec.parse(kg, "emissions").div(Dec.parse(activity, "activity"), 6); }

// ------------------------------------------------------------------ continuity backlog
export type BacklogRow = { day: number; phase: "start" | "constrained" | "recovery"; completed: number; pending: number; deferred: number; outstanding: number };
export function backlogPath(o: { initial: number; arrivals: number; constrainedCapacity: number; constrainedDays: number; recoveryCapacity: number; acceptedPerDay?: number }) {
  let pending = o.initial, deferred = 0;
  const rows: BacklogRow[] = [{ day: 0, phase: "start", completed: 0, pending, deferred, outstanding: pending }];
  const accept = Math.min(o.acceptedPerDay ?? o.arrivals, o.arrivals);
  const step = (day: number, phase: "constrained" | "recovery", capacity: number) => {
    if (phase === "recovery") { pending += o.arrivals + deferred; deferred = 0; } else { pending += accept; deferred += o.arrivals - accept; }
    const completed = Math.min(capacity, pending); pending -= completed;
    rows.push({ day, phase, completed, pending, deferred, outstanding: pending + deferred });
  };
  for (let d = 1; d <= o.constrainedDays; d++) step(d, "constrained", o.constrainedCapacity);
  const after = rows[rows.length - 1];
  let recoveryDays: number | null = after.outstanding === 0 ? 0 : null;
  for (let k = 1; recoveryDays === null && k <= 60; k++) {
    step(o.constrainedDays + k, "recovery", o.recoveryCapacity);
    if (rows[rows.length - 1].outstanding === 0) recoveryDays = k;
    else if (o.recoveryCapacity <= o.arrivals && k >= 10) break;
  }
  return { rows, after, recoveryDays };
}
