import type { WorkloadInput } from "@/lib/calculator";

export interface WorkloadPreset {
  id: "college-erp" | "food-delivery" | "steady-saas";
  label: string;
  description: string;
  input: WorkloadInput;
}

export const WORKLOAD_PRESETS: readonly WorkloadPreset[] = [
  {
    id: "college-erp",
    label: "College ERP",
    description:
      "Campus-hosted academic portal with class-hour surges and exam registration spikes.",
    input: {
      name: "College ERP",
      users: 1200,
      trafficCurve: [
        15, 10, 10, 10, 15, 30, 80, 180, 320, 420, 380, 260,
        200, 290, 450, 410, 240, 130, 90, 70, 60, 40, 25, 20,
      ],
      storageGb: 500,
      dataOutGb: 400,
      needsOsControl: false,
      dataOnCampus: true,
      vmSize: "medium",
    },
  },
  {
    id: "food-delivery",
    label: "Food Delivery",
    description:
      "Consumer ordering API with sharp lunch and dinner peaks requiring custom OS tuning.",
    input: {
      name: "Food Delivery",
      users: 3500,
      trafficCurve: [
        40, 25, 15, 10, 10, 20, 45, 90, 120, 150, 220, 460,
        680, 560, 240, 160, 190, 320, 610, 820, 740, 420, 190, 90,
      ],
      storageGb: 800,
      dataOutGb: 1200,
      needsOsControl: true,
      dataOnCampus: false,
      vmSize: "large",
    },
  },
  {
    id: "steady-saas",
    label: "Steady SaaS",
    description:
      "Predictable, low-variance internal tool with modest headcount favoring SaaS.",
    input: {
      name: "Steady SaaS",
      users: 25,
      trafficCurve: [
        75, 75, 75, 80, 80, 85, 90, 95, 100, 105, 110, 110,
        105, 105, 100, 100, 95, 95, 90, 85, 85, 80, 75, 75,
      ],
      storageGb: 200,
      dataOutGb: 150,
      needsOsControl: false,
      dataOnCampus: false,
      vmSize: "small",
    },
  },
] as const;

export const DEFAULT_PRESET = WORKLOAD_PRESETS[0];
