import mongoose from "mongoose";

export async function openDatabase(uri: string, dbName?: string) {
  const db = mongoose.createConnection(uri, {
    dbName,
    autoCreate: false,
    autoIndex: false,
    serverSelectionTimeoutMS: 4_000,
    socketTimeoutMS: 10_000,
  });
  try {
    return await db.asPromise();
  } catch (error) {
    await db.destroy().catch(() => {});
    throw error;
  }
}

let connection: ReturnType<typeof openDatabase> | undefined;

export function deploymentDatabase(uri: string) {
  connection ??= openDatabase(uri).catch((error: unknown) => {
    connection = undefined;
    throw error;
  });
  return connection;
}
