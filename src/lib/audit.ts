import "server-only";
import { db } from "@/db";
import { safeAuditDetails } from "./privacy";
import { auditLog } from "@/db/schema";

export async function audit(action: string, details: Record<string, unknown> = {}) {
  await db.insert(auditLog).values({ action, details: safeAuditDetails(action, details) });
}
