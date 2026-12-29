"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Check,
  CheckCircle2,
  Copy,
  Cpu,
  ExternalLink,
  FileDown,
  Gauge,
  IndianRupee,
  Layers,
  Loader2,
  Save,
  TrendingDown,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ReferenceArea,
  ReferenceDot,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  DAYS_PER_MONTH,
  HOURS_PER_DAY,
  ON_PREM_AMORTIZATION_MONTHS,
  ON_PREM_SERVER,
  RESERVED_IAAS,
} from "@/config/cloudwise";
import {
  calculateMixedPlan,
  type CostOptionKey,
  type WorkloadInput,
} from "@/lib/calculator";
import { BreakEvenChart } from "@/components/BreakEvenChart";
import type { EstimateResponse } from "@/components/WorkloadForm";

interface ResultsDashboardProps {
  result: EstimateResponse | null;
  input: WorkloadInput | null;
  readOnly?: boolean;
  cloneHref?: string;
  savedAt?: string;
}

const OPTION_ROWS: Array<{
  key: CostOptionKey;
  label: string;
  shortLabel: string;
}> = [
  { key: "onDemandIaas", label: "On-Demand IaaS", shortLabel: "On-Demand" },
  { key: "reservedIaas", label: "Reserved IaaS", shortLabel: "Reserved" },
  { key: "paas", label: "PaaS App Instance", shortLabel: "PaaS" },
  { key: "saas", label: "SaaS Subscription", shortLabel: "SaaS" },
  { key: "onPremise", label: "On-Premise Server", shortLabel: "On-Prem" },
];

