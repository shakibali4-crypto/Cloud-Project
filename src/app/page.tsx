import { Navbar } from "@/components/Navbar";
import { CloudWiseApp } from "@/components/CloudWiseApp";
import { HOURS_PER_MONTH, TARGET_UTILISATION } from "@/config/cloudwise";

export default function Home() {
  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <Navbar activePath="/" />

      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <header className="mb-8 max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-sky-400">
            ABES Cloud Rate Card (INR)
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-zinc-50 sm:text-4xl">
            Cloud cost &amp; elasticity decision engine.
          </h1>
          <p className="mt-2.5 text-sm leading-6 text-zinc-400 sm:text-base">
            Model 24-hour demand across On-Demand IaaS, Reserved IaaS, PaaS,
            SaaS, and On-Premise options at{" "}
            {Math.round(TARGET_UTILISATION * 100)}% target utilisation over{" "}
            {HOURS_PER_MONTH} hours/month.
          </p>
        </header>

        <CloudWiseApp />
      </main>
    </div>
  );
}
