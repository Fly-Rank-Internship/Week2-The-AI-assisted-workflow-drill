import { describe, expect, it } from "vitest";
import { billingBoundary, businessDate, calendarDate, proratedAmount } from "./calendar";

describe("billing calendar", () => {
  it.each([
    ["2026-11-14", 0, "2026-11-14"],
    ["2026-11-14", 1, "2026-12-14"],
    ["2026-11-24", 2, "2027-01-24"],
    ["2026-01-31", 1, "2026-02-28"],
    ["2026-01-31", 2, "2026-03-31"],
    ["2024-01-31", 1, "2024-02-29"],
    ["2024-01-30", 2, "2024-03-30"],
    ["2024-01-29", 1, "2024-02-29"],
  ])("keeps the original anchor for %s at month %i", (anchor, month, expected) => {
    expect(billingBoundary(calendarDate.parse(anchor), month)).toBe(expected);
  });

  it("rejects malformed dates and out-of-range calendar arithmetic", () => {
    for (const value of ["2026-02-29", "2026-04-31", "2026-00-01", "0000-01-01", "2026-9-01"]) {
      expect(calendarDate.safeParse(value).success).toBe(false);
    }
    expect(() => billingBoundary(calendarDate.parse("9999-12-01"), 1)).toThrow();
    expect(() => billingBoundary(calendarDate.parse("2026-01-01"), -1)).toThrow();
  });

  it("uses the Asia/Karachi date across UTC midnight boundaries", () => {
    expect(businessDate(new Date("2026-11-13T18:59:59Z"))).toBe("2026-11-13");
    expect(businessDate(new Date("2026-11-13T19:00:00Z"))).toBe("2026-11-14");
  });
});

describe("proration in integer paisa", () => {
  it("uses end-exclusive calendar days and rounds half up", () => {
    const date = calendarDate.parse;
    expect(proratedAmount(305, date("2026-11-14"), date("2026-11-29"), date("2026-12-14"))).toBe(153);
    expect(proratedAmount(305, date("2026-11-14"), date("2026-11-14"), date("2026-12-14"))).toBe(0);
    expect(proratedAmount(Number.MAX_SAFE_INTEGER, date("2024-02-01"), date("2024-03-01"), date("2024-03-01")))
      .toBe(Number.MAX_SAFE_INTEGER);
    expect(() => proratedAmount(10, date("2026-11-14"), date("2026-12-15"), date("2026-12-14"))).toThrow();
    expect(() => proratedAmount(10.01, date("2026-11-14"), date("2026-12-14"), date("2026-12-14"))).toThrow();
  });
});
