import { HYBRID_PEAK_TO_AVG_THRESHOLD, IAAS_VMS } from "@/config/cloudwise";
import type {
  CostOptionKey,
  ElasticitySimulationResult,
  MonthlyCosts,
  WorkloadInput,
} from "@/lib/calculator";

export type ServiceModel = "IaaS" | "PaaS" | "SaaS";
export type DeploymentModel = "Public" | "Private" | "Hybrid";

export interface DecisionRule {
  id: string;
  category: "service_model" | "deployment_model";
  priority: number;
  title: string;
  condition: string;
  outcome: ServiceModel | DeploymentModel;
  explanation: string;
}

export const RECOMMENDATION_RULES: readonly DecisionRule[] = [
  {
    id: "service-os-control",
    category: "service_model",
    priority: 1,
    title: "OS-Level Control Required",
    condition: "needsOsControl === true",
    outcome: "IaaS",
    explanation:
      "When a workload needs direct operating system, kernel, or runtime control, Infrastructure as a Service (IaaS) is required.",
  },
  {
    id: "service-saas-cheapest",
    category: "service_model",
    priority: 2,
    title: "SaaS Is Lowest Monthly Cost",
    condition: "needsOsControl === false && saas.total <= min(all options)",
    outcome: "SaaS",
    explanation:
      "Without OS-level constraints, Software as a Service (SaaS) avoids infrastructure management and delivers the lowest total monthly spend.",
  },
  {
    id: "service-paas-default",
    category: "service_model",
    priority: 3,
    title: "Managed Platform Default",
    condition: "needsOsControl === false && saas.total is not cheapest",
    outcome: "PaaS",
    explanation:
      "When OS access is unnecessary and SaaS is more expensive, Platform as a Service (PaaS) balances cost efficiency with low operational overhead.",
  },
  {
    id: "deployment-hybrid-burst",
    category: "deployment_model",
    priority: 1,
    title: "On-Campus Data with Spiky Traffic",
    condition: `dataOnCampus === true && peakToAvg >= ${HYBRID_PEAK_TO_AVG_THRESHOLD}`,
    outcome: "Hybrid",
    explanation:
      `Sensitive data stays on campus while peak traffic (at least ${HYBRID_PEAK_TO_AVG_THRESHOLD}x average) bursts to public cloud capacity to avoid idle hardware.`,
  },
  {
    id: "deployment-private-steady",
    category: "deployment_model",
    priority: 2,
    title: "On-Campus Data with Steady Traffic",
    condition: `dataOnCampus === true && peakToAvg < ${HYBRID_PEAK_TO_AVG_THRESHOLD}`,
    outcome: "Private",
    explanation:
      `Keeping data on campus is straightforward when traffic stays relatively flat (below ${HYBRID_PEAK_TO_AVG_THRESHOLD}x peak-to-average ratio).`,
  },
  {
    id: "deployment-public-default",
    category: "deployment_model",
    priority: 3,
    title: "No On-Campus Data Requirement",
    condition: "dataOnCampus === false",
    outcome: "Public",
    explanation:
      "When data does not need to remain on campus, a public cloud deployment maximizes elasticity and minimizes upfront capital expenditure.",
  },
] as const;

const OPTION_LABELS: Record<CostOptionKey, string> = {
  onDemandIaas: "On-Demand IaaS",
  reservedIaas: "Reserved IaaS",
  paas: "PaaS",
  saas: "SaaS",
  onPremise: "On-Premise",
};

