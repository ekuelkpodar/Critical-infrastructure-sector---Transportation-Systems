import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { AccountingError, Dec, backlogPath, countDeliveries, emissionIntensity, freightActivity, loadEconomics, money, passengerActivity, reconcileReceipt, teu } from "../lib/accounting";
import { CSV_COLUMNS, CSV_TEMPLATE, MAX_BYTES, MAX_ROWS, parseLoads } from "../lib/loadcsv";

// The same hand-calculated file is used by tests/api/test_accounting.py, so the two languages cannot drift apart.
const FIX = JSON.parse(readFileSync(fileURLToPath(new URL("../../../../data/synthetic/accounting_fixtures.json", import.meta.url)), "utf8"));
const legs = (rows: [string, string][]) => rows.map(([mode, miles]) => ({ mode, miles }));

describe("freight", () => {
  for (const c of FIX.freight) it(c.name, () => {
    const r = freightActivity(c.tons, legs(c.legs)), e = c.expect;
    expect([r.shipments, r.loadedLegs, r.modalTransfers]).toEqual([e.shipments, e.loaded_legs, e.modal_transfers]);
    expect([r.cargoShortTons, r.loadedMiles, r.tonMiles].map(String)).toEqual([e.cargo_short_tons, e.loaded_miles, e.ton_miles]);
    if (e.truck) expect(String(r.byMode.truck)).toBe(e.truck);
    if (e.rail) expect(String(r.byMode.rail)).toBe(e.rail);
  });
});

describe("dispatch", () => {
  const KEYS: Record<string, string> = { revenue_per_loaded_mile: "revenuePerLoadedMile", revenue_per_total_mile: "revenuePerTotalMile", empty_share_percent: "emptySharePercent", variable_cost: "variableCost", contribution: "contribution", total_cost: "totalCost", surplus: "surplus" };
  for (const c of FIX.dispatch) it(c.name, () => {
    const r = loadEconomics(c.input) as unknown as Record<string, Dec | null>;
    for (const [k, want] of Object.entries(c.expect)) expect(r[KEYS[k]]?.fixed(2) ?? null, k).toBe(want);
  });
  it("never uses floating point for money", () => {
    expect(String(Dec.parse("0.1").add(Dec.parse("0.2")))).toBe("0.3");
    expect(money(Dec.parse("1234567.005"))).toBe("$1,234,567.01");
    expect(money(null)).toBe("Not defined");
  });
  it("refuses what is not a plain number", () => {
    for (const bad of ["", "abc", "1e9", "-5", "NaN", "Infinity", "=1+1"]) expect(() => Dec.parse(bad), bad).toThrow(AccountingError);
  });
});

describe("passengers, containers, emissions and backlog", () => {
  for (const c of FIX.passenger) it(c.name, () => {
    const r = passengerActivity(c.travelers, legs(c.legs));
    expect([r.linkedJourneys, r.unlinkedTrips, r.transfers, String(r.passengerMiles)]).toEqual([c.expect.linked_journeys, c.expect.unlinked_trips, c.expect.transfers, c.expect.passenger_miles]);
  });
  it("keeps TEU, container count and weight apart", () => {
    for (const c of FIX.teu) expect(teu(c.boxes)).toEqual({ boxes: c.count, nominalTeu: Number(c.teu), cargoWeight: null });
  });
  it("computes the illustrative intensity and has no rate without activity", () => {
    expect(String(emissionIntensity(FIX.emissions.kg_co2e, FIX.emissions.ton_miles))).toBe(FIX.emissions.expect);
    expect(emissionIntensity("1", "0")).toBeNull();
  });
  it("defers work without hiding it", () => {
    const i = FIX.backlog.input, o = { initial: i.initial, arrivals: i.arrivals, constrainedCapacity: i.constrained_capacity, constrainedDays: i.constrained_days, recoveryCapacity: i.recovery_capacity };
    const plain = backlogPath(o), alt = backlogPath({ ...o, acceptedPerDay: FIX.backlog.alternative.accepted_per_day }), e = FIX.backlog.alternative;
    expect(plain.rows.map((r) => r.pending)).toEqual(FIX.backlog.pending);
    expect(plain.recoveryDays).toBe(FIX.backlog.recovery_days);
    expect([alt.after.pending, alt.after.deferred, alt.after.outstanding, alt.recoveryDays]).toEqual([e.pending_after, e.deferred_after, e.outstanding_after, e.recovery_days]);
  });
});

