import { Navbar } from "@/components/Navbar";
import { ScenariosList } from "@/components/ScenariosList";

export default function ScenariosPage() {
  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <Navbar activePath="/scenarios" />

      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <ScenariosList />
      </main>
    </div>
  );
}
