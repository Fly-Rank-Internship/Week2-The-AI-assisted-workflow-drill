import { describe, expect, it } from "vitest";
import {
  institutionName,
  isSupportedTimeZone,
  parseInstitutionSettings,
  receiptPrefix,
} from "./institution";

describe("institution settings schema", () => {
  it("trims the name and the prefix before it stores them", () => {
    const parsed = parseInstitutionSettings({
      institutionName: "  Bright Future Academy  ",
      timeZone: "Asia/Karachi",
      receiptPrefix: " BF ",
    });
    expect(parsed).toEqual({
      ok: true,
      settings: {
        institutionName: "Bright Future Academy",
        timeZone: "Asia/Karachi",
        receiptPrefix: "BF",
      },
    });
  });

  it("rejects names that are too short, too long or only spaces", () => {
    expect(institutionName.safeParse("A").success).toBe(false);
    expect(institutionName.safeParse("   ").success).toBe(false);
    expect(institutionName.safeParse("A".repeat(80)).success).toBe(true);
    expect(institutionName.safeParse("A".repeat(81)).success).toBe(false);
  });

  it("accepts only time zones the runtime knows", () => {
    expect(isSupportedTimeZone("Asia/Karachi")).toBe(true);
    expect(isSupportedTimeZone("Europe/London")).toBe(true);
    expect(isSupportedTimeZone("UTC")).toBe(true);
    expect(isSupportedTimeZone("Mars/Olympus")).toBe(false);
    expect(isSupportedTimeZone("Asia/Karachi/Extra")).toBe(false);
    expect(isSupportedTimeZone("")).toBe(false);
  });

  it("requires a 2 to 6 letter capital prefix", () => {
    expect(receiptPrefix.safeParse("FF").success).toBe(true);
    expect(receiptPrefix.safeParse("FEE").success).toBe(true);
    expect(receiptPrefix.safeParse("ABCDEF").success).toBe(true);
    expect(receiptPrefix.safeParse("F").success).toBe(false);
    expect(receiptPrefix.safeParse("ABCDEFG").success).toBe(false);
    expect(receiptPrefix.safeParse("ff").success).toBe(false);
    expect(receiptPrefix.safeParse("FF-1").success).toBe(false);
  });

  it("returns one message per invalid field and no messages for valid fields", () => {
    const parsed = parseInstitutionSettings({
      institutionName: "",
      timeZone: "Asia/Karachi",
      receiptPrefix: "ff",
    });
    expect(parsed.ok).toBe(false);
    if (parsed.ok) return;
    expect(Object.keys(parsed.fieldErrors).sort()).toEqual(["institutionName", "receiptPrefix"]);
    expect(parsed.fieldErrors.timeZone).toBeUndefined();
    expect(parsed.fieldErrors.institutionName).toMatch(/at least 2 characters/);
    expect(parsed.fieldErrors.receiptPrefix).toMatch(/capital letters/);
  });

  it("rejects an unknown time zone together with a bad name", () => {
    const parsed = parseInstitutionSettings({
      institutionName: "Bright Future Academy",
      timeZone: "Asia/Karachi/Extra",
      receiptPrefix: "BF",
    });
    expect(parsed.ok).toBe(false);
    if (parsed.ok) return;
    expect(parsed.fieldErrors.timeZone).toMatch(/IANA time zone/);
    expect(parsed.fieldErrors.institutionName).toBeUndefined();
  });
});