describe("documents", () => {
  const ack = { ack_id: "A", shipment_id: "S", received: "24" };
  it("counts a repeated receipt once and keeps a changed one as a conflict", () => {
    expect(countDeliveries([ack, { ...ack }, { ...ack }])).toMatchObject({ deliveries: 1, duplicatesIgnored: 2, conflicts: [] });
    expect(countDeliveries([ack, { ...ack, received: "23" }]).conflicts).toHaveLength(1);
  });
  it("sends a mismatch to a person and changes no amount", () => {
    const r = reconcileReceipt("1750", "1800");
    expect([r.status, String(r.difference), String(r.financialChange)]).toEqual(["needs_independent_review", "50", "0"]);
    expect(reconcileReceipt("1800.00", "1800").status).toBe("matched");
  });
});

describe("practice file import", () => {
  const head = CSV_COLUMNS.join(",");
  const row = (o: Partial<Record<(typeof CSV_COLUMNS)[number], string>>) => { const d: Record<string, string> = { load_ref: "FICTIONAL-A", distance_unit: "mile", currency: "USD", offered_revenue: "1800", loaded_miles: "600", empty_miles: "100", variable_cost_per_mile: "1.50", fixed_allocation: "200", fuel_surcharge: "0", surcharge_included: "yes", ...o }; return CSV_COLUMNS.map((c) => d[c] ?? "").join(","); };
  const problems = (...rows: string[]) => parseLoads([head, ...rows].join("\n")).problems.map((p) => p.column);
  it("accepts its own template and reproduces the workbench", () => {
    const r = parseLoads(CSV_TEMPLATE);
    expect(r.problems).toEqual([]);
    expect(r.rows.map((x) => loadEconomics({ ...x, surcharge_included: x.surcharge_included !== "no" }).surplus?.fixed(2))).toEqual(["550.00", "570.00", "525.00"]);
  });
  it("refuses identifying columns", () => {
    for (const c of ["driver_name", "phone", "license_plate", "customer", "destination"]) expect(parseLoads(`${head},${c}\n${row({})},x`).problems[0].column).toBe(c);
  });
  it.each([
    ["real-looking references", { load_ref: "LOAD-88231" }, "load_ref"], ["formulas", { offered_revenue: "=1+1" }, "offered_revenue"], ["formula text", { adjustment: "1", adjustment_reason: "@SUM(A1)" }, "adjustment_reason"],
    ["negative miles", { empty_miles: "-5" }, "empty_miles"], ["missing values", { loaded_miles: "" }, "loaded_miles"], ["other units", { distance_unit: "km" }, "distance_unit"], ["other currencies", { currency: "EUR" }, "currency"],
    ["unexplained adjustments", { adjustment: "-5" }, "adjustment_reason"], ["an unclear surcharge", { fuel_surcharge: "5", surcharge_included: "" }, "surcharge_included"],
  ])("refuses %s", (_, change, column) => { expect(problems(row(change))).toContain(column); });
  it("refuses repeated references and imports nothing when one row is wrong", () => {
    const r = parseLoads([head, row({}), row({})].join("\n"));
    expect(r.rows).toEqual([]);
    expect(r.problems[0].message).toMatch(/twice/);
  });
  it("has size and row limits", () => {
    expect(parseLoads(head + "\n" + "x".repeat(MAX_BYTES)).problems[0].message).toMatch(/100 KB/);
    expect(parseLoads([head, ...Array.from({ length: MAX_ROWS + 1 }, (_, i) => row({ load_ref: `FICTIONAL-${i}` }))].join("\n")).problems[0].message).toMatch(/At most/);
  });
});
