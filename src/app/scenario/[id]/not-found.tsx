import Link from "next/link";
import { ArrowLeft, SearchX } from "lucide-react";
import { Navbar } from "@/components/Navbar";

export default function ScenarioNotFound() {
  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <Navbar activePath="/scenarios" />
      <main className="mx-auto max-w-3xl px-4 py-24 text-center sm:px-6">
        <SearchX className="mx-auto h-12 w-12 text-zinc-600" aria-hidden="true" />
        <h1 className="mt-4 text-2xl font-semibold text-zinc-50">
          Scenario not found
        </h1>
        <p className="mt-2 text-sm text-zinc-400">
          This saved scenario may have been deleted or the share link is invalid.
        </p>
        <Link
          href="/scenarios"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-sky-500 px-4 py-2 text-sm font-semibold text-zinc-950 transition-colors hover:bg-sky-400"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Browse Saved Scenarios
        </Link>
      </main>
    </div>
  );
}
