import { randomUUID } from "node:crypto";
import type { Connection } from "mongoose";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { openDatabase } from "../../src/deployment/database";
import { readInstitutionSettings, saveInstitutionSettings } from "../../src/settings/store";

describe("institution settings on a real replica set", () => {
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

  it("returns null before the first save", async () => {
    await expect(readInstitutionSettings(db!)).resolves.toBeNull();
  });

  it("keeps one settings document across saves", async () => {
    await saveInstitutionSettings(db!, {
      institutionName: "Bright Future Academy",
      timeZone: "Asia/Karachi",
      receiptPrefix: "BF",
    });
    await saveInstitutionSettings(db!, {
      institutionName: "Bright Future Tuition Centre",
      timeZone: "Asia/Karachi",
      receiptPrefix: "BT",
    });

    await expect(readInstitutionSettings(db!)).resolves.toEqual({
      institutionName: "Bright Future Tuition Centre",
      timeZone: "Asia/Karachi",
      receiptPrefix: "BT",
    });
    const documents = await db!.collection("settings").countDocuments({ key: "institution" });
    expect(documents).toBe(1);
  });

  it("refuses an invalid document before it reaches the database", async () => {
    await expect(saveInstitutionSettings(db!, {
      institutionName: "A",
      timeZone: "Asia/Karachi",
      receiptPrefix: "BF",
    })).rejects.toThrow();
    await expect(readInstitutionSettings(db!)).resolves.toBeNull();
  });
});
