import { Navbar } from "@/components/Navbar";
import { CompareView } from "@/components/CompareView";

export default function ComparePage() {
  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <Navbar activePath="/compare" />

      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <CompareView />
      </main>
    </div>
  );
}
