"use client";

import { CalendarClock, TrendingUp } from "lucide-react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceDot,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ON_PREM_AMORTIZATION_MONTHS,
  ON_PREM_SERVER,
} from "@/config/cloudwise";
import type { MonthlyCosts } from "@/lib/calculator";

interface BreakEvenChartProps {
  monthlyCosts: MonthlyCosts;
}

interface BreakEvenPoint {
  month: number;
  label: string;
  onPremise: number;
  onDemandIaas: number;
  paas: number;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function formatInr(amount: number): string {
  return `₹${amount.toLocaleString("en-IN", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })}`;
}

function formatInrCompact(amount: number): string {
  if (amount >= 100000) return `₹${(amount / 100000).toFixed(1)}L`;
  if (amount >= 1000) return `₹${(amount / 1000).toFixed(0)}k`;
  return `₹${amount}`;
}

function BreakEvenTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload?: BreakEvenPoint }>;
}) {
  if (!active || !payload?.length || !payload[0].payload) return null;
  const d = payload[0].payload;
  return (
    <div className="rounded-xl border border-zinc-700 bg-zinc-950/95 p-3 text-xs shadow-xl">
      <p className="font-semibold text-zinc-100">Month {d.month}</p>
      <div className="mt-2 space-y-1 tabular-nums">
        <div className="flex items-center justify-between gap-6">
          <span className="flex items-center gap-1.5 text-amber-300">
            <span className="h-2 w-2 rounded-full bg-amber-400" />
            On-Premise
          </span>
          <span className="text-zinc-100">{formatInr(d.onPremise)}</span>
        </div>
        <div className="flex items-center justify-between gap-6">
          <span className="flex items-center gap-1.5 text-sky-300">
            <span className="h-2 w-2 rounded-full bg-sky-400" />
            On-Demand IaaS
          </span>
          <span className="text-zinc-100">{formatInr(d.onDemandIaas)}</span>
        </div>
        <div className="flex items-center justify-between gap-6">
          <span className="flex items-center gap-1.5 text-emerald-300">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            PaaS
          </span>
          <span className="text-zinc-100">{formatInr(d.paas)}</span>
        </div>
      </div>
    </div>
  );
}

