import { Suspense } from "react";
import { connection } from "next/server";
import { deploymentDatabase } from "@/deployment/database";
import { deploymentConfig } from "@/deployment/settings";
import { readInstitutionSettings } from "@/settings/store";
import { InstitutionSettingsForm } from "./institution-settings-form";
import styles from "./settings.module.css";

export default function SettingsPage() {
  return (
    <main className={styles.page}>
      <h1>Institution settings</h1>
      <Suspense fallback={<p className={styles.hint}>Loading settings...</p>}>
        <SettingsFormSection />
      </Suspense>
    </main>
  );
}

async function SettingsFormSection() {
  await connection();

  let initial = null;
  let loadFailed = false;
  try {
    const { uri } = deploymentConfig(process.env);
    const db = await deploymentDatabase(uri);
    initial = await readInstitutionSettings(db);
  } catch {
    loadFailed = true;
  }

  return (
    <>
      {loadFailed ? (
        <p role="status" className={styles.error}>
          Saved settings could not be loaded. A save will fail until the database connection works.
        </p>
      ) : null}
      <InstitutionSettingsForm initial={initial} />
    </>
  );
}
