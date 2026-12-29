"use client";

import { useState } from "react";
import Link from "next/link";
import { Copy } from "lucide-react";
import {
  WorkloadForm,
  type EstimateResponse,
} from "@/components/WorkloadForm";
import { ResultsDashboard } from "@/components/ResultsDashboard";
import type { WorkloadInput } from "@/lib/calculator";

interface CloudWiseAppProps {
  initialInput?: WorkloadInput;
  initialPresetId?: string | null;
  clonedFromId?: string | null;
}

export function CloudWiseApp({
  initialInput,
  initialPresetId,
  clonedFromId,
}: CloudWiseAppProps) {
  const [result, setResult] = useState<EstimateResponse | null>(null);
  const [lastInput, setLastInput] = useState<WorkloadInput | null>(null);

  function handleResult(nextResult: EstimateResponse, nextInput: WorkloadInput) {
    setResult(nextResult);
    setLastInput(nextInput);
  }

  return (
    <div className="space-y-8">
      {clonedFromId && initialInput && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sky-500/30 bg-sky-500/10 px-4 py-3 text-sm text-sky-200">
          <p className="flex items-center gap-2">
            <Copy className="h-4 w-4 text-sky-400" aria-hidden="true" />
            Cloned <span className="font-semibold">{initialInput.name}</span>{" "}
            from saved scenario{" "}
            <code className="rounded bg-zinc-950/60 px-1.5 py-0.5 font-mono text-xs text-sky-300">
              {clonedFromId}
            </code>
            . Edit freely and click Estimate &amp; Simulate.
          </p>
          <Link
            href={`/scenario/${encodeURIComponent(clonedFromId)}`}
            className="text-xs font-medium text-sky-300 underline-offset-4 hover:underline"
          >
            View original
          </Link>
        </div>
      )}

      <WorkloadForm
        key={clonedFromId ?? "default"}
        onResult={handleResult}
        initialInput={initialInput}
        initialPresetId={initialPresetId}
      />
      <ResultsDashboard result={result} input={lastInput} />
    </div>
  );
}
