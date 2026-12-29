"use client";

import { useState, type FormEvent } from "react";
import {
  Activity,
  AlertCircle,
  Loader2,
  Server,
  Shield,
  Sliders,
  Sparkles,
  Terminal,
} from "lucide-react";
import { HOURS_PER_DAY, IAAS_VMS } from "@/config/cloudwise";
import type {
  ElasticitySimulationResult,
  MixedPlanResult,
  MonthlyCosts,
  VmSize,
  WorkloadInput,
} from "@/lib/calculator";
import { DEFAULT_PRESET, WORKLOAD_PRESETS } from "@/lib/presets";
import type { RecommendationResult } from "@/lib/recommender";

export interface EstimateResponse {
  recommendation: RecommendationResult;
  monthlyCosts: MonthlyCosts;
  elasticitySimulation: ElasticitySimulationResult;
  mixedPlan?: MixedPlanResult;
}

interface WorkloadFormProps {
  onResult: (result: EstimateResponse, input: WorkloadInput) => void;
  initialInput?: WorkloadInput;
  initialPresetId?: string | null;
  isBusyExternal?: boolean;
}

const VM_OPTIONS = Object.values(IAAS_VMS);

function formatHour(hour: number): string {
  return `${String(hour).padStart(2, "0")}h`;
}

