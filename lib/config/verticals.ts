import type { Vertical } from "@/lib/types";

export const VERTICAL_LABELS: Record<Vertical, string> = {
  hvac: "HVAC & Air",
  dental: "Dental",
  auto_repair: "Auto Repair",
  plumbing: "Plumbing",
};

export const VERTICAL_AVG_TICKET: Record<Vertical, number> = {
  hvac: 480,
  dental: 320,
  auto_repair: 610,
  plumbing: 275,
};

export const VERTICALS: Vertical[] = ["hvac", "dental", "auto_repair", "plumbing"];
