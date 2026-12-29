import Link from "next/link";
import {
  ArrowLeft,
  Cpu,
  GitBranch,
  HardDrive,
  Layers,
  Server,
  Sliders,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import {
  CURRENCY,
  DATA_TRANSFER_OUT_RATE_INR_PER_GB,
  IAAS_VMS,
  ON_PREM_SERVER,
  PAAS_APP_INSTANCE,
  RESERVED_IAAS,
  SAAS_SUBSCRIPTION,
  STORAGE_RATE_INR_PER_GB_MONTH,
  SYSTEM_PARAMETERS,
} from "@/config/cloudwise";
import { RECOMMENDATION_RULES } from "@/lib/recommender";

const PARAMETER_LABELS: Array<{
  key: keyof typeof SYSTEM_PARAMETERS;
  label: string;
  format: (value: number) => string;
}> = [
  {
    key: "TARGET_UTILISATION",
    label: "Target Utilisation",
    format: (v) => `${Math.round(v * 100)}% (${v})`,
  },
  {
    key: "MIN_INSTANCES",
    label: "Minimum Instances",
    format: (v) => `${v} instance`,
  },
  {
    key: "SCALE_UP_DELAY_HOURS",
    label: "Scale-up Delay",
    format: (v) => `${v} hour`,
  },
  {
    key: "DAYS_PER_MONTH",
    label: "Days per Month",
    format: (v) => `${v} days`,
  },
  {
    key: "HOURS_PER_DAY",
    label: "Hours per Day",
    format: (v) => `${v} hours`,
  },
  {
    key: "HOURS_PER_MONTH",
    label: "Hours per Month",
    format: (v) => `${v} hours`,
  },
  {
    key: "ON_PREM_AMORTIZATION_MONTHS",
    label: "On-Prem Amortization",
    format: (v) => `${v} months`,
  },
  {
    key: "HYBRID_PEAK_TO_AVG_THRESHOLD",
    label: "Hybrid Peak/Avg Threshold",
    format: (v) => `${v}x`,
  },
];

export default function HowWeDecidePage() {
  const serviceRules = RECOMMENDATION_RULES.filter(
    (rule) => rule.category === "service_model"
  );
  const deploymentRules = RECOMMENDATION_RULES.filter(
    (rule) => rule.category === "deployment_model"
  );
  const vmList = Object.values(IAAS_VMS);

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <Navbar activePath="/how-we-decide" />

      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-3xl">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-400 transition-colors hover:text-sky-300"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Back to Estimator
            </Link>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight text-zinc-50 sm:text-4xl">
              How We Decide
            </h1>
            <p className="mt-2 text-sm leading-6 text-zinc-400 sm:text-base">
              Every CloudWise recommendation is deterministic and transparent—driven
              strictly by the rules, rate card ({CURRENCY}), and system parameters
              below.
            </p>
          </div>
        </div>

        {/* Recommendation Rules */}
        <section className="space-y-6">
          <div>
            <h2 className="flex items-center gap-2 text-xl font-semibold text-zinc-50">
              <Layers className="h-5 w-5 text-sky-400" aria-hidden="true" />
              Service Model Rules
            </h2>
            <p className="mt-1 text-sm text-zinc-400">
              Evaluated in strict priority order; the first matching rule selects
              IaaS, SaaS, or PaaS.
            </p>
            <div className="mt-4 grid gap-4 md:grid-cols-3">
              {serviceRules.map((rule) => (
                <article
                  key={rule.id}
                  className="flex flex-col rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full border border-zinc-700 bg-zinc-950 px-2.5 py-0.5 text-[11px] font-medium text-zinc-400">
                      Priority {rule.priority}
                    </span>
                    <span className="rounded-full border border-sky-500/30 bg-sky-500/15 px-2.5 py-0.5 text-xs font-semibold text-sky-300">
                      → {rule.outcome}
                    </span>
                  </div>
                  <h3 className="mt-3 text-base font-semibold text-zinc-100">
                    {rule.title}
                  </h3>
                  <code className="mt-2 block rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 font-mono text-xs text-emerald-300">
                    {rule.condition}
                  </code>
                  <p className="mt-3 text-sm leading-6 text-zinc-400">
                    {rule.explanation}
                  </p>
                </article>
              ))}
            </div>
          </div>

          <div>
            <h2 className="flex items-center gap-2 text-xl font-semibold text-zinc-50">
              <GitBranch className="h-5 w-5 text-violet-400" aria-hidden="true" />
              Deployment Model Rules
            </h2>
            <p className="mt-1 text-sm text-zinc-400">
              Evaluated in priority order using data residency and the 24-hour
              peak-to-average traffic ratio.
            </p>
            <div className="mt-4 grid gap-4 md:grid-cols-3">
              {deploymentRules.map((rule) => (
                <article
                  key={rule.id}
                  className="flex flex-col rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full border border-zinc-700 bg-zinc-950 px-2.5 py-0.5 text-[11px] font-medium text-zinc-400">
                      Priority {rule.priority}
                    </span>
                    <span className="rounded-full border border-violet-500/30 bg-violet-500/15 px-2.5 py-0.5 text-xs font-semibold text-violet-300">
                      → {rule.outcome}
                    </span>
                  </div>
                  <h3 className="mt-3 text-base font-semibold text-zinc-100">
                    {rule.title}
                  </h3>
                  <code className="mt-2 block rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 font-mono text-xs text-violet-300">
                    {rule.condition}
                  </code>
                  <p className="mt-3 text-sm leading-6 text-zinc-400">
                    {rule.explanation}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* ABES Cloud Rate Card */}
        <section className="mt-12 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-2 text-xl font-semibold text-zinc-50">
                <Server className="h-5 w-5 text-emerald-400" aria-hidden="true" />
                ABES Cloud Rate Card ({CURRENCY})
              </h2>
              <p className="mt-1 text-sm text-zinc-400">
                All pricing read directly from{" "}
                <code className="rounded bg-zinc-800 px-1.5 py-0.5 font-mono text-xs text-zinc-300">
                  src/config/cloudwise.ts
                </code>
                .
              </p>
            </div>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {vmList.map((vm) => (
              <div
                key={vm.id}
                className="rounded-xl border border-zinc-800 bg-zinc-950 p-4"
              >
                <div className="flex items-center justify-between">
                  <h3 className="flex items-center gap-1.5 font-medium text-zinc-100">
                    <Cpu className="h-4 w-4 text-sky-400" aria-hidden="true" />
                    {vm.name}
                  </h3>
                  <span className="text-xs text-zinc-500">
                    {vm.vcpu} vCPU · {vm.memoryGb} GB
                  </span>
                </div>
                <p className="mt-3 text-2xl font-bold tabular-nums text-zinc-50">
                  ₹{vm.hourlyRateInr}
                  <span className="ml-1 text-xs font-normal text-zinc-400">
                    /hr on-demand
                  </span>
                </p>
                <p className="mt-1 text-xs tabular-nums text-emerald-400">
                  Reserved: ₹
                  {(vm.hourlyRateInr * RESERVED_IAAS.hourlyRateMultiplier).toFixed(
                    2
                  )}
                  /hr ({RESERVED_IAAS.discountPercent}% off ×{" "}
                  {RESERVED_IAAS.billedHoursPerMonth} hrs/mo)
                </p>
                <p className="mt-1 text-xs text-zinc-500">
                  Capacity: {vm.capacityRps} req/s (effective{" "}
                  {vm.capacityRps * SYSTEM_PARAMETERS.TARGET_UTILISATION} req/s)
                </p>
              </div>
            ))}

            <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-4">
              <h3 className="font-medium text-zinc-100">
                {PAAS_APP_INSTANCE.name}
              </h3>
              <p className="mt-3 text-2xl font-bold tabular-nums text-zinc-50">
                ₹{PAAS_APP_INSTANCE.hourlyRateInr}
                <span className="ml-1 text-xs font-normal text-zinc-400">
                  /hr
                </span>
              </p>
              <p className="mt-1 text-xs text-zinc-400">
                Scales {PAAS_APP_INSTANCE.scaleStepInstances} instance at a time
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                Capacity: {PAAS_APP_INSTANCE.capacityRps} req/s (effective{" "}
                {PAAS_APP_INSTANCE.capacityRps *
                  SYSTEM_PARAMETERS.TARGET_UTILISATION}{" "}
                req/s)
              </p>
            </div>

            <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-4">
              <h3 className="font-medium text-zinc-100">
                {SAAS_SUBSCRIPTION.name}
              </h3>
              <p className="mt-3 text-2xl font-bold tabular-nums text-zinc-50">
                ₹{SAAS_SUBSCRIPTION.monthlyRatePerUserInr}
                <span className="ml-1 text-xs font-normal text-zinc-400">
                  /user/month
                </span>
              </p>
              <p className="mt-1 text-xs text-zinc-400">
                Unlimited traffic capacity
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                Storage &amp; egress billed at ₹0
              </p>
            </div>

            <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-4">
              <h3 className="font-medium text-zinc-100">
                {ON_PREM_SERVER.name}
              </h3>
              <p className="mt-3 text-2xl font-bold tabular-nums text-zinc-50">
                ₹{ON_PREM_SERVER.upfrontCostInr.toLocaleString("en-IN")}
                <span className="ml-1 text-xs font-normal text-zinc-400">
                  upfront
                </span>
              </p>
              <p className="mt-1 text-xs text-zinc-400">
                Over {ON_PREM_SERVER.amortizationMonths} months + ₹
                {ON_PREM_SERVER.monthlyPowerAndUpkeepInr.toLocaleString("en-IN")}
                /mo power &amp; upkeep
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                Capacity: {ON_PREM_SERVER.capacityRps} req/s (storage &amp; egress
                ₹0)
              </p>
            </div>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3">
              <span className="flex items-center gap-2 text-sm font-medium text-zinc-200">
                <HardDrive className="h-4 w-4 text-violet-400" aria-hidden="true" />
                Cloud Storage
              </span>
              <span className="text-sm font-semibold tabular-nums text-zinc-100">
                ₹{STORAGE_RATE_INR_PER_GB_MONTH}/GB-month
              </span>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3">
              <span className="flex items-center gap-2 text-sm font-medium text-zinc-200">
                <HardDrive className="h-4 w-4 text-amber-400" aria-hidden="true" />
                Data Transfer Out (Egress)
              </span>
              <span className="text-sm font-semibold tabular-nums text-zinc-100">
                ₹{DATA_TRANSFER_OUT_RATE_INR_PER_GB}/GB
              </span>
            </div>
          </div>
        </section>

        {/* System Parameters */}
        <section className="mt-8 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5 sm:p-6">
          <h2 className="flex items-center gap-2 text-xl font-semibold text-zinc-50">
            <Sliders className="h-5 w-5 text-sky-400" aria-hidden="true" />
            System Parameters
          </h2>
          <p className="mt-1 text-sm text-zinc-400">
            Constants imported from{" "}
            <code className="rounded bg-zinc-800 px-1.5 py-0.5 font-mono text-xs text-zinc-300">
              SYSTEM_PARAMETERS
            </code>{" "}
            used identically across API calculations and charts.
          </p>

          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {PARAMETER_LABELS.map((item) => (
              <div
                key={item.key}
                className="rounded-xl border border-zinc-800 bg-zinc-950 p-4"
              >
                <span className="block font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                  {item.key}
                </span>
                <span className="mt-1 block text-xs text-zinc-400">
                  {item.label}
                </span>
                <span className="mt-2 block text-lg font-semibold tabular-nums text-zinc-100">
                  {item.format(SYSTEM_PARAMETERS[item.key])}
                </span>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
