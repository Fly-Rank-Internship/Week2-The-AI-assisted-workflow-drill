import { openDatabase } from "../src/deployment/database.ts";
import { deploymentConfig, initializeDeployment } from "../src/deployment/settings.ts";

try {
  const { uri, identity } = deploymentConfig(process.env);
  const db = await openDatabase(uri);
  try {
    await initializeDeployment(db, identity);
    console.info("FeeFlow deployment schema is ready.");
  } finally {
    await db.close();
  }
} catch (error) {
  const code = error instanceof Error && "code" in error && typeof error.code === "number"
    ? ` (MongoDB code ${error.code})`
    : "";
  console.error(`FeeFlow migration failed${code}. Check database configuration, replica set access, and deployment identity.`);
  process.exitCode = 1;
}
