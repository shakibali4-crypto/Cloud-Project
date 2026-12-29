"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertCircle,
  ArrowLeftRight,
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  Gauge,
  GitCompareArrows,
  IndianRupee,
  Loader2,
  Server,
  Shield,
  Terminal,
  XCircle,
} from "lucide-react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { DAYS_PER_MONTH, HOURS_PER_DAY } from "@/config/cloudwise";
import type { CostOptionKey } from "@/lib/calculator";
import type { SavedScenarioRecord, SavedScenarioSummary } from "@/lib/db";

const OPTION_ROWS: Array<{ key: CostOptionKey; label: string }> = [
  { key: "onDemandIaas", label: "On-Demand IaaS" },
  { key: "reservedIaas", label: "Reserved IaaS" },
  { key: "paas", label: "PaaS" },
  { key: "saas", label: "SaaS" },
  { key: "onPremise", label: "On-Premise" },
];

function formatInr(amount: number): string {
  return `₹${amount.toLocaleString("en-IN", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
}

function formatSignedInr(diff: number): string {
  if (Math.abs(diff) < 0.005) return "₹0";
  const sign = diff > 0 ? "+" : "-";
  return `${sign}${formatInr(Math.abs(diff))}`;
}

function formatPctDiff(base: number, target: number): string {
  if (base === 0) {
    return target === 0 ? "0%" : "—";
  }
  const pct = ((target - base) / base) * 100;
  if (Math.abs(pct) < 0.05) return "0%";
  const sign = pct > 0 ? "+" : "";
  return `${sign}${pct.toFixed(1)}%`;
}

function paasSavingsVsPeak(record: SavedScenarioRecord): number {
  const paasSim = record.result.elasticitySimulation.paas;
  const hourlyRate = record.result.monthlyCosts.paas.hourlyRateInr;
  const peak = paasSim.peakInstances * HOURS_PER_DAY * DAYS_PER_MONTH * hourlyRate;
  const elastic = paasSim.totalInstanceHoursPerDay * DAYS_PER_MONTH * hourlyRate;
  return Math.round((peak - elastic) * 100) / 100;
}

interface TrafficDatum {
  label: string;
  trafficA: number;
  trafficB: number;
}

function TrafficTooltip({
  active,
  payload,
  labelA,
  labelB,
}: {
  active?: boolean;
  payload?: Array<{ payload?: TrafficDatum }>;
  labelA: string;
  labelB: string;
}) {
  if (!active || !payload?.length || !payload[0].payload) return null;
  const d = payload[0].payload;
  const diff = d.trafficB - d.trafficA;
  return (
    <div className="rounded-xl border border-zinc-700 bg-zinc-950/95 p-3 text-xs shadow-xl">
      <p className="font-semibold text-zinc-100">Hour {d.label}</p>
      <div className="mt-2 space-y-1 tabular-nums">
        <div className="flex items-center justify-between gap-6">
          <span className="flex items-center gap-1.5 text-sky-300">
            <span className="h-2 w-2 rounded-full bg-sky-400" />
            A: {labelA}
          </span>
          <span className="text-zinc-100">{d.trafficA} req/s</span>
        </div>
        <div className="flex items-center justify-between gap-6">
          <span className="flex items-center gap-1.5 text-violet-300">
            <span className="h-2 w-2 rounded-full bg-violet-400" />
            B: {labelB}
          </span>
          <span className="text-zinc-100">{d.trafficB} req/s</span>
        </div>
        <div className="flex justify-between gap-6 border-t border-zinc-800 pt-1 text-zinc-400">
          <span>Delta (B − A)</span>
          <span
            className={
              diff > 0
                ? "text-rose-300"
                : diff < 0
                  ? "text-emerald-300"
                  : "text-zinc-300"
            }
          >
            {diff > 0 ? `+${diff}` : diff} req/s
          </span>
        </div>
      </div>
    </div>
  );
}

function BooleanPill({ value }: { value: boolean }) {
  return value ? (
    <span className="inline-flex items-center gap-1 rounded-full border border-sky-500/30 bg-sky-500/10 px-2 py-0.5 text-xs font-medium text-sky-300">
      <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
      Yes
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 rounded-full border border-zinc-700 bg-zinc-900 px-2 py-0.5 text-xs font-medium text-zinc-400">
      <XCircle className="h-3 w-3" aria-hidden="true" />
      No
    </span>
  );
}

export function CompareView() {
  const [scenarios, setScenarios] = useState<SavedScenarioSummary[]>([]);
  const [listLoading, setListLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);

  const [selectedA, setSelectedA] = useState<string>("");
  const [selectedB, setSelectedB] = useState<string>("");

  const [detailsCache, setDetailsCache] = useState<
    Record<string, SavedScenarioRecord>
  >({});
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function loadList() {
      try {
        const response = await fetch("/api/scenarios", { cache: "no-store" });
        const data = await response.json();
        if (!response.ok) {
          if (active) setListError(data?.error || "Failed to load scenarios.");
          return;
        }
        const items: SavedScenarioSummary[] = Array.isArray(data.scenarios)
          ? data.scenarios
          : [];
        if (active) {
          setScenarios(items);
          if (items.length >= 2) {
            setSelectedA(items[0].id);
            setSelectedB(items[1].id);
          } else if (items.length === 1) {
            setSelectedA(items[0].id);
          }
        }
      } catch {
        if (active) setListError("Network error while loading scenarios.");
      } finally {
        if (active) setListLoading(false);
      }
    }
    loadList();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedA || !selectedB) return;

    const missingIds = [selectedA, selectedB].filter(
      (id, idx, arr) => arr.indexOf(id) === idx && !detailsCache[id]
    );
    if (missingIds.length === 0) return;

    let active = true;
    async function fetchDetails() {
      setDetailLoading(true);
      setDetailError(null);
      try {
        const fetchedEntries: Array<[string, SavedScenarioRecord]> = [];
        for (const id of missingIds) {
          const response = await fetch(
            `/api/scenarios/${encodeURIComponent(id)}`,
            { cache: "no-store" }
          );
          const data = await response.json();
          if (!response.ok) {
            throw new Error(data?.error || `Failed to load scenario "${id}".`);
          }
          fetchedEntries.push([id, data as SavedScenarioRecord]);
        }
        if (active) {
          setDetailsCache((prev) => {
            const next = { ...prev };
            for (const [id, record] of fetchedEntries) {
              next[id] = record;
            }
            return next;
          });
        }
      } catch (err) {
        if (active) {
          setDetailError(
            err instanceof Error
              ? err.message
              : "Network error while loading scenario details."
          );
        }
      } finally {
        if (active) setDetailLoading(false);
      }
    }

    fetchDetails();
    return () => {
      active = false;
    };
  }, [selectedA, selectedB, detailsCache]);

  function handleSwap() {
    setSelectedA(selectedB);
    setSelectedB(selectedA);
  }

  const recordA = selectedA ? detailsCache[selectedA] ?? null : null;
  const recordB = selectedB ? detailsCache[selectedB] ?? null : null;
  const bothReady = Boolean(recordA && recordB);

  const trafficData: TrafficDatum[] = bothReady
    ? Array.from({ length: HOURS_PER_DAY }, (_, hour) => ({
        label: `${String(hour).padStart(2, "0")}h`,
        trafficA: recordA!.workload.trafficCurve[hour] ?? 0,
        trafficB: recordB!.workload.trafficCurve[hour] ?? 0,
      }))
    : [];

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2.5 text-3xl font-semibold tracking-tight text-zinc-50 sm:text-4xl">
            <GitCompareArrows
              className="h-7 w-7 text-sky-400"
              aria-hidden="true"
            />
            Side-by-Side Comparison
          </h1>
          <p className="mt-2 text-sm text-zinc-400">
            Compare any two saved scenarios across workload specs, monthly costs,
            elasticity metrics, and 24-hour traffic curves.
          </p>
        </div>

        <Link
          href="/scenarios"
          className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-2 text-sm font-medium text-zinc-200 transition-colors hover:border-sky-500/60 hover:text-sky-300"
        >
          Manage Scenarios
        </Link>
      </header>

      {listError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-200"
        >
          <AlertCircle
            className="mt-0.5 h-4 w-4 shrink-0 text-rose-400"
            aria-hidden="true"
          />
          <span>{listError}</span>
        </div>
      )}

      {listLoading ? (
        <div className="flex items-center justify-center gap-2 rounded-2xl border border-zinc-800 bg-zinc-900/60 py-20 text-sm text-zinc-400">
          <Loader2
            className="h-4 w-4 animate-spin text-sky-400"
            aria-hidden="true"
          />
          Loading saved scenarios...
        </div>
      ) : scenarios.length < 2 ? (
        <section className="rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/40 px-6 py-16 text-center">
          <GitCompareArrows
            className="mx-auto h-10 w-10 text-zinc-600"
            aria-hidden="true"
          />
          <h2 className="mt-4 text-lg font-semibold text-zinc-100">
            At least 2 saved scenarios are needed to compare
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-zinc-400">
            You currently have{" "}
            <span className="font-semibold text-zinc-200">
              {scenarios.length}
            </span>{" "}
            saved scenario{scenarios.length === 1 ? "" : "s"}. Run estimates on
            the home page and save them to unlock side-by-side comparison.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-4 py-2 text-sm font-semibold text-zinc-950 transition-colors hover:bg-sky-400"
            >
              Go to Estimator
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            {scenarios.length === 1 && (
              <Link
                href={`/scenario/${encodeURIComponent(scenarios[0].id)}`}
                className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-2 text-sm font-medium text-zinc-200 transition-colors hover:border-zinc-500"
              >
                View {scenarios[0].name}
              </Link>
            )}
          </div>
        </section>
      ) : (
        <>
          {/* Scenario Selectors */}
          <section className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5 shadow-xl shadow-black/20">
            <div className="grid gap-4 md:grid-cols-[1fr_auto_1fr] md:items-end">
              <div>
                <label
                  htmlFor="scenario-a"
                  className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-sky-300"
                >
                  <span className="h-2.5 w-2.5 rounded-full bg-sky-400" />
                  Scenario A (Baseline)
                </label>
                <select
                  id="scenario-a"
                  value={selectedA}
                  onChange={(e) => setSelectedA(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm text-zinc-100 outline-none transition-colors focus:border-sky-500 focus:ring-1 focus:ring-sky-500"
                >
                  <option value="">Select Scenario A…</option>
                  {scenarios.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.serviceModel} / {s.deploymentModel} —{" "}
                      {formatInr(s.cheapestTotalInr)}/mo)
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={handleSwap}
                disabled={!selectedA && !selectedB}
                title="Swap Scenario A and Scenario B"
                className="inline-flex h-10 items-center justify-center gap-1.5 self-end rounded-xl border border-zinc-700 bg-zinc-950 px-3 text-xs font-medium text-zinc-300 transition-colors hover:border-sky-500/60 hover:text-sky-300 disabled:opacity-40"
              >
                <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
                <span className="md:hidden">Swap</span>
              </button>

              <div>
                <label
                  htmlFor="scenario-b"
                  className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-violet-300"
                >
                  <span className="h-2.5 w-2.5 rounded-full bg-violet-400" />
                  Scenario B (Comparison)
                </label>
                <select
                  id="scenario-b"
                  value={selectedB}
                  onChange={(e) => setSelectedB(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm text-zinc-100 outline-none transition-colors focus:border-violet-500 focus:ring-1 focus:ring-violet-500"
                >
                  <option value="">Select Scenario B…</option>
                  {scenarios.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.serviceModel} / {s.deploymentModel} —{" "}
                      {formatInr(s.cheapestTotalInr)}/mo)
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {selectedA && selectedB && selectedA === selectedB && (
              <p className="mt-3 text-xs text-amber-300">
                Both selectors point to the same scenario. Choose a different
                scenario to inspect cost and traffic differences.
              </p>
            )}
          </section>

          {detailError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-200"
            >
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0 text-rose-400"
                aria-hidden="true"
              />
              <span>{detailError}</span>
            </div>
          )}

          {detailLoading && !bothReady ? (
            <div className="flex items-center justify-center gap-2 rounded-2xl border border-zinc-800 bg-zinc-900/60 py-16 text-sm text-zinc-400">
              <Loader2
                className="h-4 w-4 animate-spin text-sky-400"
                aria-hidden="true"
              />
              Loading scenario details...
            </div>
          ) : !bothReady ? (
            <div className="rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/40 py-14 text-center text-sm text-zinc-400">
              Select both Scenario A and Scenario B above to display the full
              comparison.
            </div>
          ) : (
            <div className="space-y-6">
              {/* Recommended Models Side-by-Side */}
              <section className="grid gap-4 md:grid-cols-2">
                {[
                  {
                    tag: "Scenario A",
                    record: recordA!,
                    accentBorder: "border-sky-500/30",
                    accentText: "text-sky-300",
                    dot: "bg-sky-400",
                  },
                  {
                    tag: "Scenario B",
                    record: recordB!,
                    accentBorder: "border-violet-500/30",
                    accentText: "text-violet-300",
                    dot: "bg-violet-400",
                  },
                ].map(({ tag, record, accentBorder, accentText, dot }) => (
                  <article
                    key={tag}
                    className={`rounded-2xl border ${accentBorder} bg-zinc-900/70 p-5`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span
                          className={`inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider ${accentText}`}
                        >
                          <span className={`h-2 w-2 rounded-full ${dot}`} />
                          {tag}
                        </span>
                        <h2 className="mt-1 text-xl font-semibold text-zinc-50">
                          {record.name}
                        </h2>
                      </div>
                      <Link
                        href={`/scenario/${encodeURIComponent(record.id)}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1 text-xs font-medium text-zinc-300 transition-colors hover:border-zinc-500 hover:text-zinc-100"
                      >
                        Open
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </Link>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2.5">
                      <div className="rounded-xl border border-sky-500/30 bg-sky-500/10 px-3.5 py-2">
                        <span className="block text-[10px] uppercase tracking-wider text-sky-300/80">
                          Service Model
                        </span>
                        <span className="text-lg font-bold text-sky-200">
                          {record.result.recommendation.serviceModel}
                        </span>
                      </div>
                      <div className="rounded-xl border border-violet-500/30 bg-violet-500/10 px-3.5 py-2">
                        <span className="block text-[10px] uppercase tracking-wider text-violet-300/80">
                          Deployment Model
                        </span>
                        <span className="text-lg font-bold text-violet-200">
                          {record.result.recommendation.deploymentModel}
                        </span>
                      </div>
                      <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2">
                        <span className="block text-[10px] uppercase tracking-wider text-emerald-300/80">
                          Cheapest Option
                        </span>
                        <span className="text-lg font-bold tabular-nums text-emerald-200">
                          {formatInr(
                            record.result.recommendation.cheapestOption
                              .monthlyTotalInr
                          )}
                          <span className="ml-1 text-[11px] font-normal text-emerald-300/80">
                            /mo
                          </span>
                        </span>
                      </div>
                    </div>
                  </article>
                ))}
              </section>

              {/* Workload Summary */}
              <section className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5 sm:p-6">
                <h2 className="flex items-center gap-2 text-lg font-semibold text-zinc-50">
                  <Server className="h-4 w-4 text-sky-400" aria-hidden="true" />
                  Workload Summary
                </h2>
                <div className="mt-4 overflow-x-auto rounded-xl border border-zinc-800 bg-zinc-950">
                  <table className="w-full min-w-[520px] text-left text-sm">
                    <thead>
                      <tr className="border-b border-zinc-800 text-xs uppercase tracking-wider text-zinc-400">
                        <th className="px-4 py-3 font-medium">Attribute</th>
                        <th className="px-4 py-3 text-right font-medium text-sky-300">
                          A: {recordA!.name}
                        </th>
                        <th className="px-4 py-3 text-right font-medium text-violet-300">
                          B: {recordB!.name}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-800/80">
                      <tr>
                        <td className="px-4 py-3 text-zinc-300">Users</td>
                        <td className="px-4 py-3 text-right tabular-nums text-zinc-100">
                          {recordA!.workload.users.toLocaleString("en-IN")}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums text-zinc-100">
                          {recordB!.workload.users.toLocaleString("en-IN")}
                        </td>
                      </tr>
                      <tr>
                        <td className="px-4 py-3 text-zinc-300">
                          Peak Traffic (req/s)
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums text-zinc-100">
                          {recordA!.result.recommendation.metrics.maxTrafficRps}{" "}
                          req/s
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums text-zinc-100">
                          {recordB!.result.recommendation.metrics.maxTrafficRps}{" "}
                          req/s
                        </td>
                      </tr>
                      <tr>
                        <td className="px-4 py-3 text-zinc-300">
                          Average Traffic (req/s)
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums text-zinc-100">
                          {recordA!.result.recommendation.metrics.avgTrafficRps}{" "}
                          req/s (
                          {
                            recordA!.result.recommendation.metrics
                              .peakToAvgRatio
                          }
                          x peak/avg)
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums text-zinc-100">
                          {recordB!.result.recommendation.metrics.avgTrafficRps}{" "}
                          req/s (
                          {
                            recordB!.result.recommendation.metrics
                              .peakToAvgRatio
                          }
                          x peak/avg)
                        </td>
                      </tr>
                      <tr>
                        <td className="px-4 py-3 text-zinc-300">
                          Storage (GB)
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums text-zinc-100">
                          {recordA!.workload.storageGb.toLocaleString("en-IN")}{" "}
                          GB
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums text-zinc-100">
                          {recordB!.workload.storageGb.toLocaleString("en-IN")}{" "}
                          GB
                        </td>
                      </tr>
                      <tr>
                        <td className="px-4 py-3 text-zinc-300">
                          Data-out / Egress (GB)
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums text-zinc-100">
                          {recordA!.workload.dataOutGb.toLocaleString("en-IN")}{" "}
                          GB
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums text-zinc-100">
                          {recordB!.workload.dataOutGb.toLocaleString("en-IN")}{" "}
                          GB
                        </td>
                      </tr>
                      <tr>
                        <td className="px-4 py-3 text-zinc-300">VM Size</td>
                        <td className="px-4 py-3 text-right capitalize text-zinc-100">
                          {recordA!.workload.vmSize}
                        </td>
                        <td className="px-4 py-3 text-right capitalize text-zinc-100">
                          {recordB!.workload.vmSize}
                        </td>
                      </tr>
                      <tr>
                        <td className="px-4 py-3 text-zinc-300">
                          <span className="inline-flex items-center gap-1.5">
                            <Terminal
                              className="h-3.5 w-3.5 text-zinc-500"
                              aria-hidden="true"
                            />
                            OS-level Control
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <BooleanPill
                            value={recordA!.workload.needsOsControl}
                          />
                        </td>
                        <td className="px-4 py-3 text-right">
                          <BooleanPill
                            value={recordB!.workload.needsOsControl}
                          />
                        </td>
                      </tr>
                      <tr>
                        <td className="px-4 py-3 text-zinc-300">
                          <span className="inline-flex items-center gap-1.5">
                            <Shield
                              className="h-3.5 w-3.5 text-zinc-500"
                              aria-hidden="true"
                            />
                            Data On Campus
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <BooleanPill value={recordA!.workload.dataOnCampus} />
                        </td>
                        <td className="px-4 py-3 text-right">
                          <BooleanPill value={recordB!.workload.dataOnCampus} />
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </section>

              {/* Monthly Cost Comparison Table */}
              <section className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5 sm:p-6">
                <h2 className="flex items-center gap-2 text-lg font-semibold text-zinc-50">
                  <IndianRupee
                    className="h-4 w-4 text-emerald-400"
                    aria-hidden="true"
                  />
                  Monthly Cost Comparison (30-day total in ₹)
                </h2>
                <p className="mt-1 text-sm text-zinc-400">
                  Positive deltas indicate Scenario B costs more than Scenario A;
                  negative deltas indicate savings.
                </p>

                <div className="mt-4 overflow-x-auto rounded-xl border border-zinc-800 bg-zinc-950">
                  <table className="w-full min-w-[640px] text-left text-sm">
                    <thead>
                      <tr className="border-b border-zinc-800 text-xs uppercase tracking-wider text-zinc-400">
                        <th className="px-4 py-3 font-medium">Option</th>
                        <th className="px-4 py-3 text-right font-medium text-sky-300">
                          Scenario A
                        </th>
                        <th className="px-4 py-3 text-right font-medium text-violet-300">
                          Scenario B
                        </th>
                        <th className="px-4 py-3 text-right font-medium">
                          ₹ Difference (B − A)
                        </th>
                        <th className="px-4 py-3 text-right font-medium">
                          % Difference
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-800/80">
                      {OPTION_ROWS.map((row) => {
                        const costA = recordA!.result.monthlyCosts[row.key].total;
                        const costB = recordB!.result.monthlyCosts[row.key].total;
                        const diff = Math.round((costB - costA) * 100) / 100;
                        const isCheapestA =
                          recordA!.result.recommendation.cheapestOption.key ===
                          row.key;
                        const isCheapestB =
                          recordB!.result.recommendation.cheapestOption.key ===
                          row.key;

                        const diffColor =
                          diff > 0
                            ? "text-rose-300"
                            : diff < 0
                              ? "text-emerald-300"
                              : "text-zinc-400";

                        return (
                          <tr
                            key={row.key}
                            className="transition-colors hover:bg-zinc-900/50"
                          >
                            <td className="px-4 py-3 font-medium text-zinc-100">
                              {row.label}
                            </td>
                            <td className="px-4 py-3 text-right tabular-nums text-zinc-200">
                              <span>{formatInr(costA)}</span>
                              {isCheapestA && (
                                <span className="ml-2 rounded-full bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                                  Min
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-3 text-right tabular-nums text-zinc-200">
                              <span>{formatInr(costB)}</span>
                              {isCheapestB && (
                                <span className="ml-2 rounded-full bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                                  Min
                                </span>
                              )}
                            </td>
                            <td
                              className={`px-4 py-3 text-right font-semibold tabular-nums ${diffColor}`}
                            >
                              {formatSignedInr(diff)}
                            </td>
                            <td
                              className={`px-4 py-3 text-right font-medium tabular-nums ${diffColor}`}
                            >
                              {formatPctDiff(costA, costB)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* Elasticity Metrics Comparison */}
              <section className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5 sm:p-6">
                <h2 className="flex items-center gap-2 text-lg font-semibold text-zinc-50">
                  <Gauge className="h-4 w-4 text-sky-400" aria-hidden="true" />
                  Elasticity Metrics Comparison
                </h2>

                <div className="mt-4 overflow-x-auto rounded-xl border border-zinc-800 bg-zinc-950">
                  <table className="w-full min-w-[560px] text-left text-sm">
                    <thead>
                      <tr className="border-b border-zinc-800 text-xs uppercase tracking-wider text-zinc-400">
                        <th className="px-4 py-3 font-medium">Metric</th>
                        <th className="px-4 py-3 text-right font-medium text-sky-300">
                          Scenario A
                        </th>
                        <th className="px-4 py-3 text-right font-medium text-violet-300">
                          Scenario B
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-800/80">
                      <tr>
                        <td className="px-4 py-3 text-zinc-300">
                          IaaS Over-provisioning Waste
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums text-amber-300">
                          {
                            recordA!.result.elasticitySimulation.iaas
                              .overProvisioningWastePct
                          }
                          %
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums text-amber-300">
                          {
                            recordB!.result.elasticitySimulation.iaas
                              .overProvisioningWastePct
                          }
                          %
                        </td>
                      </tr>
                      <tr>
                        <td className="px-4 py-3 text-zinc-300">
                          IaaS Money Saved vs Peak (/mo)
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums text-emerald-300">
                          {formatInr(
                            recordA!.result.monthlyCosts.onDemandIaas
                              .moneySavedVsPeak
                          )}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums text-emerald-300">
                          {formatInr(
                            recordB!.result.monthlyCosts.onDemandIaas
                              .moneySavedVsPeak
                          )}
                        </td>
                      </tr>
                      <tr>
                        <td className="px-4 py-3 text-zinc-300">
                          IaaS SLA Breach Hours (1h delay)
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums text-rose-300">
                          {
                            recordA!.result.elasticitySimulation.iaas
                              .slaBreachHours.length
                          }{" "}
                          / 24 hrs
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums text-rose-300">
                          {
                            recordB!.result.elasticitySimulation.iaas
                              .slaBreachHours.length
                          }{" "}
                          / 24 hrs
                        </td>
                      </tr>
                      <tr>
                        <td className="px-4 py-3 text-zinc-300">
                          PaaS Over-provisioning Waste
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums text-amber-300">
                          {
                            recordA!.result.elasticitySimulation.paas
                              .overProvisioningWastePct
                          }
                          %
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums text-amber-300">
                          {
                            recordB!.result.elasticitySimulation.paas
                              .overProvisioningWastePct
                          }
                          %
                        </td>
                      </tr>
                      <tr>
                        <td className="px-4 py-3 text-zinc-300">
                          PaaS Money Saved vs Peak (/mo)
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums text-emerald-300">
                          {formatInr(paasSavingsVsPeak(recordA!))}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums text-emerald-300">
                          {formatInr(paasSavingsVsPeak(recordB!))}
                        </td>
                      </tr>
                      <tr>
                        <td className="px-4 py-3 text-zinc-300">
                          PaaS SLA Breach Hours (1h delay)
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums text-rose-300">
                          {
                            recordA!.result.elasticitySimulation.paas
                              .slaBreachHours.length
                          }{" "}
                          / 24 hrs
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums text-rose-300">
                          {
                            recordB!.result.elasticitySimulation.paas
                              .slaBreachHours.length
                          }{" "}
                          / 24 hrs
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </section>

              {/* Overlaid 24-Hour Traffic Curve Chart */}
              <section className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5 sm:p-6">
                <h2 className="flex items-center gap-2 text-lg font-semibold text-zinc-50">
                  <Activity
                    className="h-4 w-4 text-sky-400"
                    aria-hidden="true"
                  />
                  24-Hour Traffic Curve Overlay (Hours 0–23)
                </h2>
                <p className="mt-1 text-sm text-zinc-400">
                  Hourly demand in req/s for{" "}
                  <span className="text-sky-300">{recordA!.name}</span> vs{" "}
                  <span className="text-violet-300">{recordB!.name}</span>.
                </p>

                <div className="mt-5 rounded-xl border border-zinc-800 bg-zinc-950 p-4">
                  <div className="h-80 w-full min-w-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart
                        data={trafficData}
                        margin={{ top: 14, right: 18, left: 4, bottom: 4 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                        <XAxis
                          dataKey="label"
                          tick={{ fill: "#a1a1aa", fontSize: 11 }}
                          axisLine={{ stroke: "#3f3f46" }}
                          tickLine={{ stroke: "#3f3f46" }}
                        />
                        <YAxis
                          tick={{ fill: "#a1a1aa", fontSize: 11 }}
                          axisLine={{ stroke: "#3f3f46" }}
                          tickLine={{ stroke: "#3f3f46" }}
                          label={{
                            value: "req/s",
                            angle: -90,
                            position: "insideLeft",
                            fill: "#71717a",
                            fontSize: 11,
                          }}
                        />
                        <Tooltip
                          content={
                            <TrafficTooltip
                              labelA={recordA!.name}
                              labelB={recordB!.name}
                            />
                          }
                        />
                        <Legend wrapperStyle={{ fontSize: 12, color: "#a1a1aa" }} />
                        <Line
                          type="monotone"
                          dataKey="trafficA"
                          name={`A: ${recordA!.name}`}
                          stroke="#38bdf8"
                          strokeWidth={2.5}
                          dot={{ r: 2.5, fill: "#38bdf8" }}
                          activeDot={{ r: 5 }}
                        />
                        <Line
                          type="monotone"
                          dataKey="trafficB"
                          name={`B: ${recordB!.name}`}
                          stroke="#a78bfa"
                          strokeWidth={2.5}
                          dot={{ r: 2.5, fill: "#a78bfa" }}
                          activeDot={{ r: 5 }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </section>
            </div>
          )}
        </>
      )}
    </div>
  );
}
