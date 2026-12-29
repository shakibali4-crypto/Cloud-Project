import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AlertCircle, ArrowLeft, Loader2 } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { ResultsDashboard } from "@/components/ResultsDashboard";
import { DatabaseNotConfiguredError, getScenarioById } from "@/lib/db";

interface ScenarioPageProps {
  params: Promise<{ id: string }>;
}

async function SavedScenarioContent({ params }: ScenarioPageProps) {
  const { id } = await params;

  let scenario;
  try {
    scenario = await getScenarioById(id);
  } catch (error) {
    if (error instanceof DatabaseNotConfiguredError) {
      return (
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-6 text-amber-200">
          <p className="flex items-center gap-2 font-semibold">
            <AlertCircle className="h-5 w-5 text-amber-400" aria-hidden="true" />
            Database not configured
          </p>
          <p className="mt-2 text-sm text-amber-200/80">
            Set <code className="font-mono">DATABASE_URL</code> in your
            environment to load saved scenarios from Neon Postgres.
          </p>
        </div>
      );
    }
    throw error;
  }

  if (!scenario) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Link
            href="/scenarios"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-400 transition-colors hover:text-sky-300"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Saved Scenarios
          </Link>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-zinc-50">
            {scenario.name}
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Scenario ID:{" "}
            <code className="rounded bg-zinc-900 px-1.5 py-0.5 font-mono text-xs text-zinc-300">
              {scenario.id}
            </code>{" "}
            · {scenario.workload.users} users · {scenario.workload.storageGb} GB
            storage · {scenario.workload.dataOutGb} GB egress ·{" "}
            <span className="capitalize">{scenario.workload.vmSize}</span> VM
          </p>
        </div>
      </header>

      <ResultsDashboard
        result={scenario.result}
        input={scenario.workload}
        readOnly
        cloneHref={`/?clone=${encodeURIComponent(scenario.id)}`}
        savedAt={scenario.createdAt}
      />
    </div>
  );
}

export default function ScenarioDetailPage({ params }: ScenarioPageProps) {
  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <Navbar activePath="/scenarios" />

      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <Suspense
          fallback={
            <div className="flex items-center justify-center gap-2 rounded-2xl border border-zinc-800 bg-zinc-900/50 py-20 text-sm text-zinc-400">
              <Loader2 className="h-4 w-4 animate-spin text-sky-400" aria-hidden="true" />
              Loading saved scenario...
            </div>
          }
        >
          <SavedScenarioContent params={params} />
        </Suspense>
      </main>
    </div>
  );
}
