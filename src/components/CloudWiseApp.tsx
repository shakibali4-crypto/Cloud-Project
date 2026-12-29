"use client";

import { useState } from "react";
import {
  WorkloadForm,
  type EstimateResponse,
} from "@/components/WorkloadForm";
import { ResultsDashboard } from "@/components/ResultsDashboard";
import type { WorkloadInput } from "@/lib/calculator";

export function CloudWiseApp() {
  const [result, setResult] = useState<EstimateResponse | null>(null);
  const [lastInput, setLastInput] = useState<WorkloadInput | null>(null);

  function handleResult(nextResult: EstimateResponse, nextInput: WorkloadInput) {
    setResult(nextResult);
    setLastInput(nextInput);
  }

  return (
    <div className="space-y-8">
      <WorkloadForm onResult={handleResult} />
      <ResultsDashboard result={result} input={lastInput} />
    </div>
  );
}
