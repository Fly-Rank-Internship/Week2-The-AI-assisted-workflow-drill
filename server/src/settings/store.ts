import type { Connection } from "mongoose";
import { z } from "zod";
import { institutionSettings, type InstitutionSettings } from "./institution";

const key = "institution";
const schemaVersion = 1;

const storedSettings = institutionSettings.extend({
  key: z.literal(key),
  schemaVersion: z.literal(schemaVersion),
});

export async function readInstitutionSettings(db: Connection): Promise<InstitutionSettings | null> {
  const record = await db.collection("settings").findOne({ key }, { readConcern: { level: "majority" } });
  if (!record) return null;
  const stored = storedSettings.parse(record);
  return {
    institutionName: stored.institutionName,
    timeZone: stored.timeZone,
    receiptPrefix: stored.receiptPrefix,
  };
}

export async function saveInstitutionSettings(db: Connection, input: InstitutionSettings) {
  const settings = institutionSettings.parse(input);
  await db.collection("settings").updateOne(
    { key },
    { $set: { ...settings, key, schemaVersion } },
    { upsert: true, writeConcern: { w: "majority" } },
  );
  return settings;
}
