// Local import of fictional loads. The file is read in the browser and never leaves it.
import { Dec } from "./accounting";

export const CSV_COLUMNS = ["load_ref", "distance_unit", "currency", "offered_revenue", "loaded_miles", "empty_miles", "variable_cost_per_mile", "fixed_allocation", "fuel_surcharge", "surcharge_included", "adjustment", "adjustment_reason"] as const;
type Col = (typeof CSV_COLUMNS)[number];
const REQUIRED: Col[] = ["load_ref", "distance_unit", "currency", "offered_revenue", "loaded_miles", "empty_miles"];
const NUMERIC: Col[] = ["offered_revenue", "loaded_miles", "empty_miles", "variable_cost_per_mile", "fixed_allocation", "fuel_surcharge"];
export const MAX_BYTES = 100_000, MAX_ROWS = 200;

export const CSV_TEMPLATE = [
  CSV_COLUMNS.join(","),
  "FICTIONAL-A,mile,USD,1800,600,100,1.50,200,0,yes,,",
  "FICTIONAL-B,mile,USD,1700,600,20,1.50,200,0,yes,,",
  "FICTIONAL-C,mile,USD,1650,600,100,1.50,200,150,no,-25,Agreed late-delivery credit (fictional)",
].join("\r\n") + "\r\n";

export type LoadRow = Record<Col, string>;
export type Problem = { row: number; column: string; message: string };
export type ImportResult = { rows: LoadRow[]; problems: Problem[] };

function cells(text: string): string[][] {
  const out: string[][] = []; let row: string[] = [], cur = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) { if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else quoted = false; } else cur += c; }
    else if (c === '"' && cur === "") quoted = true;
    else if (c === ",") { row.push(cur); cur = ""; }
    else if (c === "\n" || c === "\r") { if (c === "\r" && text[i + 1] === "\n") i++; row.push(cur); out.push(row); row = []; cur = ""; }
    else cur += c;
  }
  if (quoted) throw new Error("A quoted value is never closed.");
  if (cur !== "" || row.length) { row.push(cur); out.push(row); }
  return out.filter((r) => r.some((x) => x.trim() !== ""));
}

/** All-or-nothing: if anything is wrong, no row is imported and every problem is listed. */
export function parseLoads(text: string): ImportResult {
  const problems: Problem[] = [];
  const fail = (row: number, column: string, message: string) => { problems.push({ row, column, message }); };
  if (new Blob([text]).size > MAX_BYTES) return { rows: [], problems: [{ row: 0, column: "file", message: "The file is larger than 100 KB." }] };
  let grid: string[][];
  try { grid = cells(text.replace(/^\uFEFF/, "")); } catch (e) { return { rows: [], problems: [{ row: 0, column: "file", message: (e as Error).message }] }; }
  if (!grid.length) return { rows: [], problems: [{ row: 0, column: "file", message: "The file is empty." }] };
  const head = grid[0].map((h) => h.trim());
  for (const h of head) if (!(CSV_COLUMNS as readonly string[]).includes(h)) fail(1, h || "(blank)", "This column is not in the template. Names, plates, license, phone, customer and location fields are not accepted.");
  if (new Set(head).size !== head.length) fail(1, "header", "A column appears twice.");
  for (const c of REQUIRED) if (!head.includes(c)) fail(1, c, "This required column is missing.");
  if (grid.length - 1 > MAX_ROWS) fail(0, "file", `At most ${MAX_ROWS} rows can be imported.`);
  if (problems.length) return { rows: [], problems };
  const refs = new Set<string>(), rows: LoadRow[] = [];
  grid.slice(1).forEach((r, i) => {
    const n = i + 2, row = Object.fromEntries(CSV_COLUMNS.map((c) => [c, (r[head.indexOf(c)] ?? "").trim()])) as LoadRow;
    if (r.length !== head.length) fail(n, "row", `Expected ${head.length} values but found ${r.length}.`);
    for (const c of CSV_COLUMNS) {
      const numeric = (NUMERIC as string[]).includes(c) || c === "adjustment";
      if (/^[=@\t]/.test(row[c]) || (!numeric && /^[+-]/.test(row[c])) || (numeric && /[a-z(]/i.test(row[c]))) { fail(n, c, "This looks like a formula or text where a plain value is expected."); return; }
    }
    if (!/^FICTIONAL-[A-Z0-9-]{1,20}$/.test(row.load_ref)) fail(n, "load_ref", "Use a made-up reference that starts with FICTIONAL-, such as FICTIONAL-A. Real load, driver or customer identifiers are not accepted.");
    else if (refs.has(row.load_ref)) fail(n, "load_ref", "This reference appears twice.");
    refs.add(row.load_ref);
    if (row.distance_unit !== "mile") fail(n, "distance_unit", "Only “mile” is supported. Convert the distances first.");
    if (row.currency !== "USD") fail(n, "currency", "Only “USD” is supported.");
    for (const c of NUMERIC) {
      if (row[c] === "") { if ((REQUIRED as string[]).includes(c)) fail(n, c, "This value is missing. Type 0 only if the amount really is zero."); continue; }
      try { Dec.parse(row[c], c.replace(/_/g, " ")); } catch (e) { fail(n, c, /negative/.test((e as Error).message) ? "This cannot be negative. Put a signed correction in “adjustment”, with a reason." : (e as Error).message); }
    }
    if (row.adjustment !== "") {
      try { Dec.parse(row.adjustment, "adjustment", { allowNegative: true }); } catch (e) { fail(n, "adjustment", (e as Error).message); }
      if (!row.adjustment_reason) fail(n, "adjustment_reason", "Say why the amount was adjusted.");
    }
    if (row.fuel_surcharge !== "" && Number(row.fuel_surcharge) > 0 && !/^(yes|no)$/.test(row.surcharge_included)) fail(n, "surcharge_included", "Say “yes” if the offer already includes the surcharge, or “no” if it is billed on top.");
    else if (!/^(yes|no|)$/.test(row.surcharge_included)) fail(n, "surcharge_included", "Use yes or no.");
    rows.push(row);
  });
  return problems.length ? { rows: [], problems } : { rows, problems };
}
