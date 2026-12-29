/**
 * CloudWise system parameters and ABES Cloud Rate Card (INR).
 * Single source of truth for all pricing, capacity, and scaling constants.
 */

export const TARGET_UTILISATION = 0.70;
export const MIN_INSTANCES = 1;
export const SCALE_UP_DELAY_HOURS = 1;
export const DAYS_PER_MONTH = 30;
export const HOURS_PER_MONTH = 720;
export const HOURS_PER_DAY = HOURS_PER_MONTH / DAYS_PER_MONTH;
export const ON_PREM_AMORTIZATION_MONTHS = 36;
export const HYBRID_PEAK_TO_AVG_THRESHOLD = 2.5;

export const SYSTEM_PARAMETERS = {
  TARGET_UTILISATION,
  MIN_INSTANCES,
  SCALE_UP_DELAY_HOURS,
  DAYS_PER_MONTH,
  HOURS_PER_MONTH,
  HOURS_PER_DAY,
  ON_PREM_AMORTIZATION_MONTHS,
  HYBRID_PEAK_TO_AVG_THRESHOLD,
} as const;

export const CURRENCY = "INR" as const;

export interface VmTier {
  id: "small" | "medium" | "large";
  name: string;
  vcpu: number;
  memoryGb: number;
  hourlyRateInr: number;
  capacityRps: number;
}

export const IAAS_VMS = {
  small: {
    id: "small",
    name: "IaaS VM Small",
    vcpu: 2,
    memoryGb: 4,
    hourlyRateInr: 4,
    capacityRps: 100,
  },
  medium: {
    id: "medium",
    name: "IaaS VM Medium",
    vcpu: 4,
    memoryGb: 8,
    hourlyRateInr: 8,
    capacityRps: 200,
  },
  large: {
    id: "large",
    name: "IaaS VM Large",
    vcpu: 8,
    memoryGb: 16,
    hourlyRateInr: 16,
    capacityRps: 400,
  },
} as const satisfies Record<string, VmTier>;

export const RESERVED_IAAS = {
  hourlyRateMultiplier: 0.60, // 40% discount off on-demand hourly rate
  discountPercent: 40,
  billedHoursPerMonth: HOURS_PER_MONTH,
  sameCapacityAsOnDemand: true,
} as const;

export const PAAS_APP_INSTANCE = {
  name: "PaaS App Instance",
  hourlyRateInr: 6,
  scaleStepInstances: 1,
  capacityRps: 150,
} as const;

export const SAAS_SUBSCRIPTION = {
  name: "SaaS Subscription",
  monthlyRatePerUserInr: 150,
  capacityRps: null, // unlimited capacity
} as const;

export const ON_PREM_SERVER = {
  name: "On-Premise Server (= VM Large)",
  equivalentVmTier: "large" as const,
  upfrontCostInr: 240000,
  amortizationMonths: ON_PREM_AMORTIZATION_MONTHS,
  monthlyPowerAndUpkeepInr: 3000,
  capacityRps: 400,
} as const;

export const STORAGE_RATE_INR_PER_GB_MONTH = 2;
export const DATA_TRANSFER_OUT_RATE_INR_PER_GB = 5;

export const ABES_RATE_CARD = {
  currency: CURRENCY,
  iaasVms: IAAS_VMS,
  reservedIaas: RESERVED_IAAS,
  paasAppInstance: PAAS_APP_INSTANCE,
  saasSubscription: SAAS_SUBSCRIPTION,
  onPremServer: ON_PREM_SERVER,
  storagePerGbMonthInr: STORAGE_RATE_INR_PER_GB_MONTH,
  dataTransferOutPerGbInr: DATA_TRANSFER_OUT_RATE_INR_PER_GB,
} as const;
