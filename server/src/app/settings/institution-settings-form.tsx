"use client";

import { useActionState, useState, type FormEvent } from "react";
import {
  emptySettingsValues,
  initialSettingsFormState,
  type SettingsValues,
} from "@/settings/form-state";
import type { InstitutionSettings } from "@/settings/institution";
import { saveSettings } from "./actions";
import styles from "./settings.module.css";

const timeZones = Intl.supportedValuesOf("timeZone");

export function InstitutionSettingsForm({ initial }: { initial: InstitutionSettings | null }) {
  const [state, formAction, pending] = useActionState(
    saveSettings,
    initial ? { ...initialSettingsFormState, values: initial } : initialSettingsFormState,
  );
  const [values, setValues] = useState<SettingsValues>(initial ?? emptySettingsValues);
  const [eventMessages, setEventMessages] = useState({ institutionName: "", receiptPrefix: "" });

  const zones = timeZones.includes(values.timeZone)
    ? timeZones
    : [values.timeZone, ...timeZones];

  function update(field: keyof SettingsValues, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
  }

  function requireValue(event: FormEvent<HTMLFormElement>, field: keyof SettingsValues, missing: string) {
    if (values[field].trim() !== "") return;
    event.preventDefault();
    setEventMessages((current) => ({ ...current, [field]: missing }));
  }

  return (
    <form
      action={formAction}
      className={styles.form}
      noValidate
      onSubmit={(event) => {
        setEventMessages({ institutionName: "", receiptPrefix: "" });
        requireValue(event, "institutionName", "Enter the institution name.");
        requireValue(event, "receiptPrefix", "Enter the receipt prefix.");
      }}
    >
      <div className={styles.field}>
        <label htmlFor="institutionName">Institution name</label>
        <p id="institutionName-hint" className={styles.hint}>
          Shown on invoices and receipts.
        </p>
        <input
          id="institutionName"
          name="institutionName"
          type="text"
          value={values.institutionName}
          onChange={(event) => update("institutionName", event.target.value)}
          maxLength={80}
          autoComplete="organization"
          aria-invalid={Boolean(state.fieldErrors.institutionName || eventMessages.institutionName)}
          aria-describedby="institutionName-hint institutionName-error"
        />
        <p id="institutionName-error" role="alert" className={styles.error}>
          {eventMessages.institutionName || state.fieldErrors.institutionName || ""}
        </p>
      </div>

      <div className={styles.field}>
        <label htmlFor="timeZone">Business time zone</label>
        <p id="timeZone-hint" className={styles.hint}>
          Billing dates and reminders use this time zone.
        </p>
        <select
          id="timeZone"
          name="timeZone"
          value={values.timeZone}
          onChange={(event) => update("timeZone", event.target.value)}
          aria-invalid={Boolean(state.fieldErrors.timeZone)}
          aria-describedby="timeZone-hint timeZone-error"
        >
          {zones.map((zone) => (
            <option key={zone} value={zone}>
              {zone}
            </option>
          ))}
        </select>
        <p id="timeZone-error" role="alert" className={styles.error}>
          {state.fieldErrors.timeZone || ""}
        </p>
      </div>

      <div className={styles.field}>
        <label htmlFor="receiptPrefix">Receipt prefix</label>
        <p id="receiptPrefix-hint" className={styles.hint}>
          2 to 6 capital letters. Receipt numbers start with this prefix.
        </p>
        <input
          id="receiptPrefix"
          name="receiptPrefix"
          type="text"
          value={values.receiptPrefix}
          onChange={(event) => update("receiptPrefix", event.target.value)}
          maxLength={6}
          autoCapitalize="characters"
          aria-invalid={Boolean(state.fieldErrors.receiptPrefix || eventMessages.receiptPrefix)}
          aria-describedby="receiptPrefix-hint receiptPrefix-error"
        />
        <p id="receiptPrefix-error" role="alert" className={styles.error}>
          {eventMessages.receiptPrefix || state.fieldErrors.receiptPrefix || ""}
        </p>
      </div>

      <button type="submit" className={styles.button} disabled={pending}>
        {pending ? "Saving..." : "Save settings"}
      </button>

      <p
        role="status"
        className={state.status === "error" ? styles.error : styles.status}
      >
        {state.message ?? ""}
      </p>
    </form>
  );
}
