"use server";

import { revalidatePath } from "next/cache";
import { getCurrentOrganizationId } from "@/lib/session/current-org";
import { deliverBriefing } from "@/lib/briefing/deliver";
import type { MessageDelivery } from "@/lib/types";

export interface BriefingActionState {
  status: "idle" | "success" | "error";
  message: string;
  delivery?: MessageDelivery;
}

export const INITIAL_ACTION_STATE: BriefingActionState = { status: "idle", message: "" };

function describeDelivery(delivery: MessageDelivery, destinationLabel: string): BriefingActionState {
  if (delivery.status === "skipped_not_configured") {
    return {
      status: "error",
      message: "Rendered through the production briefing pipeline; live delivery needs a RESEND_API_KEY.",
      delivery,
    };
  }
  if (delivery.status === "failed") {
    return { status: "error", message: "Resend rejected the send. Check server logs for details.", delivery };
  }
  return {
    status: "success",
    message: `Sent to ${destinationLabel}${delivery.provider_message_id ? ` (Resend message ${delivery.provider_message_id})` : ""}.`,
    delivery,
  };
}

export async function sendTestEmailAction(_prev: BriefingActionState, _formData: FormData): Promise<BriefingActionState> {
  const organizationId = await getCurrentOrganizationId();
  if (!organizationId) return { status: "error", message: "No active demo session — reload the page and try again." };

  try {
    const delivery = await deliverBriefing({ organizationId, mode: "provider_test" });
    revalidatePath("/demo/briefing");
    return describeDelivery(delivery, "delivered@resend.dev");
  } catch (err) {
    return { status: "error", message: err instanceof Error ? err.message : "Failed to send test email." };
  }
}

export async function sendRealEmailAction(_prev: BriefingActionState, formData: FormData): Promise<BriefingActionState> {
  const organizationId = await getCurrentOrganizationId();
  if (!organizationId) return { status: "error", message: "No active demo session — reload the page and try again." };

  const destinationEmail = String(formData.get("email") ?? "").trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(destinationEmail)) {
    return { status: "error", message: "Enter a valid email address." };
  }

  try {
    const delivery = await deliverBriefing({ organizationId, mode: "real", destinationEmail });
    revalidatePath("/demo/briefing");
    return describeDelivery(delivery, destinationEmail);
  } catch (err) {
    return { status: "error", message: err instanceof Error ? err.message : "Failed to send email." };
  }
}
