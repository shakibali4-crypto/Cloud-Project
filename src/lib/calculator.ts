import {
  DATA_TRANSFER_OUT_RATE_INR_PER_GB,
  DAYS_PER_MONTH,
  HOURS_PER_DAY,
  IAAS_VMS,
  MIN_INSTANCES,
  ON_PREM_SERVER,
  PAAS_APP_INSTANCE,
  RESERVED_IAAS,
  SAAS_SUBSCRIPTION,
  SCALE_UP_DELAY_HOURS,
  STORAGE_RATE_INR_PER_GB_MONTH,
  TARGET_UTILISATION,
} from "@/config/cloudwise";

export type VmSize = keyof typeof IAAS_VMS;

export interface WorkloadInput {
  name: string;
  users: number;
  trafficCurve: number[];
  storageGb: number;
  dataOutGb: number;
  needsOsControl: boolean;
  dataOnCampus: boolean;
  vmSize: VmSize;
}

export interface SlaBreachHour {
  hour: number;
  instancesNeeded: number;
  availableInstances: number;
  deficit: number;
}

export interface ElasticitySimulation {
  capacityRps: number;
  effectiveCapacityRps: number;
  instancesNeeded: number[];
  availableInstances: number[];
  peakInstances: number;
  totalInstanceHoursPerDay: number;
  overProvisioningWastePct: number;
  scaleUpDelayHours: number;
  slaBreachHours: SlaBreachHour[];
}

export interface CostBreakdown {
  compute: number;
  storage: number;
  transfer: number;
  total: number;
}

export interface OnDemandIaasCost extends CostBreakdown {
  vmSize: VmSize;
  hourlyRateInr: number;
  peakCompute: number;
  moneySavedVsPeak: number;
}

export interface ReservedIaasCost extends CostBreakdown {
  vmSize: VmSize;
  effectiveHourlyRateInr: number;
  billedInstances: number;
}

export interface PaasCost extends CostBreakdown {
  hourlyRateInr: number;
  instanceCapacityRps: number;
}

export interface SaasCost extends CostBreakdown {
  users: number;
  monthlyRatePerUserInr: number;
}

export interface OnPremiseCost extends CostBreakdown {
  serversNeeded: number;
  monthlyAmortizedCapexPerServerInr: number;
  monthlyPowerAndUpkeepPerServerInr: number;
}

export interface MonthlyCosts {
  onDemandIaas: OnDemandIaasCost;
  reservedIaas: ReservedIaasCost;
  paas: PaasCost;
  saas: SaasCost;
  onPremise: OnPremiseCost;
}

export type CostOptionKey = keyof MonthlyCosts;

export interface ElasticitySimulationResult {
  iaas: ElasticitySimulation;
  paas: ElasticitySimulation;
}

export interface MixedPlanCandidate {
  reservedInstances: number;
  peakOnDemandInstances: number;
  reservedCompute: number;
  onDemandCompute: number;
  storage: number;
  transfer: number;
  total: number;
}

export interface MixedPlanResult extends MixedPlanCandidate {
  savingsVsOnDemand: number;
  savingsVsReserved: number;
  candidates: MixedPlanCandidate[];
}

