import type { MatchCalculationResult } from "./matching.js";

type Report = Record<string, unknown>;
const aliases: Record<string, string> = { wristwatch: "watch", watches: "watch", grey: "gray", cellphone: "phone", mobile: "phone", keys: "key", spectacles: "glasses" };
const ignored = new Set(["lost", "found", "item", "my", "a", "an", "the", "with", "and", "of", "at", "in", "unknown", "na", "none"]);
const colors = new Set(["black", "white", "blue", "red", "green", "yellow", "brown", "gray", "silver", "gold", "pink", "purple", "orange"]);
function words(value: unknown): string[] {
  const text = Array.isArray(value) ? value.join(" ") : typeof value === "string" ? value : "";
  return [...new Set(text.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").split(/\s+/)
    .map(word => aliases[word] ?? word).filter(word => word && !ignored.has(word)))];
}
function overlap(a: string[], b: string[]): number {
  if (!a.length || !b.length) return 0;
  return 2 * a.filter(word => b.includes(word)).length / (a.length + b.length);
}
const empty = (): MatchCalculationResult => ({ score: 0, matchingFactors: { category: 0, keywords: 0, location: 0 } });

function calendarDate(value: unknown): string | null {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value ? value : null;
}

/** Candidate similarity, never proof of ownership. Keep the existing factor schema. */
export function scoreReports(lost: Report, found: Report): MatchCalculationResult {
  const dateLost = calendarDate(lost.dateLost), dateFound = calendarDate(found.dateFound);
  // A found event cannot precede the reported loss. Same-day is allowed; no
  // arbitrary maximum recovery interval. Unknown legacy dates add no evidence.
  if (dateLost && dateFound && dateFound < dateLost) return empty();
  if (lost.ownerId && lost.ownerId === found.finderId) return empty();
  const category = words(lost.category).join(" ");
  if (!category || category !== words(found.category).join(" ")) return empty();
  const lostBrand = words(lost.brand), foundBrand = words(found.brand);
  // Explicitly conflicting brands should not become high-confidence candidates.
  if (lostBrand.length && foundBrand.length && !overlap(lostBrand, foundBrand)) return empty();
  const left = words([lost.itemName ?? "", ...(Array.isArray(lost.keywords) ? lost.keywords : [])]);
  const right = words([found.itemName ?? "", ...(Array.isArray(found.keywords) ? found.keywords : [])]);
  // A shared color or brand alone is not enough to identify the type of item.
  const identifying = left.filter(word => !colors.has(word) && !lostBrand.includes(word));
  if (!identifying.some(word => right.includes(word))) return empty();
  const identity = overlap(left, right);
  if (identity < 0.3) return empty();
  const brand = overlap(lostBrand, foundBrand);
  const color = overlap(words(lost.color), words(found.color));
  const evidence = Math.round(35 * identity + 10 * brand + 5 * color);
  const location = Math.round(20 * overlap(words(lost.locationLost), words(found.locationFound)));
  return { score: 30 + evidence + location, matchingFactors: { category: 30, keywords: evidence, location } };
}
