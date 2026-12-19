import { randomUUID } from "node:crypto";
import { connection } from "next/server";
import { deploymentDatabase } from "@/deployment/database";
import { deploymentConfig, readDeployment } from "@/deployment/settings";

const headers = { "Cache-Control": "no-store" };

export async function GET() {
  await connection();
  try {
    const { uri, identity } = deploymentConfig(process.env);
    const db = await deploymentDatabase(uri);
    return Response.json(await readDeployment(db, identity), { headers });
  } catch {
    const requestId = randomUUID();
    console.error("Deployment discovery unavailable", { requestId });
    return Response.json(
      { code: "DEPLOYMENT_UNAVAILABLE", message: "Deployment is unavailable.", requestId },
      { status: 503, headers },
    );
  }
}
