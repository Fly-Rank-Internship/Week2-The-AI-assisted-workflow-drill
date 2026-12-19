import type { Connection } from "mongoose";
import { z } from "zod";

const idPattern = "^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$";
const identitySchema = z.object({
  deploymentId: z.string().regex(new RegExp(idPattern)),
  institutionId: z.string().regex(new RegExp(idPattern)),
});
type DeploymentIdentity = z.infer<typeof identitySchema>;

const key = "deployment";
const schemaVersion = 1;
const storedDeployment = identitySchema.extend({ key: z.literal(key), schemaVersion: z.literal(schemaVersion) });

export function deploymentConfig(env: NodeJS.ProcessEnv) {
  const uri = z.string().regex(/^mongodb(?:\+srv)?:\/\/[^/]+\/[^/?#\s]+(?:\?[^\s]*)?$/)
    .parse(env.MONGODB_URI);
  const identity = identitySchema.parse({
    deploymentId: env.FEEFLOW_DEPLOYMENT_ID,
    institutionId: env.FEEFLOW_INSTITUTION_ID,
  });
  return { uri, identity };
}

export async function readDeployment(db: Connection, expected: DeploymentIdentity) {
  const record = await db.collection("settings").findOne({ key }, { readConcern: { level: "majority" } });
  const settings = storedDeployment.parse(record);
  if (settings.deploymentId !== expected.deploymentId || settings.institutionId !== expected.institutionId) {
    throw new Error("Database identity does not match configuration.");
  }
  return { apiVersion: 1, deploymentId: settings.deploymentId, institutionId: settings.institutionId };
}

export async function initializeDeployment(db: Connection, expected: DeploymentIdentity) {
  const identity = identitySchema.parse(expected);
  const validator = {
    $jsonSchema: {
      bsonType: "object",
      required: ["key", "deploymentId", "institutionId", "schemaVersion"],
      properties: {
        key: { enum: [key] },
        deploymentId: { bsonType: "string", pattern: idPattern },
        institutionId: { bsonType: "string", pattern: idPattern },
        schemaVersion: { enum: [schemaVersion] },
      },
    },
  };
  try {
    await db.createCollection("settings", { validator });
  } catch (error) {
    if (!(error instanceof Error && "code" in error && error.code === 48)) throw error;
    // Refuse to alter an existing deployment's schema before checking its identity.
    const existing = await db.collection("settings").findOne({ key });
    if (existing) await readDeployment(db, identity);
    await db.db!.command({ collMod: "settings", validator });
  }

  const settings = db.collection("settings");
  await settings.createIndex({ key: 1 }, { name: "settings_key_unique", unique: true });
  await db.transaction(async (session) => {
    await settings.updateOne(
      { key },
      { $setOnInsert: { ...identity, schemaVersion } },
      { upsert: true, session },
    );
  }, { writeConcern: { w: "majority" } });
  return readDeployment(db, identity);
}
