import { randomUUID } from "node:crypto";
import type { Connection } from "mongoose";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { openDatabase } from "../../src/deployment/database";
import { initializeDeployment, readDeployment } from "../../src/deployment/settings";

const identity = {
  deploymentId: "fixture-deployment",
  institutionId: "fixture-institution",
};

describe("deployment settings on a real replica set", () => {
  let db: Connection | undefined;

  beforeEach(async () => {
    const uri = process.env.MONGODB_TEST_URI;
    if (!uri) throw new Error("Set MONGODB_TEST_URI to a disposable replica set.");
    db = await openDatabase(uri, `feeflow_test_${randomUUID().replaceAll("-", "")}`);
  });

  afterEach(async () => {
    const connection = db;
    db = undefined;
    if (!connection) return;
    try {
      await connection.dropDatabase();
    } finally {
      await connection.close();
    }
  });

  it("fails closed before provisioning and exposes only the committed identity", async () => {
    await expect(readDeployment(db!, identity)).rejects.toThrow();
    await initializeDeployment(db!, identity);
    await initializeDeployment(db!, identity);
    await expect(readDeployment(db!, identity)).resolves.toEqual({
      ...identity,
      apiVersion: 1,
    });

    const other = { ...identity, deploymentId: "other-deployment" };
    await expect(initializeDeployment(db!, other)).rejects.toThrow();
    await expect(readDeployment(db!, other)).rejects.toThrow();
    await expect(readDeployment(db!, identity)).resolves.toMatchObject(identity);
  });

  it("enforces the singleton index and validates stored settings", async () => {
    await initializeDeployment(db!, identity);
    const settings = db!.collection("settings");
    await expect(settings.insertOne({ key: "deployment", schemaVersion: 1, ...identity })).rejects.toMatchObject({
      code: 11000,
    });
    await expect(settings.updateOne(
      { key: "deployment" },
      { $unset: { institutionId: "" } },
    )).rejects.toMatchObject({ code: 121 });
  });

  it("rolls back an aborted transaction and commits a successful one", async () => {
    await initializeDeployment(db!, identity);
    const settings = db!.collection("settings");
    const abort = new Error("fixture abort");
    await expect(db!.transaction(async (session) => {
      await settings.updateOne({ key: "deployment" }, { $set: { institutionId: "changed" } }, { session });
      throw abort;
    })).rejects.toBe(abort);
    await expect(readDeployment(db!, identity)).resolves.toMatchObject(identity);

    const updated = { ...identity, institutionId: "fixture-after-commit" };
    await db!.transaction(async (session) => {
      await settings.updateOne({ key: "deployment" }, { $set: updated }, { session });
    });
    await expect(readDeployment(db!, updated)).resolves.toMatchObject(updated);
  });
});