export function WorkloadForm({
  onResult,
  initialInput = DEFAULT_PRESET.input,
  initialPresetId = DEFAULT_PRESET.id,
  isBusyExternal = false,
}: WorkloadFormProps) {
  const [name, setName] = useState(initialInput.name);
  const [users, setUsers] = useState(String(initialInput.users));
  const [storageGb, setStorageGb] = useState(String(initialInput.storageGb));
  const [dataOutGb, setDataOutGb] = useState(String(initialInput.dataOutGb));
  const [vmSize, setVmSize] = useState<VmSize>(initialInput.vmSize);
  const [needsOsControl, setNeedsOsControl] = useState(
    initialInput.needsOsControl
  );
  const [dataOnCampus, setDataOnCampus] = useState(initialInput.dataOnCampus);
  const [trafficCurve, setTrafficCurve] = useState<number[]>(
    () => [...initialInput.trafficCurve]
  );
  const [activePresetId, setActivePresetId] = useState<string | null>(
    initialPresetId
  );
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [errorDetails, setErrorDetails] = useState<string[]>([]);

  const maxTraffic = Math.max(1, ...trafficCurve);
  const busy = submitting || isBusyExternal;

  function applyPreset(presetId: string) {
    const preset = WORKLOAD_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setActivePresetId(preset.id);
    setName(preset.input.name);
    setUsers(String(preset.input.users));
    setStorageGb(String(preset.input.storageGb));
    setDataOutGb(String(preset.input.dataOutGb));
    setVmSize(preset.input.vmSize);
    setNeedsOsControl(preset.input.needsOsControl);
    setDataOnCampus(preset.input.dataOnCampus);
    setTrafficCurve([...preset.input.trafficCurve]);
    setErrorMessage(null);
    setErrorDetails([]);
  }

  function updateTrafficHour(hour: number, rawValue: string) {
    setActivePresetId(null);
    const parsed = rawValue === "" ? 0 : Number(rawValue);
    setTrafficCurve((prev) => {
      const next = [...prev];
      next[hour] = Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
      return next;
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setErrorMessage(null);
    setErrorDetails([]);

    const payload: WorkloadInput = {
      name: name.trim(),
      users: Number(users),
      trafficCurve: trafficCurve.slice(0, HOURS_PER_DAY),
      storageGb: Number(storageGb),
      dataOutGb: Number(dataOutGb),
      needsOsControl,
      dataOnCampus,
      vmSize,
    };

    try {
      const response = await fetch("/api/estimate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        setErrorMessage(data?.error || "Unable to calculate estimate.");
        setErrorDetails(Array.isArray(data?.details) ? data.details : []);
        return;
      }

      onResult(data as EstimateResponse, payload);
    } catch {
      setErrorMessage("Network error while contacting /api/estimate.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-6 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5 shadow-xl shadow-black/20 sm:p-6"
    >
      <div className="flex flex-col gap-3 border-b border-zinc-800 pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-semibold text-zinc-50">
            <Sliders className="h-4 w-4 text-sky-400" aria-hidden="true" />
            Workload Profile
          </h2>
          <p className="mt-0.5 text-sm text-zinc-400">
            Configure your workload or load a preset scenario template.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {WORKLOAD_PRESETS.map((preset) => {
            const isActive = activePresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset.id)}
                title={preset.description}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                  isActive
                    ? "border-sky-500/60 bg-sky-500/15 text-sky-300"
                    : "border-zinc-700 bg-zinc-950 text-zinc-300 hover:border-zinc-600 hover:bg-zinc-800"
                }`}
              >
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                {preset.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Core inputs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="sm:col-span-2 lg:col-span-1">
          <label
            htmlFor="scenario-name"
            className="block text-xs font-medium uppercase tracking-wider text-zinc-400"
          >
            Scenario Name
          </label>
          <input
            id="scenario-name"
            type="text"
            value={name}
            onChange={(e) => {
              setActivePresetId(null);
              setName(e.target.value);
            }}
            placeholder="e.g. College ERP"
            required
            className="mt-1.5 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder-zinc-500 outline-none transition-colors focus:border-sky-500 focus:ring-1 focus:ring-sky-500"
          />
        </div>

        <div>
          <label
            htmlFor="users-input"
            className="block text-xs font-medium uppercase tracking-wider text-zinc-400"
          >
            Users
          </label>
          <input
            id="users-input"
            type="number"
            min={0}
            step={1}
            value={users}
            onChange={(e) => {
              setActivePresetId(null);
              setUsers(e.target.value);
            }}
            required
            className="mt-1.5 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm tabular-nums text-zinc-100 outline-none transition-colors focus:border-sky-500 focus:ring-1 focus:ring-sky-500"
          />
        </div>

        <div>
          <label
            htmlFor="storage-input"
            className="block text-xs font-medium uppercase tracking-wider text-zinc-400"
          >
            Storage (GB)
          </label>
          <input
            id="storage-input"
            type="number"
            min={0}
            step="any"
            value={storageGb}
            onChange={(e) => {
              setActivePresetId(null);
              setStorageGb(e.target.value);
            }}
            required
            className="mt-1.5 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm tabular-nums text-zinc-100 outline-none transition-colors focus:border-sky-500 focus:ring-1 focus:ring-sky-500"
          />
        </div>

        <div>
          <label
            htmlFor="dataout-input"
            className="block text-xs font-medium uppercase tracking-wider text-zinc-400"
          >
            Data-out (GB)
          </label>
          <input
            id="dataout-input"
            type="number"
            min={0}
            step="any"
            value={dataOutGb}
            onChange={(e) => {
              setActivePresetId(null);
              setDataOutGb(e.target.value);
            }}
            required
            className="mt-1.5 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm tabular-nums text-zinc-100 outline-none transition-colors focus:border-sky-500 focus:ring-1 focus:ring-sky-500"
          />
        </div>
      </div>

      {/* VM Size + Toggles */}
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <span className="block text-xs font-medium uppercase tracking-wider text-zinc-400">
            IaaS VM Size
          </span>
          <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {VM_OPTIONS.map((vm) => {
              const selected = vmSize === vm.id;
              return (
                <button
                  key={vm.id}
                  type="button"
                  onClick={() => {
                    setActivePresetId(null);
                    setVmSize(vm.id);
                  }}
                  aria-pressed={selected}
                  className={`flex flex-col items-start rounded-xl border p-3 text-left transition-all ${
                    selected
                      ? "border-sky-500 bg-sky-500/10 ring-1 ring-sky-500/40"
                      : "border-zinc-800 bg-zinc-950 hover:border-zinc-700 hover:bg-zinc-900"
                  }`}
                >
                  <div className="flex w-full items-center justify-between">
                    <span className="flex items-center gap-1.5 text-sm font-medium capitalize text-zinc-100">
                      <Server className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
                      {vm.id}
                    </span>
                    <span className="text-xs font-semibold tabular-nums text-sky-300">
                      ₹{vm.hourlyRateInr}/hr
                    </span>
                  </div>
                  <span className="mt-1 text-xs text-zinc-400">
                    {vm.vcpu} vCPU · {vm.memoryGb} GB
                  </span>
                  <span className="mt-0.5 text-xs tabular-nums text-zinc-500">
                    Cap: {vm.capacityRps} req/s
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col justify-end gap-2.5 lg:col-span-5">
          <button
            type="button"
            role="switch"
            aria-checked={needsOsControl}
            onClick={() => {
              setActivePresetId(null);
              setNeedsOsControl((v) => !v);
            }}
            className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
              needsOsControl
                ? "border-sky-500/50 bg-sky-500/10"
                : "border-zinc-800 bg-zinc-950 hover:border-zinc-700"
            }`}
          >
            <span className="flex items-center gap-2.5">
              <Terminal
                className={`h-4 w-4 ${
                  needsOsControl ? "text-sky-400" : "text-zinc-500"
                }`}
                aria-hidden="true"
              />
              <span className="text-sm font-medium text-zinc-100">
                OS-level control needed
              </span>
            </span>
            <span
              className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                needsOsControl ? "bg-sky-500" : "bg-zinc-700"
              }`}
            >
              <span
                className={`inline-block h-3.5 w-3.5 rounded-full bg-white transition-transform ${
                  needsOsControl ? "translate-x-[18px]" : "translate-x-[3px]"
                }`}
              />
            </span>
          </button>

          <button
            type="button"
            role="switch"
            aria-checked={dataOnCampus}
            onClick={() => {
              setActivePresetId(null);
              setDataOnCampus((v) => !v);
            }}
            className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
              dataOnCampus
                ? "border-violet-500/50 bg-violet-500/10"
                : "border-zinc-800 bg-zinc-950 hover:border-zinc-700"
            }`}
          >
            <span className="flex items-center gap-2.5">
              <Shield
                className={`h-4 w-4 ${
                  dataOnCampus ? "text-violet-400" : "text-zinc-500"
                }`}
                aria-hidden="true"
              />
              <span className="text-sm font-medium text-zinc-100">
                Data must stay on campus
              </span>
            </span>
            <span
              className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                dataOnCampus ? "bg-violet-500" : "bg-zinc-700"
              }`}
            >
              <span
                className={`inline-block h-3.5 w-3.5 rounded-full bg-white transition-transform ${
                  dataOnCampus ? "translate-x-[18px]" : "translate-x-[3px]"
                }`}
              />
            </span>
          </button>
        </div>
      </div>

      {/* 24-hour Traffic Curve */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-zinc-400">
            <Activity className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
            24-Hour Traffic Curve (req/s for hours 0–23)
          </span>
          <span className="text-xs tabular-nums text-zinc-500">
            Peak: {Math.max(...trafficCurve)} req/s · Avg:{" "}
            {(
              trafficCurve.reduce((sum, v) => sum + v, 0) / HOURS_PER_DAY
            ).toFixed(1)}{" "}
            req/s
          </span>
        </div>

        <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-12">
          {trafficCurve.map((val, hour) => {
            const pct = Math.max(4, Math.round((val / maxTraffic) * 100));
            return (
              <div
                key={hour}
                className="flex flex-col rounded-lg border border-zinc-800/90 bg-zinc-950 p-1.5"
              >
                <div className="flex items-center justify-between">
                  <label
                    htmlFor={`traffic-hour-${hour}`}
                    className="font-mono text-[10px] text-zinc-400"
                  >
                    {formatHour(hour)}
                  </label>
                  <div className="h-2.5 w-6 overflow-hidden rounded-sm bg-zinc-900">
                    <div
                      className="h-full bg-sky-500/70 transition-all"
                      style={{ width: `${val === 0 ? 0 : pct}%` }}
                    />
                  </div>
                </div>
                <input
                  id={`traffic-hour-${hour}`}
                  type="number"
                  min={0}
                  step="any"
                  value={val}
                  onChange={(e) => updateTrafficHour(hour, e.target.value)}
                  className="mt-1 w-full rounded bg-zinc-900 px-1.5 py-1 font-mono text-xs tabular-nums text-zinc-100 outline-none focus:ring-1 focus:ring-sky-500"
                />
              </div>
            );
          })}
        </div>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3.5 text-sm text-rose-200"
        >
          <p className="flex items-center gap-2 font-medium">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
            {errorMessage}
          </p>
          {errorDetails.length > 0 && (
            <ul className="mt-2 list-disc space-y-0.5 pl-6 text-xs text-rose-300">
              {errorDetails.map((detail) => (
                <li key={detail}>{detail}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-800 pt-4">
        <p className="text-xs text-zinc-500">
          Evaluates all 5 hosting models and 1-hour scale-up delay elasticity via{" "}
          <code className="rounded bg-zinc-800 px-1.5 py-0.5 font-mono text-zinc-300">
            POST /api/estimate
          </code>
        </p>
        <button
          type="submit"
          disabled={busy}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-sky-500 px-5 py-2.5 text-sm font-semibold text-zinc-950 transition-colors hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          {busy ? "Simulating..." : "Estimate & Simulate"}
        </button>
      </div>
    </form>
  );
}