export function BreakEvenChart({ monthlyCosts }: BreakEvenChartProps) {
  const serversNeeded = monthlyCosts.onPremise.serversNeeded;
  const upfront = ON_PREM_SERVER.upfrontCostInr * serversNeeded;
  const monthlyUpkeep = ON_PREM_SERVER.monthlyPowerAndUpkeepInr * serversNeeded;

  const data: BreakEvenPoint[] = [];
  let breakEvenOnDemand: BreakEvenPoint | null = null;
  let breakEvenPaas: BreakEvenPoint | null = null;

  for (let month = 1; month <= ON_PREM_AMORTIZATION_MONTHS; month++) {
    const point: BreakEvenPoint = {
      month,
      label: `M${month}`,
      onPremise: round2(upfront + monthlyUpkeep * month),
      onDemandIaas: round2(monthlyCosts.onDemandIaas.total * month),
      paas: round2(monthlyCosts.paas.total * month),
    };
    data.push(point);

    if (!breakEvenOnDemand && point.onPremise <= point.onDemandIaas) {
      breakEvenOnDemand = point;
    }
    if (!breakEvenPaas && point.onPremise <= point.paas) {
      breakEvenPaas = point;
    }
  }

  const neverBreaksEven = !breakEvenOnDemand && !breakEvenPaas;

  return (
    <section className="break-inside-avoid rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5 shadow-xl shadow-black/20 sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-semibold text-zinc-50">
            <TrendingUp className="h-4 w-4 text-amber-400" aria-hidden="true" />
            {ON_PREM_AMORTIZATION_MONTHS}-Month Break-Even Analysis
          </h2>
          <p className="mt-0.5 text-sm text-zinc-400">
            Cumulative spend comparing On-Premise ({serversNeeded} server
            {serversNeeded > 1 ? "s" : ""}, {formatInr(upfront)} upfront +{" "}
            {formatInr(monthlyUpkeep)}/mo upkeep) vs On-Demand IaaS and PaaS.
          </p>
        </div>

        <div className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-full border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-xs font-medium text-zinc-200">
          <CalendarClock className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
          {neverBreaksEven
            ? `Never breaks even within ${ON_PREM_AMORTIZATION_MONTHS} months`
            : `Earliest break-even: Month ${Math.min(
                breakEvenOnDemand?.month ?? Infinity,
                breakEvenPaas?.month ?? Infinity
              )}`}
        </div>
      </div>

      {/* Break-even summary pills */}
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-3.5">
          <span className="text-[11px] font-medium uppercase tracking-wider text-sky-300">
            On-Premise vs On-Demand IaaS
          </span>
          <p className="mt-1 text-base font-semibold text-zinc-100">
            {breakEvenOnDemand
              ? `Breaks even at Month ${breakEvenOnDemand.month} (${formatInr(breakEvenOnDemand.onPremise)})`
              : `Never breaks even within ${ON_PREM_AMORTIZATION_MONTHS} months`}
          </p>
        </div>
        <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-3.5">
          <span className="text-[11px] font-medium uppercase tracking-wider text-emerald-300">
            On-Premise vs PaaS
          </span>
          <p className="mt-1 text-base font-semibold text-zinc-100">
            {breakEvenPaas
              ? `Breaks even at Month ${breakEvenPaas.month} (${formatInr(breakEvenPaas.onPremise)})`
              : `Never breaks even within ${ON_PREM_AMORTIZATION_MONTHS} months`}
          </p>
        </div>
      </div>

      <div className="mt-5 rounded-xl border border-zinc-800 bg-zinc-950 p-4">
        <div className="h-80 w-full min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={data}
              margin={{ top: 18, right: 18, left: 6, bottom: 4 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
              <XAxis
                dataKey="label"
                interval={2}
                tick={{ fill: "#a1a1aa", fontSize: 11 }}
                axisLine={{ stroke: "#3f3f46" }}
                tickLine={{ stroke: "#3f3f46" }}
              />
              <YAxis
                tickFormatter={formatInrCompact}
                tick={{ fill: "#a1a1aa", fontSize: 11 }}
                axisLine={{ stroke: "#3f3f46" }}
                tickLine={{ stroke: "#3f3f46" }}
              />
              <Tooltip content={<BreakEvenTooltip />} />
              <Legend wrapperStyle={{ fontSize: 12, color: "#a1a1aa" }} />

              {breakEvenOnDemand && (
                <ReferenceLine
                  x={breakEvenOnDemand.label}
                  stroke="#38bdf8"
                  strokeDasharray="4 4"
                  label={{
                    value: `IaaS BE (${breakEvenOnDemand.label})`,
                    position: "insideTopLeft",
                    fill: "#7dd3fc",
                    fontSize: 10,
                  }}
                />
              )}

              {breakEvenPaas &&
                breakEvenPaas.month !== breakEvenOnDemand?.month && (
                  <ReferenceLine
                    x={breakEvenPaas.label}
                    stroke="#34d399"
                    strokeDasharray="4 4"
                    label={{
                      value: `PaaS BE (${breakEvenPaas.label})`,
                      position: "insideTopRight",
                      fill: "#6ee7b7",
                      fontSize: 10,
                    }}
                  />
                )}

              <Line
                type="monotone"
                dataKey="onPremise"
                name="On-Premise (cumulative)"
                stroke="#f59e0b"
                strokeWidth={2.5}
                dot={false}
                activeDot={{ r: 4 }}
              />
              <Line
                type="monotone"
                dataKey="onDemandIaas"
                name="On-Demand IaaS (cumulative)"
                stroke="#38bdf8"
                strokeWidth={2.5}
                dot={false}
                activeDot={{ r: 4 }}
              />
              <Line
                type="monotone"
                dataKey="paas"
                name="PaaS (cumulative)"
                stroke="#34d399"
                strokeWidth={2.5}
                dot={false}
                activeDot={{ r: 4 }}
              />

              {breakEvenOnDemand && (
                <ReferenceDot
                  x={breakEvenOnDemand.label}
                  y={breakEvenOnDemand.onPremise}
                  r={5}
                  fill="#38bdf8"
                  stroke="#09090b"
                  strokeWidth={1.5}
                />
              )}
              {breakEvenPaas && (
                <ReferenceDot
                  x={breakEvenPaas.label}
                  y={breakEvenPaas.onPremise}
                  r={5}
                  fill="#34d399"
                  stroke="#09090b"
                  strokeWidth={1.5}
                />
              )}
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </section>
  );
}
