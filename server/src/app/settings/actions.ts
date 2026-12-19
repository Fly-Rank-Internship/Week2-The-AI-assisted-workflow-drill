"use server";

import { revalidatePath } from "next/cache";
import { connection } from "next/server";
import { deploymentDatabase } from "@/deployment/database";
import { deploymentConfig } from "@/deployment/settings";
import { parseInstitutionSettings } from "@/settings/institution";
import type { SettingsFormState, SettingsValues } from "@/settings/form-state";
import { saveInstitutionSettings } from "@/settings/store";

function text(value: FormDataEntryValue | null) {
  return typeof value === "string" ? value : "";
}

export async function saveSettings(
  _previous: SettingsFormState,
  formData: FormData,
): Promise<SettingsFormState> {
  const values: SettingsValues = {
    institutionName: text(formData.get("institutionName")),
    timeZone: text(formData.get("timeZone")),
    receiptPrefix: text(formData.get("receiptPrefix")),
  };
  const parsed = parseInstitutionSettings(values);
  if (!parsed.ok) {
    return {
      status: "invalid",
      fieldErrors: parsed.fieldErrors,
      values,
      message: "Fix the marked fields and save again.",
    };
  }

  try {
    await connection();
    const { uri } = deploymentConfig(process.env);
    const db = await deploymentDatabase(uri);
    await saveInstitutionSettings(db, parsed.settings);
  } catch {
    // Never report success unless the database write returned.
    return {
      status: "error",
      fieldErrors: {},
      values,
      message: "The settings were not saved. Check the connection and try again.",
    };
  }

  revalidatePath("/settings");
  return { status: "saved", fieldErrors: {}, values: parsed.settings, message: "Settings saved." };
}
