"use server";

import { revalidatePath } from "next/cache";
import { getCurrentOrganizationId } from "@/lib/session/current-org";
import { transitionRecoveryCase, assignRecoveryCase } from "@/lib/domain/recovery";
import { getCurrentActor } from "@/app/demo/queries";
import type { RecoveryState } from "@/lib/types";

export interface ActionResult {
  ok: boolean;
  error?: string;
}

const NO_SESSION_ERROR = "Your demo session isn't set up. Visit the homepage to start a new one.";
const NO_ACTOR_ERROR = "No owner or manager member found for this organization to act as.";

/**
 * Server Actions for the dashboard surface. These never touch recovery_cases/activity_events
 * directly — they only ever call through lib/domain/recovery.ts, the frozen mutation
 * boundary, then revalidate the affected pages.
 */
export async function transitionCaseAction(caseId: string, toState: RecoveryState, callId: string, note?: string): Promise<ActionResult> {
  const organizationId = await getCurrentOrganizationId();
  if (!organizationId) return { ok: false, error: NO_SESSION_ERROR };

  const actor = await getCurrentActor(organizationId);
  if (!actor) return { ok: false, error: NO_ACTOR_ERROR };

  try {
    await transitionRecoveryCase({ organizationId, caseId, toState, actorMemberId: actor.id, note });
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Failed to update the case." };
  }

  revalidatePath(`/demo/calls/${callId}`);
  revalidatePath("/demo/inbox");
  return { ok: true };
}

export async function assignCaseAction(caseId: string, assigneeId: string | null, callId: string): Promise<ActionResult> {
  const organizationId = await getCurrentOrganizationId();
  if (!organizationId) return { ok: false, error: NO_SESSION_ERROR };

  const actor = await getCurrentActor(organizationId);
  if (!actor) return { ok: false, error: NO_ACTOR_ERROR };

  try {
    await assignRecoveryCase({ organizationId, caseId, assigneeId, actorMemberId: actor.id });
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Failed to assign the case." };
  }

  revalidatePath(`/demo/calls/${callId}`);
  revalidatePath("/demo/inbox");
  return { ok: true };
}