import { z } from "zod";

export const calendarDate = z.iso.date().refine((date) => !date.startsWith("0000")).brand<"CalendarDate">();
type CalendarDate = z.infer<typeof calendarDate>;

const karachiDate = new Intl.DateTimeFormat("en", {
  timeZone: "Asia/Karachi",
  calendar: "gregory",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function businessDate(instant = new Date()): CalendarDate {
  const parts = karachiDate.formatToParts(instant);
  const year = parts.find((part) => part.type === "year")?.value.padStart(4, "0");
  const month = parts.find((part) => part.type === "month")?.value;
  const day = parts.find((part) => part.type === "day")?.value;
  return calendarDate.parse(`${year}-${month}-${day}`);
}

export function billingBoundary(anchor: CalendarDate, monthsFromAnchor: number): CalendarDate {
  if (!Number.isSafeInteger(monthsFromAnchor) || monthsFromAnchor < 0) {
    throw new RangeError("Month offset must be a non-negative integer.");
  }
  const target = new Date(anchor);
  const anchorDay = target.getUTCDate();
  target.setUTCMonth(target.getUTCMonth() + monthsFromAnchor, 1);
  if (!(target.getUTCFullYear() <= 9999)) {
    throw new RangeError("Billing boundary is outside the supported calendar.");
  }
  const monthEnd = new Date(target);
  monthEnd.setUTCMonth(target.getUTCMonth() + 1, 0);
  target.setUTCDate(Math.min(anchorDay, monthEnd.getUTCDate()));
  return calendarDate.parse(target.toISOString().slice(0, 10));
}

export const nonnegativePaisa = z.int().nonnegative();

export function proratedAmount(
  netPaisa: number,
  start: CalendarDate,
  eligibleEndExclusive: CalendarDate,
  fullEndExclusive: CalendarDate,
): number {
  const amount = nonnegativePaisa.parse(netPaisa);
  if (start >= fullEndExclusive || eligibleEndExclusive < start || eligibleEndExclusive > fullEndExclusive) {
    throw new RangeError("Eligible dates must fall within a non-empty billing period.");
  }
  const startMs = Date.parse(start);
  const dayMs = 86_400_000;
  const eligibleDays = BigInt((Date.parse(eligibleEndExclusive) - startMs) / dayMs);
  const fullDays = BigInt((Date.parse(fullEndExclusive) - startMs) / dayMs);
  const two = BigInt(2);
  return Number((two * BigInt(amount) * eligibleDays + fullDays) / (two * fullDays));
}