export interface RecommendationResult {
  serviceModel: ServiceModel;
  deploymentModel: DeploymentModel;
  cheapestOption: {
    key: CostOptionKey;
    label: string;
    monthlyTotalInr: number;
  };
  metrics: {
    maxTrafficRps: number;
    avgTrafficRps: number;
    peakToAvgRatio: number;
  };
  matchedRules: {
    serviceRuleId: string;
    deploymentRuleId: string;
  };
  reasons: string[];
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function formatInr(amount: number): string {
  return `₹${amount.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function recommendArchitecture(
  input: WorkloadInput,
  monthlyCosts: MonthlyCosts,
  elasticitySimulation: ElasticitySimulationResult
): RecommendationResult {
  const costEntries: Array<[CostOptionKey, number]> = [
    ["onDemandIaas", monthlyCosts.onDemandIaas.total],
    ["reservedIaas", monthlyCosts.reservedIaas.total],
    ["paas", monthlyCosts.paas.total],
    ["saas", monthlyCosts.saas.total],
    ["onPremise", monthlyCosts.onPremise.total],
  ];

  let [cheapestKey, cheapestTotal] = costEntries[0];
  for (const [key, total] of costEntries.slice(1)) {
    if (total < cheapestTotal) {
      cheapestKey = key;
      cheapestTotal = total;
    }
  }

  const isSaasCheapest = monthlyCosts.saas.total <= cheapestTotal;

  let serviceModel: ServiceModel;
  let serviceRuleId: string;
  const reasons: string[] = [];

  const vm = IAAS_VMS[input.vmSize];

  if (input.needsOsControl) {
    serviceModel = "IaaS";
    serviceRuleId = "service-os-control";
    reasons.push(
      `Workload "${input.name}" requires OS-level control, so IaaS is selected over PaaS and SaaS.`
    );
    reasons.push(
      `Using ${vm.name} (${vm.vcpu} vCPU, ${vm.memoryGb} GB), On-Demand IaaS totals ${formatInr(monthlyCosts.onDemandIaas.total)}/mo (saving ${formatInr(monthlyCosts.onDemandIaas.moneySavedVsPeak)}/mo vs peak) compared to ${formatInr(monthlyCosts.reservedIaas.total)}/mo for Reserved IaaS.`
    );
  } else if (isSaasCheapest) {
    serviceModel = "SaaS";
    serviceRuleId = "service-saas-cheapest";
    reasons.push(
      `Workload "${input.name}" does not require OS-level control, and SaaS for ${input.users} user(s) is the lowest-cost option at ${formatInr(monthlyCosts.saas.total)}/mo.`
    );
  } else {
    serviceModel = "PaaS";
    serviceRuleId = "service-paas-default";
    reasons.push(
      `Workload "${input.name}" does not require OS-level control, and SaaS (${formatInr(monthlyCosts.saas.total)}/mo for ${input.users} user(s)) is not cheaper than ${OPTION_LABELS[cheapestKey]} (${formatInr(cheapestTotal)}/mo), so PaaS (${formatInr(monthlyCosts.paas.total)}/mo) is recommended.`
    );
  }

  const maxTrafficRps = round2(Math.max(...input.trafficCurve));
  const avgTrafficRaw =
    input.trafficCurve.reduce((sum, rps) => sum + rps, 0) /
    input.trafficCurve.length;
  const avgTrafficRps = round2(avgTrafficRaw);
  const peakToAvgRatio =
    avgTrafficRaw > 0 ? round2(maxTrafficRps / avgTrafficRaw) : 0;

  let deploymentModel: DeploymentModel;
  let deploymentRuleId: string;

  if (input.dataOnCampus && peakToAvgRatio >= HYBRID_PEAK_TO_AVG_THRESHOLD) {
    deploymentModel = "Hybrid";
    deploymentRuleId = "deployment-hybrid-burst";
    reasons.push(
      `Data must remain on campus and traffic is spiky (${maxTrafficRps} req/s peak vs ${avgTrafficRps} req/s average, ${peakToAvgRatio}x >= ${HYBRID_PEAK_TO_AVG_THRESHOLD}x threshold), making Hybrid ideal for keeping data local while bursting to the cloud.`
    );
  } else if (input.dataOnCampus) {
    deploymentModel = "Private";
    deploymentRuleId = "deployment-private-steady";
    reasons.push(
      `Data must remain on campus and traffic is steady (${maxTrafficRps} req/s peak vs ${avgTrafficRps} req/s average, ${peakToAvgRatio}x < ${HYBRID_PEAK_TO_AVG_THRESHOLD}x threshold), favoring a Private deployment.`
    );
  } else {
    deploymentModel = "Public";
    deploymentRuleId = "deployment-public-default";
    reasons.push(
      `Data does not need to stay on campus, so a Public deployment is recommended with ${elasticitySimulation.iaas.overProvisioningWastePct}% IaaS peak-provisioning waste avoided via elasticity.`
    );
  }

  if (serviceModel !== "SaaS") {
    const activeBreaches =
      serviceModel === "PaaS"
        ? elasticitySimulation.paas.slaBreachHours.length
        : elasticitySimulation.iaas.slaBreachHours.length;
    if (activeBreaches > 0) {
      reasons.push(
        `Note: ${activeBreaches} hour(s) experience SLA breach risk due to the ${elasticitySimulation.iaas.scaleUpDelayHours}-hour scale-up delay; consider pre-warming or reserved baseline capacity.`
      );
    }
  }

  return {
    serviceModel,
    deploymentModel,
    cheapestOption: {
      key: cheapestKey,
      label: OPTION_LABELS[cheapestKey],
      monthlyTotalInr: cheapestTotal,
    },
    metrics: {
      maxTrafficRps,
      avgTrafficRps,
      peakToAvgRatio,
    },
    matchedRules: {
      serviceRuleId,
      deploymentRuleId,
    },
    reasons,
  };
}