export interface WorkloadCalculationResult {
  monthlyCosts: MonthlyCosts;
  elasticitySimulation: ElasticitySimulationResult;
  mixedPlan: MixedPlanResult;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Simulates hourly auto-scaling elasticity and 1-hour scale-up delay SLA breaches
 * for a given per-instance capacity (req/s) across a 24-hour traffic curve.
 */
export function simulateElasticity(
  trafficCurve: readonly number[],
  capacityRps: number
): ElasticitySimulation {
  if (trafficCurve.length !== HOURS_PER_DAY) {
    throw new Error(
      `trafficCurve must contain exactly ${HOURS_PER_DAY} hourly values.`
    );
  }
  if (!Number.isFinite(capacityRps) || capacityRps <= 0) {
    throw new Error("capacityRps must be a positive finite number.");
  }

  const effectiveCapacityRps = capacityRps * TARGET_UTILISATION;
  const instancesNeeded = trafficCurve.map((rps) =>
    Math.max(MIN_INSTANCES, Math.ceil(rps / effectiveCapacityRps))
  );

  const peakInstances = Math.max(...instancesNeeded);
  const totalInstanceHoursPerDay = instancesNeeded.reduce(
    (sum, count) => sum + count,
    0
  );
  const peakInstanceHoursPerDay = peakInstances * HOURS_PER_DAY;
  const overProvisioningWastePct = round2(
    ((peakInstanceHoursPerDay - totalInstanceHoursPerDay) /
      peakInstanceHoursPerDay) *
      100
  );

  // Hour 0 starts steady at instancesNeeded[0].
  // For subsequent hours, scale-down is immediate while scale-up lags by SCALE_UP_DELAY_HOURS.
  const availableInstances: number[] = [];
  const slaBreachHours: SlaBreachHour[] = [];

  for (let h = 0; h < HOURS_PER_DAY; h++) {
    const needed = instancesNeeded[h];
    if (h < SCALE_UP_DELAY_HOURS) {
      availableInstances.push(needed);
      continue;
    }

    const previousRunning = instancesNeeded[h - SCALE_UP_DELAY_HOURS];
    const available =
      needed > previousRunning
        ? Math.min(needed, previousRunning)
        : needed;

    availableInstances.push(available);

    if (available < needed) {
      slaBreachHours.push({
        hour: h,
        instancesNeeded: needed,
        availableInstances: available,
        deficit: needed - available,
      });
    }
  }

  return {
    capacityRps,
    effectiveCapacityRps: round2(effectiveCapacityRps),
    instancesNeeded,
    availableInstances,
    peakInstances,
    totalInstanceHoursPerDay,
    overProvisioningWastePct,
    scaleUpDelayHours: SCALE_UP_DELAY_HOURS,
    slaBreachHours,
  };
}

/**
 * Calculates 30-day monthly costs (INR) across all 5 hosting models along with
 * elasticity simulations for the selected IaaS VM size and PaaS instances.
 */
export function calculateWorkload(
  input: WorkloadInput
): WorkloadCalculationResult {
  const vm = IAAS_VMS[input.vmSize];
  const iaasSimulation = simulateElasticity(input.trafficCurve, vm.capacityRps);
  const paasSimulation = simulateElasticity(
    input.trafficCurve,
    PAAS_APP_INSTANCE.capacityRps
  );

  const cloudStorageCost = round2(
    input.storageGb * STORAGE_RATE_INR_PER_GB_MONTH
  );
  const cloudTransferCost = round2(
    input.dataOutGb * DATA_TRANSFER_OUT_RATE_INR_PER_GB
  );

  const onDemandCompute = round2(
    iaasSimulation.totalInstanceHoursPerDay * DAYS_PER_MONTH * vm.hourlyRateInr
  );
  const onDemandPeakCompute = round2(
    iaasSimulation.peakInstances *
      HOURS_PER_DAY *
      DAYS_PER_MONTH *
      vm.hourlyRateInr
  );
  const onDemandIaas: OnDemandIaasCost = {
    vmSize: input.vmSize,
    hourlyRateInr: vm.hourlyRateInr,
    compute: onDemandCompute,
    storage: cloudStorageCost,
    transfer: cloudTransferCost,
    total: round2(onDemandCompute + cloudStorageCost + cloudTransferCost),
    peakCompute: onDemandPeakCompute,
    moneySavedVsPeak: round2(onDemandPeakCompute - onDemandCompute),
  };

  const reservedEffectiveHourlyRate = round2(
    vm.hourlyRateInr * RESERVED_IAAS.hourlyRateMultiplier
  );
  const reservedCompute = round2(
    iaasSimulation.peakInstances *
      RESERVED_IAAS.billedHoursPerMonth *
      vm.hourlyRateInr *
      RESERVED_IAAS.hourlyRateMultiplier
  );
  const reservedIaas: ReservedIaasCost = {
    vmSize: input.vmSize,
    effectiveHourlyRateInr: reservedEffectiveHourlyRate,
    billedInstances: iaasSimulation.peakInstances,
    compute: reservedCompute,
    storage: cloudStorageCost,
    transfer: cloudTransferCost,
    total: round2(reservedCompute + cloudStorageCost + cloudTransferCost),
  };

  const paasCompute = round2(
    paasSimulation.totalInstanceHoursPerDay *
      DAYS_PER_MONTH *
      PAAS_APP_INSTANCE.hourlyRateInr
  );
  const paas: PaasCost = {
    hourlyRateInr: PAAS_APP_INSTANCE.hourlyRateInr,
    instanceCapacityRps: PAAS_APP_INSTANCE.capacityRps,
    compute: paasCompute,
    storage: cloudStorageCost,
    transfer: cloudTransferCost,
    total: round2(paasCompute + cloudStorageCost + cloudTransferCost),
  };

  const saasCompute = round2(
    input.users * SAAS_SUBSCRIPTION.monthlyRatePerUserInr
  );
  const saas: SaasCost = {
    users: input.users,
    monthlyRatePerUserInr: SAAS_SUBSCRIPTION.monthlyRatePerUserInr,
    compute: saasCompute,
    storage: 0,
    transfer: 0,
    total: saasCompute,
  };

  const maxTraffic = Math.max(...input.trafficCurve);
  const serversNeeded = Math.max(
    MIN_INSTANCES,
    Math.ceil(maxTraffic / (ON_PREM_SERVER.capacityRps * TARGET_UTILISATION))
  );
  const monthlyAmortizedCapexPerServer =
    ON_PREM_SERVER.upfrontCostInr / ON_PREM_SERVER.amortizationMonths;
  const onPremCompute = round2(
    serversNeeded *
      (monthlyAmortizedCapexPerServer + ON_PREM_SERVER.monthlyPowerAndUpkeepInr)
  );
  const onPremise: OnPremiseCost = {
    serversNeeded,
    monthlyAmortizedCapexPerServerInr: round2(monthlyAmortizedCapexPerServer),
    monthlyPowerAndUpkeepPerServerInr: ON_PREM_SERVER.monthlyPowerAndUpkeepInr,
    compute: onPremCompute,
    storage: 0,
    transfer: 0,
    total: onPremCompute,
  };

  const mixedPlan = calculateMixedPlan(input, iaasSimulation);

  return {
    monthlyCosts: {
      onDemandIaas,
      reservedIaas,
      paas,
      saas,
      onPremise,
    },
    elasticitySimulation: {
      iaas: iaasSimulation,
      paas: paasSimulation,
    },
    mixedPlan,
  };
}

/**
 * Evaluates every count `r` of Reserved IaaS instances from 0..peakInstances,
 * billing any hourly shortfall above `r` at the On-Demand IaaS rate, plus storage
 * and transfer out. Returns the cheapest mix and savings vs pure models.
 */
export function calculateMixedPlan(
  input: WorkloadInput,
  iaasSimulation?: ElasticitySimulation
): MixedPlanResult {
  const vm = IAAS_VMS[input.vmSize];
  const sim = iaasSimulation ?? simulateElasticity(input.trafficCurve, vm.capacityRps);
  const storage = round2(input.storageGb * STORAGE_RATE_INR_PER_GB_MONTH);
  const transfer = round2(input.dataOutGb * DATA_TRANSFER_OUT_RATE_INR_PER_GB);

  const candidates: MixedPlanCandidate[] = [];

  for (let r = 0; r <= sim.peakInstances; r++) {
    const reservedCompute = round2(
      r *
        RESERVED_IAAS.billedHoursPerMonth *
        vm.hourlyRateInr *
        RESERVED_IAAS.hourlyRateMultiplier
    );
    const onDemandInstanceHoursPerDay = sim.instancesNeeded.reduce(
      (sum, needed) => sum + Math.max(0, needed - r),
      0
    );
    const onDemandCompute = round2(
      onDemandInstanceHoursPerDay * DAYS_PER_MONTH * vm.hourlyRateInr
    );
    const peakOnDemandInstances = Math.max(0, sim.peakInstances - r);
    const total = round2(reservedCompute + onDemandCompute + storage + transfer);

    candidates.push({
      reservedInstances: r,
      peakOnDemandInstances,
      reservedCompute,
      onDemandCompute,
      storage,
      transfer,
      total,
    });
  }

  let best = candidates[0];
  for (const candidate of candidates.slice(1)) {
    if (candidate.total < best.total) {
      best = candidate;
    }
  }

  const pureOnDemandTotal = candidates[0].total;
  const pureReservedTotal = candidates[candidates.length - 1].total;

  return {
    ...best,
    savingsVsOnDemand: round2(pureOnDemandTotal - best.total),
    savingsVsReserved: round2(pureReservedTotal - best.total),
    candidates,
  };
}
