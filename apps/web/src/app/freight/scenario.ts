import type { Leg } from "@/lib/accounting";

export type RoleKey = "shipper" | "broker" | "carrier" | "dispatcher" | "receiving" | "billing";
export const ROLES: { key: RoleKey; label: string; does: string }[] = [
  { key: "shipper", label: "Shipper", does: "Owns or sends the goods and asks for them to be moved." },
  { key: "broker", label: "Broker", does: "Arranges transportation for a fee. Does not carry the goods." },
  { key: "carrier", label: "Carrier", does: "Agrees to move the goods and is responsible for them on its legs." },
  { key: "dispatcher", label: "Dispatcher", does: "Plans the carrier's equipment and paperwork." },
  { key: "receiving", label: "Receiving clerk", does: "Checks what arrived and signs the receipt." },
  { key: "billing", label: "Billing reviewer", does: "Checks the invoice against the agreement and the receipt." },
];
export type Doc = { name: string; shows: string; ref: string; state?: "recorded" | "duplicate ignored" | "in review" };
export type Stage = { key: string; title: string; text: string; from: RoleKey; to?: RoleKey; docs: Doc[]; legsDone: number; pos: number; at: "yard" | "truck" | "rail" | "ramp" | "dock" | "desk"; delivered?: boolean; flag?: "duplicate" | "conflict" };
export type PresetKey = "intermodal" | "direct";

const legStage = (leg: Leg, i: number, pos: number): Stage => ({
  key: `leg-${i + 1}`, title: `Leg ${i + 1}: ${leg.mode}, ${leg.miles} miles`, from: "carrier", docs: [{ name: `Leg record ${i + 1}`, shows: `${leg.mode === "rail" ? "The rail" : "The truck"} leg, its distance and its times`, ref: `FICT-LEG-${i + 1}` }],
  text: leg.mode === "rail" ? "The container rides a flatcar. The cargo inside has not been touched, and it still weighs 12 tons." : i === 0 ? "A truck pulls the container on a chassis. Miles driven with cargo on board are loaded miles." : "A second truck takes the same container to the receiver. It is a new leg, not a new shipment.",
  legsDone: i + 1, pos, at: leg.mode === "rail" ? "rail" : "truck",
});
const END = (legs: number, bol: string): Stage[] => [
  { key: "pod", title: "Delivery and receipt", from: "receiving", to: "carrier", legsDone: legs, pos: 1, at: "dock", delivered: true, text: "The receiving clerk checks the goods and signs. The signed receipt is the proof of delivery. One shipment, one delivery.", docs: [{ name: "Proof of delivery", shows: "What arrived, when, and who signed", ref: "FICT-ACK-001" }] },
  { key: "duplicate", title: "The receipt is sent twice", from: "carrier", to: "billing", legsDone: legs, pos: 1, at: "desk", delivered: true, flag: "duplicate", text: "The same receipt arrives a second time. It has the same number and the same content, so it is logged and ignored. The delivery count stays at one.", docs: [{ name: "Proof of delivery (second copy)", shows: "Nothing new: the same receipt number", ref: "FICT-ACK-001", state: "duplicate ignored" }] },
  { key: "invoice", title: "Invoice", from: "carrier", to: "billing", legsDone: legs, pos: 1, at: "desk", delivered: true, text: "The carrier asks for payment. An invoice is a request for money, not evidence that the goods arrived.", docs: [{ name: "Invoice", shows: "The amount asked for and why", ref: "FICT-INV-001" }] },
  { key: "conflict", title: "The totals do not agree", from: "billing", legsDone: legs, pos: 1, at: "desk", delivered: true, flag: "conflict", text: `The receipt supports $1,750.00. The invoice asks for $1,800.00. Both versions are kept, along with ${bol}. An independent reviewer decides. No amount changes on its own.`, docs: [{ name: "Difference report", shows: "Both totals and the $50.00 difference", ref: "FICT-DIF-001", state: "in review" }] },
];
const START: Stage[] = [
  { key: "order", title: "Order", from: "shipper", to: "broker", legsDone: 0, pos: 0, at: "yard", text: "A shipper asks for 12 short tons of goods to be moved. An order is a request. Nothing has moved yet.", docs: [{ name: "Order", shows: "What is wanted, how much and by when", ref: "FICT-ORD-001" }] },
  { key: "booking", title: "Booking", from: "broker", to: "dispatcher", legsDone: 0, pos: 0, at: "yard", text: "A broker finds a carrier. The carrier's dispatcher accepts and plans the equipment. The goods become one shipment with one bill of lading.", docs: [{ name: "Rate confirmation", shows: "The agreed price and terms", ref: "FICT-RC-001" }, { name: "Bill of lading", shows: "The goods, the weight and who is responsible", ref: "FICT-BOL-001" }] },
];
const transfer = (key: string, title: string, text: string, legsDone: number, pos: number): Stage => ({ key, title, from: "carrier", to: "carrier", text, legsDone, pos, at: "ramp", docs: [{ name: "Interchange receipt", shows: "The container changed hands, and its condition", ref: `FICT-${key.toUpperCase()}` }] });

export const PRESETS: Record<PresetKey, { label: string; note: string; tons: string; legs: Leg[]; stages: Stage[] }> = (() => {
  const inter: Leg[] = [{ mode: "truck", miles: "40" }, { mode: "rail", miles: "600" }, { mode: "truck", miles: "60" }], direct: Leg[] = [{ mode: "truck", miles: "650" }];
  return {
    intermodal: { label: "Truck, train, truck", note: "Fictional distances: 40, 600 and 60 miles.", tons: "12", legs: inter, stages: [...START, legStage(inter[0], 0, 0.2), transfer("transfer-1", "Transfer: truck to train", "The container is lifted from its chassis to a flatcar. The box moves; the goods inside are not handled. That is one modal transfer.", 1, 0.2), legStage(inter[1], 1, 0.8), transfer("transfer-2", "Transfer: train to truck", "The container is lifted onto a second chassis. That is the second and last transfer.", 2, 0.8), legStage(inter[2], 2, 1), ...END(3, "all three leg records")] },
    direct: { label: "One truck all the way", note: "A hypothetical 650 miles. We made this distance up so the two trips can be compared; it is not the length of any real road.", tons: "12", legs: direct, stages: [...START, { ...legStage(direct[0], 0, 1), text: "One truck carries the goods from door to door. One leg, no transfers. The distance is hypothetical." }, ...END(1, "the leg record")] },
  };
})();

export const DEFINITIONS: [string, string, string][] = [
  ["Order", "A request to move goods.", "Counted per request"],
  ["Shipment", "Goods moving under one set of documents from one sender to one receiver.", "Counted once, however many legs"],
  ["Handling unit", "What gets lifted: a pallet, a box or a container. One shipment can hold many.", "Counted per unit"],
  ["Leg", "One part of the trip on one vehicle or train.", "Counted per part"],
  ["Carrier", "The company that moves the goods on a leg.", "Not a count of trips"],
  ["Invoice", "A request for payment.", "Counted per bill"],
  ["Proof of delivery", "The signed receipt. It shows arrival, not payment.", "Counted once per delivery"],
];
