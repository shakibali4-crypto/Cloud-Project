"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  ExternalLink,
  FolderOpen,
  GitCompareArrows,
  Loader2,
  Plus,
  Trash2,
} from "lucide-react";
import type { SavedScenarioSummary } from "@/lib/db";

function formatInr(amount: number): string {
  return `₹${amount.toLocaleString("en-IN", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
}

export function ScenariosList() {
  const [scenarios, setScenarios] = useState<SavedScenarioSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const response = await fetch("/api/scenarios", { cache: "no-store" });
        const data = await response.json();
        if (!response.ok) {
          if (active) setError(data?.error || "Failed to load saved scenarios.");
          return;
        }
        if (active) {
          setScenarios(Array.isArray(data.scenarios) ? data.scenarios : []);
        }
      } catch {
        if (active) setError("Network error while fetching saved scenarios.");
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  async function handleDelete(id: string) {
    if (deletingId) return;
    setDeletingId(id);
    setError(null);
    try {
      const response = await fetch(`/api/scenarios/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        setError(data?.error || "Failed to delete scenario.");
        return;
      }
      setScenarios((prev) => prev.filter((item) => item.id !== id));
    } catch {
      setError("Network error while deleting scenario.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-zinc-50 sm:text-4xl">
            Saved Scenarios
          </h1>
          <p className="mt-2 text-sm text-zinc-400">
            Persistent workload snapshots stored in Neon Postgres, ordered newest
            first.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link
            href="/compare"
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-2 text-sm font-medium text-zinc-200 transition-colors hover:border-sky-500/60 hover:text-sky-300"
          >
            <GitCompareArrows className="h-4 w-4" aria-hidden="true" />
            Compare Scenarios
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-4 py-2 text-sm font-semibold text-zinc-950 transition-colors hover:bg-sky-400"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            New Estimate
          </Link>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-200"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center gap-2 rounded-2xl border border-zinc-800 bg-zinc-900/60 py-20 text-sm text-zinc-400">
          <Loader2 className="h-4 w-4 animate-spin text-sky-400" aria-hidden="true" />
          Loading saved scenarios...
        </div>
      ) : scenarios.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/40 px-6 py-16 text-center">
          <FolderOpen className="mx-auto h-10 w-10 text-zinc-600" aria-hidden="true" />
          <h2 className="mt-4 text-lg font-semibold text-zinc-200">
            No saved scenarios yet
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-zinc-400">
            Run an estimate on the home page and click{" "}
            <span className="font-medium text-zinc-200">
              Save &amp; Share Scenario
            </span>{" "}
            to store it here with a shareable link.
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-4 py-2 text-sm font-semibold text-zinc-950 transition-colors hover:bg-sky-400"
          >
            Go to Estimator
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-zinc-800 bg-zinc-900/70">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead>
              <tr className="border-b border-zinc-800 text-xs uppercase tracking-wider text-zinc-400">
                <th className="px-5 py-3.5 font-medium">Scenario</th>
                <th className="px-4 py-3.5 font-medium">Recommended</th>
                <th className="px-4 py-3.5 text-right font-medium">
                  Cheapest / mo
                </th>
                <th className="px-4 py-3.5 font-medium">Saved</th>
                <th className="px-5 py-3.5 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/80">
              {scenarios.map((scenario) => (
                <tr
                  key={scenario.id}
                  className="transition-colors hover:bg-zinc-950/60"
                >
                  <td className="px-5 py-4">
                    <Link
                      href={`/scenario/${encodeURIComponent(scenario.id)}`}
                      className="font-semibold text-zinc-100 transition-colors hover:text-sky-400"
                    >
                      {scenario.name}
                    </Link>
                    <p className="mt-0.5 font-mono text-[11px] text-zinc-500">
                      {scenario.id}
                    </p>
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex flex-wrap gap-1.5">
                      <span className="rounded-full border border-sky-500/30 bg-sky-500/10 px-2.5 py-0.5 text-xs font-medium text-sky-300">
                        {scenario.serviceModel}
                      </span>
                      <span className="rounded-full border border-violet-500/30 bg-violet-500/10 px-2.5 py-0.5 text-xs font-medium text-violet-300">
                        {scenario.deploymentModel}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-4 text-right tabular-nums">
                    <span className="font-semibold text-emerald-300">
                      {formatInr(scenario.cheapestTotalInr)}
                    </span>
                    {scenario.cheapestLabel && (
                      <span className="block text-[11px] text-zinc-500">
                        {scenario.cheapestLabel}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-4 text-xs text-zinc-400">
                    {new Date(scenario.createdAt).toLocaleString("en-IN", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex items-center justify-end gap-2">
                      <Link
                        href={`/scenario/${encodeURIComponent(scenario.id)}`}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:border-sky-500/60 hover:text-sky-300"
                      >
                        Open
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleDelete(scenario.id)}
                        disabled={deletingId === scenario.id}
                        aria-label={`Delete ${scenario.name}`}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs font-medium text-rose-300 transition-colors hover:border-rose-500/50 hover:bg-rose-500/10 disabled:opacity-50"
                      >
                        {deletingId === scenario.id ? (
                          <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                        ) : (
                          <Trash2 className="h-3 w-3" aria-hidden="true" />
                        )}
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
