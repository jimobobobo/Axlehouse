import { env, isWorkspacePreview } from "@/lib/env.server";
import { DEV_USER_ID } from "@/lib/auth/verify.server";

export function adminUserIds(): string[] {
  return (env("AXLEHOUSE_ADMIN_USER_IDS") ?? "")
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean);
}

export function isAdminUser(userId: string): boolean {
  const ids = adminUserIds();
  if (ids.includes(userId)) return true;
  // Local preview with no admin list: the shared dev user can open reports.
  if (ids.length === 0 && isWorkspacePreview() && !env("DATABASE_URL") && userId === DEV_USER_ID) {
    return true;
  }
  return false;
}
