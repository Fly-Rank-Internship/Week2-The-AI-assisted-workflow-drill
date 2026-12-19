import type { SettingsFieldErrors } from "./institution";

export type SettingsValues = {
  institutionName: string;
  timeZone: string;
  receiptPrefix: string;
};

export type SettingsFormState = {
  status: "idle" | "invalid" | "saved" | "error";
  fieldErrors: SettingsFieldErrors;
  values: SettingsValues;
  message?: string;
};

export const emptySettingsValues: SettingsValues = {
  institutionName: "",
  timeZone: "Asia/Karachi",
  receiptPrefix: "",
};

export const initialSettingsFormState: SettingsFormState = {
  status: "idle",
  fieldErrors: {},
  values: emptySettingsValues,
};
