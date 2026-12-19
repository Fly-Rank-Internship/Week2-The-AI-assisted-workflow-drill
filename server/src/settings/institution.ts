import { z } from "zod";

export const institutionName = z
  .string()
  .trim()
  .min(2, "Use at least 2 characters.")
  .max(80, "Use 80 characters or fewer.");

export function isSupportedTimeZone(value: string): boolean {
  if (!/^[A-Za-z][A-Za-z0-9_+-]*(?:\/[A-Za-z0-9_+-]+)*$/.test(value)) return false;
  try {
    new Intl.DateTimeFormat("en", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

export const timeZone = z
  .string()
  .trim()
  .refine(isSupportedTimeZone, "Use an IANA time zone, for example Asia/Karachi.");

export const receiptPrefix = z
  .string()
  .trim()
  .regex(/^[A-Z]{2,6}$/, "Use 2 to 6 capital letters, for example FF.");

export const institutionSettings = z.object({
  institutionName,
  timeZone,
  receiptPrefix,
});

export type InstitutionSettings = z.infer<typeof institutionSettings>;
export type SettingsField = keyof InstitutionSettings;
export type SettingsFieldErrors = Partial<Record<SettingsField, string>>;

export function parseInstitutionSettings(input: Record<SettingsField, string>):
  | { ok: true; settings: InstitutionSettings }
  | { ok: false; fieldErrors: SettingsFieldErrors } {
  const result = institutionSettings.safeParse(input);
  if (result.success) return { ok: true, settings: result.data };
  const fieldErrors: SettingsFieldErrors = {};
  for (const issue of result.error.issues) {
    const field = issue.path[0];
    if (typeof field !== "string" || !(field in institutionSettings.shape)) continue;
    fieldErrors[field as SettingsField] ??= issue.message;
  }
  return { ok: false, fieldErrors };
}