function formatInr(amount: number): string {
  return `₹${amount.toLocaleString("en-IN", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
}

function formatInrCompact(amount: number): string {
  if (amount >= 100000) return `₹${(amount / 100000).toFixed(1)}L`;
  if (amount >= 1000) return `₹${(amount / 1000).toFixed(0)}k`;
  return `₹${amount}`;
}

interface CostTooltipDatum {
  name: string;
  compute: number;
  storage: number;
  transfer: number;
  total: number;
}

function CostTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload?: CostTooltipDatum }>;
}) {
  if (!active || !payload?.length || !payload[0].payload) return null;
  const row = payload[0].payload;
  return (
    <div className="rounded-xl border border-zinc-700 bg-zinc-950/95 p-3 text-xs shadow-xl">
      <p className="font-semibold text-zinc-100">{row.name}</p>
      <div className="mt-2 space-y-1 tabular-nums">
        <div className="flex items-center justify-between gap-6">
          <span className="flex items-center gap-1.5 text-zinc-400">
            <span className="h-2 w-2 rounded-full bg-sky-400" />
            Compute
          </span>
          <span className="text-zinc-100">{formatInr(row.compute)}</span>
        </div>
        <div className="flex items-center justify-between gap-6">
          <span className="flex items-center gap-1.5 text-zinc-400">
            <span className="h-2 w-2 rounded-full bg-violet-400" />
            Storage
          </span>
          <span className="text-zinc-100">{formatInr(row.storage)}</span>
        </div>
        <div className="flex items-center justify-between gap-6">
          <span className="flex items-center gap-1.5 text-zinc-400">
            <span className="h-2 w-2 rounded-full bg-amber-400" />
            Transfer
          </span>
          <span className="text-zinc-100">{formatInr(row.transfer)}</span>
        </div>
        <div className="mt-1.5 flex items-center justify-between gap-6 border-t border-zinc-800 pt-1.5 font-semibold">
          <span className="text-zinc-300">Total / month</span>
          <span className="text-emerald-400">{formatInr(row.total)}</span>
        </div>
      </div>
    </div>
  );
}

interface ElasticityDatum {
  hour: number;
  label: string;
  traffic: number;
  needed: number;
  available: number;
  fixedPeak: number;
  deficit: number;
  isBreach: boolean;
}

function ElasticityTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload?: ElasticityDatum }>;
}) {
  if (!active || !payload?.length || !payload[0].payload) return null;
  const d = payload[0].payload;
  return (
    <div className="rounded-xl border border-zinc-700 bg-zinc-950/95 p-3 text-xs shadow-xl">
      <div className="flex items-center justify-between gap-4">
        <span className="font-semibold text-zinc-100">Hour {d.label}</span>
        {d.isBreach && (
          <span className="rounded bg-rose-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-rose-300">
            SLA Breach
          </span>
        )}
      </div>
      <div className="mt-2 space-y-1 tabular-nums">
        <div className="flex justify-between gap-6">
          <span className="text-zinc-400">Traffic</span>
          <span className="text-zinc-100">{d.traffic} req/s</span>
        </div>
        <div className="flex justify-between gap-6">
          <span className="text-sky-300">Instances Needed</span>
          <span className="text-zinc-100">{d.needed}</span>
        </div>
        <div className="flex justify-between gap-6">
          <span className="text-amber-300">Available (1h lag)</span>
          <span className="text-zinc-100">{d.available}</span>
        </div>
        <div className="flex justify-between gap-6">
          <span className="text-zinc-400">Fixed Peak</span>
          <span className="text-zinc-300">{d.fixedPeak}</span>
        </div>
        {d.isBreach && (
          <div className="flex justify-between gap-6 border-t border-zinc-800 pt-1 text-rose-300">
            <span>Deficit</span>
            <span className="font-semibold">
              -{d.deficit} instance{d.deficit > 1 ? "s" : ""}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

export function ResultsDashboard({
  result,
  input,
  readOnly = false,
  cloneHref,
  savedAt,
}: ResultsDashboardProps) {
  const [simMode, setSimMode] = useState<"iaas" | "paas">("iaas");
  const [saving, setSaving] = useState(false);
  const [saveState, setSaveState] = useState<{
    forResult: EstimateResponse;
    id: string;
    shareUrl: string;
  } | null>(null);
  const [saveError, setSaveError] = useState<{
    forResult: EstimateResponse;
    message: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  const activeSave = saveState?.forResult === result ? saveState : null;
  const activeSaveError = saveError?.forResult === result ? saveError : null;

  async function handleSaveScenario() {
    if (!input || !result || saving) return;
    setSaving(true);
    setSaveError(null);
    setCopied(false);

    try {
      const response = await fetch("/api/scenarios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      const data = await response.json();

      if (!response.ok) {
        setSaveError({
          forResult: result,
          message: data?.error || "Failed to save scenario.",
        });
        return;
      }

      setSaveState({
        forResult: result,
        id: data.id,
        shareUrl: data.shareUrl,
      });
    } catch {
      setSaveError({
        forResult: result,
        message: "Network error while saving scenario.",
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleCopyShareLink() {
    if (!activeSave) return;
    const fullUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}${activeSave.shareUrl}`
        : activeSave.shareUrl;
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  if (!result || !input) {
    return (
      <section className="rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/40 px-6 py-16 text-center">
        <BarChart3
          className="mx-auto h-10 w-10 text-zinc-600"
          aria-hidden="true"
        />
        <h2 className="mt-4 text-lg font-semibold text-zinc-200">
          Ready to model your workload
        </h2>
        <p className="mx-auto mt-1.5 max-w-md text-sm text-zinc-400">
          Select a preset or edit the 24-hour traffic curve above, then click{" "}
          <span className="font-medium text-zinc-200">Estimate & Simulate</span>{" "}
          to compare costs and inspect elasticity.
        </p>
      </section>
    );
  }

  const { recommendation, monthlyCosts, elasticitySimulation } = result;
  const mixedPlan =
    result.mixedPlan ?? calculateMixedPlan(input, elasticitySimulation.iaas);
  const cheapestKey = recommendation.cheapestOption.key;

  const breakEvenUpfront =
    ON_PREM_SERVER.upfrontCostInr * monthlyCosts.onPremise.serversNeeded;
  const breakEvenUpkeep =
    ON_PREM_SERVER.monthlyPowerAndUpkeepInr *
    monthlyCosts.onPremise.serversNeeded;
  let printBreakEvenOnDemand: number | null = null;
  let printBreakEvenPaas: number | null = null;
  for (let m = 1; m <= ON_PREM_AMORTIZATION_MONTHS; m++) {
    const onPremCum = breakEvenUpfront + breakEvenUpkeep * m;
    if (
      printBreakEvenOnDemand === null &&
      onPremCum <= monthlyCosts.onDemandIaas.total * m
    ) {
      printBreakEvenOnDemand = m;
    }
    if (printBreakEvenPaas === null && onPremCum <= monthlyCosts.paas.total * m) {
      printBreakEvenPaas = m;
    }
  }

  const costChartData: CostTooltipDatum[] = OPTION_ROWS.map((row) => {
    const cost = monthlyCosts[row.key];
    return {
      name: row.shortLabel,
      compute: cost.compute,
      storage: cost.storage,
      transfer: cost.transfer,
      total: cost.total,
    };
  });

  const activeSim =
    simMode === "iaas" ? elasticitySimulation.iaas : elasticitySimulation.paas;

  const activeHourlyRate =
    simMode === "iaas"
      ? monthlyCosts.onDemandIaas.hourlyRateInr
      : monthlyCosts.paas.hourlyRateInr;

  const activePeakCompute =
    activeSim.peakInstances * HOURS_PER_DAY * DAYS_PER_MONTH * activeHourlyRate;
  const activeElasticCompute =
    activeSim.totalInstanceHoursPerDay * DAYS_PER_MONTH * activeHourlyRate;
  const moneySavedVsPeak =
    simMode === "iaas"
      ? monthlyCosts.onDemandIaas.moneySavedVsPeak
      : Math.round((activePeakCompute - activeElasticCompute) * 100) / 100;

  const breachMap = new Map(
    activeSim.slaBreachHours.map((b) => [b.hour, b])
  );

  const elasticityData: ElasticityDatum[] = activeSim.instancesNeeded.map(
    (needed, hour) => {
      const breach = breachMap.get(hour);
      return {
        hour,
        label: `${String(hour).padStart(2, "0")}h`,
        traffic: input.trafficCurve[hour] ?? 0,
        needed,
        available: activeSim.availableInstances[hour] ?? needed,
        fixedPeak: activeSim.peakInstances,
        deficit: breach?.deficit ?? 0,
        isBreach: Boolean(breach),
      };
    }
  );

  const yMax = Math.max(activeSim.peakInstances + 1, 2);

  return (
    <>
      <div className="screen-only-report space-y-6">
        {/* Recommendation Card */}
      <section className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5 shadow-xl shadow-black/20 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-300">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                Recommended Architecture
              </span>
              <span className="text-xs text-zinc-500">
                for <span className="text-zinc-300">{input.name}</span>
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="rounded-xl border border-sky-500/30 bg-sky-500/10 px-4 py-2">
                <span className="block text-[10px] font-medium uppercase tracking-wider text-sky-300/80">
                  Service Model
                </span>
                <span className="text-2xl font-bold tracking-tight text-sky-200">
                  {recommendation.serviceModel}
                </span>
              </div>
              <div className="rounded-xl border border-violet-500/30 bg-violet-500/10 px-4 py-2">
                <span className="block text-[10px] font-medium uppercase tracking-wider text-violet-300/80">
                  Deployment Model
                </span>
                <span className="text-2xl font-bold tracking-tight text-violet-200">
                  {recommendation.deploymentModel}
                </span>
              </div>
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2">
                <span className="block text-[10px] font-medium uppercase tracking-wider text-emerald-300/80">
                  Cheapest Option
                </span>
                <span className="text-2xl font-bold tabular-nums tracking-tight text-emerald-200">
                  {formatInr(recommendation.cheapestOption.monthlyTotalInr)}
                  <span className="ml-1 text-xs font-normal text-emerald-300/80">
                    /mo ({recommendation.cheapestOption.label})
                  </span>
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start">
            {readOnly ? (
              cloneHref && (
                <Link
                  href={cloneHref}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-sky-500 px-3.5 py-2 text-xs font-semibold text-zinc-950 transition-colors hover:bg-sky-400"
                >
                  Clone to Editor
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              )
            ) : (
              <button
                type="button"
                onClick={handleSaveScenario}
                disabled={saving}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-sky-500 px-3.5 py-2 text-xs font-semibold text-zinc-950 transition-colors hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Save className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {saving ? "Saving..." : "Save & Share Scenario"}
              </button>
            )}
            <button
              type="button"
              onClick={() => window.print()}
              className="no-print inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-950 px-3.5 py-2 text-xs font-medium text-zinc-200 transition-colors hover:border-emerald-500/60 hover:text-emerald-300"
            >
              <FileDown className="h-3.5 w-3.5" aria-hidden="true" />
              Export PDF Report
            </button>
            <Link
              href="/how-we-decide"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-950 px-3.5 py-2 text-xs font-medium text-zinc-200 transition-colors hover:border-sky-500/60 hover:text-sky-300"
            >
              How we decide
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>

        {readOnly && savedAt && (
          <p className="mt-3 text-xs text-zinc-500">
            Read-only saved snapshot from{" "}
            <span className="text-zinc-300">
              {new Date(savedAt).toLocaleString("en-IN", {
                dateStyle: "medium",
                timeStyle: "short",
              })}
            </span>
          </p>
        )}

        {!readOnly && activeSave && (
          <div className="mt-4 flex flex-col gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="text-xs font-medium text-emerald-300">
                Scenario saved! Share this permanent link:
              </p>
              <code className="mt-0.5 block truncate font-mono text-xs text-emerald-100">
                {activeSave.shareUrl}
              </code>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={handleCopyShareLink}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-zinc-950 px-3 py-1.5 text-xs font-medium text-emerald-200 transition-colors hover:bg-emerald-500/20"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    Copy Link
                  </>
                )}
              </button>
              <Link
                href={activeSave.shareUrl}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:border-zinc-500"
              >
                Open
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        )}

        {!readOnly && activeSaveError && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200"
          >
            {activeSaveError.message}
          </div>
        )}

        <div className="mt-5 grid gap-4 border-t border-zinc-800 pt-5 lg:grid-cols-12">
          <div className="space-y-2 lg:col-span-8">
            <h3 className="text-xs font-medium uppercase tracking-wider text-zinc-400">
              Decision Reasoning
            </h3>
            <ul className="space-y-1.5 text-sm leading-6 text-zinc-300">
              {recommendation.reasons.map((reason, idx) => (
                <li key={idx} className="flex gap-2">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-sky-400" />
                  <span>{reason}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="grid grid-cols-3 gap-2.5 lg:col-span-4 lg:content-start">
            <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-3">
              <span className="block text-[10px] uppercase tracking-wider text-zinc-500">
                Peak
              </span>
              <span className="mt-1 block text-base font-semibold tabular-nums text-zinc-100">
                {recommendation.metrics.maxTrafficRps}
                <span className="ml-0.5 text-[10px] font-normal text-zinc-400">
                  req/s
                </span>
              </span>
            </div>
            <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-3">
              <span className="block text-[10px] uppercase tracking-wider text-zinc-500">
                Average
              </span>
              <span className="mt-1 block text-base font-semibold tabular-nums text-zinc-100">
                {recommendation.metrics.avgTrafficRps}
                <span className="ml-0.5 text-[10px] font-normal text-zinc-400">
                  req/s
                </span>
              </span>
            </div>
            <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-3">
              <span className="block text-[10px] uppercase tracking-wider text-zinc-500">
                Peak / Avg
              </span>
              <span className="mt-1 block text-base font-semibold tabular-nums text-zinc-100">
                {recommendation.metrics.peakToAvgRatio}x
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Monthly Cost Comparison Table & Bar Chart */}
      <section className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5 shadow-xl shadow-black/20 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-semibold text-zinc-50">
              <IndianRupee
                className="h-4 w-4 text-emerald-400"
                aria-hidden="true"
              />
              Monthly Cost Comparison (30-day month)
            </h2>
            <p className="mt-0.5 text-sm text-zinc-400">
              Compute, storage, and data transfer out separated in INR across all 5
              options.
            </p>
          </div>
        </div>

        <div className="mt-5 grid gap-6 xl:grid-cols-12">
          {/* Table */}
          <div className="overflow-x-auto rounded-xl border border-zinc-800 bg-zinc-950 xl:col-span-6">
            <table className="w-full min-w-[460px] text-left text-sm">
              <thead>
                <tr className="border-b border-zinc-800 text-xs uppercase tracking-wider text-zinc-400">
                  <th className="px-4 py-3 font-medium">Option</th>
                  <th className="px-3 py-3 text-right font-medium">Compute</th>
                  <th className="px-3 py-3 text-right font-medium">Storage</th>
                  <th className="px-3 py-3 text-right font-medium">Transfer</th>
                  <th className="px-4 py-3 text-right font-medium">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/80">
                {OPTION_ROWS.map((row) => {
                  const cost = monthlyCosts[row.key];
                  const isCheapest = row.key === cheapestKey;
                  return (
                    <tr
                      key={row.key}
                      className={
                        isCheapest
                          ? "bg-emerald-500/10 text-zinc-50"
                          : "text-zinc-300 hover:bg-zinc-900/60"
                      }
                    >
                      <td className="px-4 py-3 font-medium">
                        <div className="flex flex-wrap items-center gap-2">
                          <span>{row.label}</span>
                          {isCheapest && (
                            <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-300">
                              Cheapest
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums">
                        {formatInr(cost.compute)}
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums text-zinc-400">
                        {formatInr(cost.storage)}
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums text-zinc-400">
                        {formatInr(cost.transfer)}
                      </td>
                      <td
                        className={`px-4 py-3 text-right font-semibold tabular-nums ${
                          isCheapest ? "text-emerald-300" : "text-zinc-100"
                        }`}
                      >
                        {formatInr(cost.total)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Stacked Bar Chart */}
          <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-4 xl:col-span-6">
            <div className="h-72 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={costChartData}
                  margin={{ top: 12, right: 12, left: 4, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                  <XAxis
                    dataKey="name"
                    tick={{ fill: "#a1a1aa", fontSize: 12 }}
                    axisLine={{ stroke: "#3f3f46" }}
                    tickLine={{ stroke: "#3f3f46" }}
                  />
                  <YAxis
                    tickFormatter={formatInrCompact}
                    tick={{ fill: "#a1a1aa", fontSize: 11 }}
                    axisLine={{ stroke: "#3f3f46" }}
                    tickLine={{ stroke: "#3f3f46" }}
                  />
                  <Tooltip
                    content={<CostTooltip />}
                    cursor={{ fill: "rgba(255,255,255,0.04)" }}
                  />
                  <Legend wrapperStyle={{ fontSize: 12, color: "#a1a1aa" }} />
                  <Bar
                    dataKey="compute"
                    name="Compute"
                    stackId="cost"
                    fill="#38bdf8"
                    radius={[0, 0, 0, 0]}
                  />
                  <Bar
                    dataKey="storage"
                    name="Storage"
                    stackId="cost"
                    fill="#a78bfa"
                  />
                  <Bar
                    dataKey="transfer"
                    name="Transfer"
                    stackId="cost"
                    fill="#fbbf24"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </section>

      {/* Elasticity Simulator */}
      <section className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5 shadow-xl shadow-black/20 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-semibold text-zinc-50">
              <Gauge className="h-4 w-4 text-sky-400" aria-hidden="true" />
              Elasticity Simulator (Hours 0–23)
            </h2>
            <p className="mt-0.5 text-sm text-zinc-400">
              Hourly instances needed vs fixed peak capacity, with{" "}
              {activeSim.scaleUpDelayHours}-hour scale-up delay SLA breaches marked.
            </p>
          </div>

          <div className="inline-flex rounded-lg border border-zinc-800 bg-zinc-950 p-1">
            <button
              type="button"
              onClick={() => setSimMode("iaas")}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                simMode === "iaas"
                  ? "bg-sky-500/20 text-sky-300"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
              IaaS ({monthlyCosts.onDemandIaas.vmSize})
            </button>
            <button
              type="button"
              onClick={() => setSimMode("paas")}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                simMode === "paas"
                  ? "bg-sky-500/20 text-sky-300"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              PaaS ({monthlyCosts.paas.instanceCapacityRps} req/s)
            </button>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wider text-zinc-400">
                Over-provisioning Waste
              </span>
              <Gauge className="h-4 w-4 text-amber-400" aria-hidden="true" />
            </div>
            <p className="mt-2 text-3xl font-bold tabular-nums text-amber-300">
              {activeSim.overProvisioningWastePct}%
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              {activeSim.totalInstanceHoursPerDay} elastic vs{" "}
              {activeSim.peakInstances * HOURS_PER_DAY} peak inst-hrs/day
            </p>
          </div>

          <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wider text-zinc-400">
                Money Saved vs Peak
              </span>
              <TrendingDown
                className="h-4 w-4 text-emerald-400"
                aria-hidden="true"
              />
            </div>
            <p className="mt-2 text-3xl font-bold tabular-nums text-emerald-300">
              {formatInr(moneySavedVsPeak)}
              <span className="ml-1 text-sm font-normal text-zinc-400">
                /mo
              </span>
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              Auto-scaling compute vs running {activeSim.peakInstances} peak
              instance{activeSim.peakInstances > 1 ? "s" : ""} 24×30
            </p>
          </div>

          <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wider text-zinc-400">
                SLA Breach Hours
              </span>
              <AlertTriangle
                className={`h-4 w-4 ${
                  activeSim.slaBreachHours.length > 0
                    ? "text-rose-400"
                    : "text-emerald-400"
                }`}
                aria-hidden="true"
              />
            </div>
            <p
              className={`mt-2 text-3xl font-bold tabular-nums ${
                activeSim.slaBreachHours.length > 0
                  ? "text-rose-300"
                  : "text-emerald-300"
              }`}
            >
              {activeSim.slaBreachHours.length}
              <span className="ml-1 text-sm font-normal text-zinc-400">
                / 24 hrs
              </span>
            </p>
            {activeSim.slaBreachHours.length > 0 ? (
              <div className="mt-1.5 flex flex-wrap gap-1">
                {activeSim.slaBreachHours.slice(0, 6).map((b) => (
                  <span
                    key={b.hour}
                    className="rounded bg-rose-500/15 px-1.5 py-0.5 font-mono text-[10px] text-rose-300"
                  >
                    {String(b.hour).padStart(2, "0")}h (-{b.deficit})
                  </span>
                ))}
                {activeSim.slaBreachHours.length > 6 && (
                  <span className="px-1 py-0.5 text-[10px] text-zinc-400">
                    +{activeSim.slaBreachHours.length - 6} more
                  </span>
                )}
              </div>
            ) : (
              <p className="mt-1 text-xs text-zinc-500">
                No scale-up deficits detected
              </p>
            )}
          </div>
        </div>

        {/* Elasticity Chart */}
        <div className="mt-5 rounded-xl border border-zinc-800 bg-zinc-950 p-4">
          <div className="h-80 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={elasticityData}
                margin={{ top: 18, right: 18, left: 0, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                <XAxis
                  dataKey="label"
                  tick={{ fill: "#a1a1aa", fontSize: 11 }}
                  axisLine={{ stroke: "#3f3f46" }}
                  tickLine={{ stroke: "#3f3f46" }}
                />
                <YAxis
                  domain={[0, yMax]}
                  allowDecimals={false}
                  tick={{ fill: "#a1a1aa", fontSize: 11 }}
                  axisLine={{ stroke: "#3f3f46" }}
                  tickLine={{ stroke: "#3f3f46" }}
                  label={{
                    value: "Instances",
                    angle: -90,
                    position: "insideLeft",
                    fill: "#71717a",
                    fontSize: 11,
                  }}
                />
                <Tooltip content={<ElasticityTooltip />} />
                <Legend wrapperStyle={{ fontSize: 12, color: "#a1a1aa" }} />

                {activeSim.slaBreachHours.map((breach) => (
                  <ReferenceArea
                    key={`area-${breach.hour}`}
                    x1={`${String(breach.hour).padStart(2, "0")}h`}
                    x2={`${String(breach.hour).padStart(2, "0")}h`}
                    fill="#f43f5e"
                    fillOpacity={0.14}
                    stroke="#f43f5e"
                    strokeOpacity={0.35}
                    ifOverflow="extendDomain"
                  />
                ))}

                <ReferenceLine
                  y={activeSim.peakInstances}
                  stroke="#a1a1aa"
                  strokeDasharray="6 4"
                  strokeWidth={1.5}
                  label={{
                    value: `Fixed Peak (${activeSim.peakInstances})`,
                    position: "insideTopRight",
                    fill: "#d4d4d8",
                    fontSize: 11,
                  }}
                />

                <Bar
                  dataKey="needed"
                  name="Instances Needed"
                  fill="#0ea5e9"
                  fillOpacity={0.35}
                  stroke="#38bdf8"
                  strokeWidth={1}
                  radius={[4, 4, 0, 0]}
                />

                <Line
                  type="stepAfter"
                  dataKey="available"
                  name="Available (1h delay)"
                  stroke="#f59e0b"
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 5, fill: "#f59e0b" }}
                />

                {activeSim.slaBreachHours.map((breach) => (
                  <ReferenceDot
                    key={`dot-${breach.hour}`}
                    x={`${String(breach.hour).padStart(2, "0")}h`}
                    y={breach.instancesNeeded}
                    r={5}
                    fill="#f43f5e"
                    stroke="#09090b"
                    strokeWidth={1.5}
                  />
                ))}
              </ComposedChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-2 flex items-center gap-2 text-xs text-zinc-500">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-rose-500" />
            Red dots &amp; shaded columns mark hours where 1-hour scale-up delay
            causes available instances to fall below required capacity.
          </p>
        </div>
      </section>

      {/* Mixed Plan Optimizer */}
      <section className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5 shadow-xl shadow-black/20 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-semibold text-zinc-50">
              <Layers className="h-4 w-4 text-violet-400" aria-hidden="true" />
              Mixed Plan Optimizer (Reserved + On-Demand IaaS)
            </h2>
            <p className="mt-0.5 text-sm text-zinc-400">
              Evaluates 0–{elasticitySimulation.iaas.peakInstances} reserved{" "}
              <span className="capitalize">{input.vmSize}</span> VM(s) at{" "}
              {RESERVED_IAAS.discountPercent}% off ({RESERVED_IAAS.billedHoursPerMonth}{" "}
              hrs/mo), bursting above baseline at On-Demand rates.
            </p>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">
            Optimal: {mixedPlan.reservedInstances} Reserved +{" "}
            {mixedPlan.peakOnDemandInstances} Peak On-Demand
          </span>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-4">
            <span className="text-xs font-medium uppercase tracking-wider text-zinc-400">
              Best Mixed Monthly Total
            </span>
            <p className="mt-2 text-3xl font-bold tabular-nums text-zinc-50">
              {formatInr(mixedPlan.total)}
              <span className="ml-1 text-sm font-normal text-zinc-400">
                /mo
              </span>
            </p>
            <p className="mt-1 text-xs tabular-nums text-zinc-500">
              Reserved {formatInr(mixedPlan.reservedCompute)} + On-Demand{" "}
              {formatInr(mixedPlan.onDemandCompute)} + Storage/Egress{" "}
              {formatInr(mixedPlan.storage + mixedPlan.transfer)}
            </p>
          </div>

          <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-4">
            <span className="text-xs font-medium uppercase tracking-wider text-zinc-400">
              Savings vs Pure On-Demand
            </span>
            <p className="mt-2 text-3xl font-bold tabular-nums text-emerald-300">
              {formatInr(mixedPlan.savingsVsOnDemand)}
              <span className="ml-1 text-sm font-normal text-zinc-400">
                /mo
              </span>
            </p>
            <p className="mt-1 text-xs tabular-nums text-zinc-500">
              vs {formatInr(monthlyCosts.onDemandIaas.total)}/mo (0 reserved)
            </p>
          </div>

          <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-4">
            <span className="text-xs font-medium uppercase tracking-wider text-zinc-400">
              Savings vs Pure Reserved
            </span>
            <p className="mt-2 text-3xl font-bold tabular-nums text-sky-300">
              {formatInr(mixedPlan.savingsVsReserved)}
              <span className="ml-1 text-sm font-normal text-zinc-400">
                /mo
              </span>
            </p>
            <p className="mt-1 text-xs tabular-nums text-zinc-500">
              vs {formatInr(monthlyCosts.reservedIaas.total)}/mo (
              {elasticitySimulation.iaas.peakInstances} reserved)
            </p>
          </div>
        </div>

        <div className="mt-5 overflow-x-auto rounded-xl border border-zinc-800 bg-zinc-950">
          <table className="w-full min-w-[580px] text-left text-xs">
            <thead>
              <tr className="border-b border-zinc-800 uppercase tracking-wider text-zinc-400">
                <th className="px-4 py-2.5 font-medium">Reserved (r)</th>
                <th className="px-3 py-2.5 text-right font-medium">
                  Peak On-Demand
                </th>
                <th className="px-3 py-2.5 text-right font-medium">
                  Reserved Compute
                </th>
                <th className="px-3 py-2.5 text-right font-medium">
                  On-Demand Compute
                </th>
                <th className="px-4 py-2.5 text-right font-medium">
                  Monthly Total
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/80">
              {mixedPlan.candidates.map((c) => {
                const isBest = c.reservedInstances === mixedPlan.reservedInstances;
                return (
                  <tr
                    key={c.reservedInstances}
                    className={
                      isBest
                        ? "bg-emerald-500/10 text-zinc-50"
                        : "text-zinc-300 hover:bg-zinc-900/50"
                    }
                  >
                    <td className="px-4 py-2.5 font-medium tabular-nums">
                      {c.reservedInstances}
                      {isBest && (
                        <span className="ml-2 rounded-full bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-emerald-300">
                          Best
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums">
                      {c.peakOnDemandInstances}
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums">
                      {formatInr(c.reservedCompute)}
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums">
                      {formatInr(c.onDemandCompute)}
                    </td>
                    <td
                      className={`px-4 py-2.5 text-right font-semibold tabular-nums ${
                        isBest ? "text-emerald-300" : "text-zinc-100"
                      }`}
                    >
                      {formatInr(c.total)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* 36-Month Break-Even Chart */}
      <BreakEvenChart monthlyCosts={monthlyCosts} />
    </div>

    {/* Dedicated Print-to-PDF Report */}
    <article className="print-only space-y-5 bg-white text-zinc-900">
      <div className="border-b-2 border-zinc-900 pb-3">
        <div className="flex items-baseline justify-between">
          <h1 className="text-2xl font-bold">CloudWise Scenario Report</h1>
          <span className="text-xs text-zinc-500">
            ABES Cloud Rate Card (INR)
          </span>
        </div>
        <p className="mt-1 text-sm text-zinc-700">
          Scenario: <strong>{input.name}</strong>
          {savedAt
            ? ` · Saved ${new Date(savedAt).toLocaleString("en-IN")}`
            : ""}
        </p>
      </div>

      <section>
        <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-600">
          1. Workload Inputs
        </h2>
        <table className="mt-2 w-full border-collapse text-xs">
          <tbody>
            <tr className="border border-zinc-300">
              <td className="bg-zinc-100 px-3 py-1.5 font-semibold">Users</td>
              <td className="px-3 py-1.5">{input.users}</td>
              <td className="bg-zinc-100 px-3 py-1.5 font-semibold">
                VM Size
              </td>
              <td className="px-3 py-1.5 capitalize">{input.vmSize}</td>
            </tr>
            <tr className="border border-zinc-300">
              <td className="bg-zinc-100 px-3 py-1.5 font-semibold">
                Storage (GB)
              </td>
              <td className="px-3 py-1.5">{input.storageGb}</td>
              <td className="bg-zinc-100 px-3 py-1.5 font-semibold">
                Data-out (GB)
              </td>
              <td className="px-3 py-1.5">{input.dataOutGb}</td>
            </tr>
            <tr className="border border-zinc-300">
              <td className="bg-zinc-100 px-3 py-1.5 font-semibold">
                OS-level Control
              </td>
              <td className="px-3 py-1.5">
                {input.needsOsControl ? "Yes" : "No"}
              </td>
              <td className="bg-zinc-100 px-3 py-1.5 font-semibold">
                Data On Campus
              </td>
              <td className="px-3 py-1.5">
                {input.dataOnCampus ? "Yes" : "No"}
              </td>
            </tr>
            <tr className="border border-zinc-300">
              <td className="bg-zinc-100 px-3 py-1.5 font-semibold">
                Traffic Summary
              </td>
              <td colSpan={3} className="px-3 py-1.5">
                Peak {recommendation.metrics.maxTrafficRps} req/s · Avg{" "}
                {recommendation.metrics.avgTrafficRps} req/s · Peak/Avg{" "}
                {recommendation.metrics.peakToAvgRatio}x
              </td>
            </tr>
          </tbody>
        </table>
      </section>

      <section>
        <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-600">
          2. Recommendation
        </h2>
        <div className="mt-2 rounded border border-zinc-300 bg-zinc-50 p-3 text-xs">
          <p className="text-sm font-bold">
            Service Model: {recommendation.serviceModel} &nbsp;|&nbsp;
            Deployment Model: {recommendation.deploymentModel} &nbsp;|&nbsp;
            Cheapest: {recommendation.cheapestOption.label} (
            {formatInr(recommendation.cheapestOption.monthlyTotalInr)}/mo)
          </p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            {recommendation.reasons.map((reason, idx) => (
              <li key={idx}>{reason}</li>
            ))}
          </ul>
        </div>
      </section>

      <section>
        <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-600">
          3. Monthly Cost Comparison (30-day INR)
        </h2>
        <table className="mt-2 w-full border-collapse text-xs">
          <thead>
            <tr className="border border-zinc-300 bg-zinc-100">
              <th className="px-3 py-1.5 text-left">Option</th>
              <th className="px-3 py-1.5 text-right">Compute</th>
              <th className="px-3 py-1.5 text-right">Storage</th>
              <th className="px-3 py-1.5 text-right">Transfer</th>
              <th className="px-3 py-1.5 text-right">Total</th>
            </tr>
          </thead>
          <tbody>
            {OPTION_ROWS.map((row) => {
              const cost = monthlyCosts[row.key];
              const isMin = row.key === cheapestKey;
              return (
                <tr
                  key={row.key}
                  className={`border border-zinc-300 ${isMin ? "font-bold bg-zinc-50" : ""}`}
                >
                  <td className="px-3 py-1.5">
                    {row.label}
                    {isMin ? " (Cheapest)" : ""}
                  </td>
                  <td className="px-3 py-1.5 text-right">
                    {formatInr(cost.compute)}
                  </td>
                  <td className="px-3 py-1.5 text-right">
                    {formatInr(cost.storage)}
                  </td>
                  <td className="px-3 py-1.5 text-right">
                    {formatInr(cost.transfer)}
                  </td>
                  <td className="px-3 py-1.5 text-right">
                    {formatInr(cost.total)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      <section>
        <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-600">
          4. Mixed Plan Optimizer ({input.vmSize} VM)
        </h2>
        <p className="mt-1.5 text-xs">
          Optimal Mix:{" "}
          <strong>
            {mixedPlan.reservedInstances} Reserved +{" "}
            {mixedPlan.peakOnDemandInstances} Peak On-Demand
          </strong>{" "}
          — Total: <strong>{formatInr(mixedPlan.total)}/mo</strong> (Reserved:{" "}
          {formatInr(mixedPlan.reservedCompute)}, On-Demand:{" "}
          {formatInr(mixedPlan.onDemandCompute)}, Storage/Egress:{" "}
          {formatInr(mixedPlan.storage + mixedPlan.transfer)}) · Saves{" "}
          {formatInr(mixedPlan.savingsVsOnDemand)}/mo vs pure On-Demand and{" "}
          {formatInr(mixedPlan.savingsVsReserved)}/mo vs pure Reserved.
        </p>
      </section>

      <section>
        <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-600">
          5. {ON_PREM_AMORTIZATION_MONTHS}-Month Break-Even Summary
        </h2>
        <p className="mt-1.5 text-xs">
          On-Premise ({monthlyCosts.onPremise.serversNeeded} server(s)):{" "}
          {printBreakEvenOnDemand
            ? `Breaks even vs On-Demand IaaS at Month ${printBreakEvenOnDemand}`
            : `Never breaks even vs On-Demand IaaS within ${ON_PREM_AMORTIZATION_MONTHS} months`}
          {" · "}
          {printBreakEvenPaas
            ? `Breaks even vs PaaS at Month ${printBreakEvenPaas}`
            : `Never breaks even vs PaaS within ${ON_PREM_AMORTIZATION_MONTHS} months`}
          .
        </p>
      </section>

      <section>
        <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-600">
          6. Elasticity Metrics (1-Hour Scale-Up Delay)
        </h2>
        <table className="mt-2 w-full border-collapse text-xs">
          <thead>
            <tr className="border border-zinc-300 bg-zinc-100">
              <th className="px-3 py-1.5 text-left">Model</th>
              <th className="px-3 py-1.5 text-right">Peak Instances</th>
              <th className="px-3 py-1.5 text-right">Waste %</th>
              <th className="px-3 py-1.5 text-right">Saved vs Peak (/mo)</th>
              <th className="px-3 py-1.5 text-right">SLA Breach Hours</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border border-zinc-300">
              <td className="px-3 py-1.5">IaaS ({input.vmSize})</td>
              <td className="px-3 py-1.5 text-right">
                {elasticitySimulation.iaas.peakInstances}
              </td>
              <td className="px-3 py-1.5 text-right">
                {elasticitySimulation.iaas.overProvisioningWastePct}%
              </td>
              <td className="px-3 py-1.5 text-right">
                {formatInr(monthlyCosts.onDemandIaas.moneySavedVsPeak)}
              </td>
              <td className="px-3 py-1.5 text-right">
                {elasticitySimulation.iaas.slaBreachHours.length} / 24 hrs
              </td>
            </tr>
            <tr className="border border-zinc-300">
              <td className="px-3 py-1.5">PaaS</td>
              <td className="px-3 py-1.5 text-right">
                {elasticitySimulation.paas.peakInstances}
              </td>
              <td className="px-3 py-1.5 text-right">
                {elasticitySimulation.paas.overProvisioningWastePct}%
              </td>
              <td className="px-3 py-1.5 text-right">
                {formatInr(
                  Math.round(
                    (elasticitySimulation.paas.peakInstances *
                      HOURS_PER_DAY *
                      DAYS_PER_MONTH *
                      monthlyCosts.paas.hourlyRateInr -
                      elasticitySimulation.paas.totalInstanceHoursPerDay *
                        DAYS_PER_MONTH *
                        monthlyCosts.paas.hourlyRateInr) *
                      100
                  ) / 100
                )}
              </td>
              <td className="px-3 py-1.5 text-right">
                {elasticitySimulation.paas.slaBreachHours.length} / 24 hrs
              </td>
            </tr>
          </tbody>
        </table>
      </section>
    </article>
  </>
  );
}
