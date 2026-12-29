import Link from "next/link";
import {
  DATA_TRANSFER_OUT_RATE_INR_PER_GB,
  HOURS_PER_MONTH,
  IAAS_VMS,
  ON_PREM_SERVER,
  PAAS_APP_INSTANCE,
  RESERVED_IAAS,
  SAAS_SUBSCRIPTION,
  STORAGE_RATE_INR_PER_GB_MONTH,
  TARGET_UTILISATION,
} from "@/config/cloudwise";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/how-we-decide", label: "How We Decide" },
  { href: "/scenarios", label: "Scenarios" },
  { href: "/compare", label: "Compare" },
] as const;

export default function Home() {
  const vmList = Object.values(IAAS_VMS);

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-50">
      <header className="border-b border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
        <nav
          aria-label="Primary"
          className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8"
        >
          <Link
            href="/"
            className="text-lg font-semibold tracking-tight text-zinc-900 dark:text-zinc-50"
          >
            CloudWise
          </Link>
          <ul className="flex items-center gap-1 sm:gap-2">
            {NAV_LINKS.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="rounded-md px-3 py-2 text-sm font-medium text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-50"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
        <section className="max-w-2xl">
          <p className="text-sm font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            ABES Cloud Rate Card (INR)
          </p>
          <h1 className="mt-2 text-4xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50 sm:text-5xl">
            Cloud cost clarity before you commit.
          </h1>
          <p className="mt-4 text-lg leading-7 text-zinc-600 dark:text-zinc-400">
            Compare On-Demand IaaS, Reserved IaaS, PaaS, SaaS, and On-Premise
            infrastructure at a {Math.round(TARGET_UTILISATION * 100)}% target
            utilisation across {HOURS_PER_MONTH} hours per month.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/scenarios"
              className="rounded-lg bg-zinc-900 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-zinc-700 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200"
            >
              Explore Scenarios
            </Link>
            <Link
              href="/compare"
              className="rounded-lg border border-zinc-300 bg-white px-5 py-2.5 text-sm font-medium text-zinc-900 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50 dark:hover:bg-zinc-800"
            >
              Compare Models
            </Link>
          </div>
        </section>

        <section className="mt-14">
          <h2 className="text-xl font-semibold tracking-tight">
            Rate Card Snapshot
          </h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {vmList.map((vm) => (
              <div
                key={vm.id}
                className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900"
              >
                <h3 className="font-medium text-zinc-900 dark:text-zinc-50">
                  {vm.name}
                </h3>
                <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                  {vm.vcpu} vCPU &middot; {vm.memoryGb} GB RAM &middot;{" "}
                  {vm.capacityRps} req/s
                </p>
                <p className="mt-4 text-2xl font-semibold tabular-nums">
                  ₹{vm.hourlyRateInr}
                  <span className="text-sm font-normal text-zinc-500 dark:text-zinc-400">
                    /hr
                  </span>
                </p>
                <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                  Reserved: ₹{(vm.hourlyRateInr * RESERVED_IAAS.hourlyRateMultiplier).toFixed(2)}/hr (
                  {RESERVED_IAAS.discountPercent}% off)
                </p>
              </div>
            ))}

            <div className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
              <h3 className="font-medium text-zinc-900 dark:text-zinc-50">
                {PAAS_APP_INSTANCE.name}
              </h3>
              <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                Scales {PAAS_APP_INSTANCE.scaleStepInstances} instance at a time
                &middot; {PAAS_APP_INSTANCE.capacityRps} req/s
              </p>
              <p className="mt-4 text-2xl font-semibold tabular-nums">
                ₹{PAAS_APP_INSTANCE.hourlyRateInr}
                <span className="text-sm font-normal text-zinc-500 dark:text-zinc-400">
                  /hr
                </span>
              </p>
            </div>

            <div className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
              <h3 className="font-medium text-zinc-900 dark:text-zinc-50">
                {SAAS_SUBSCRIPTION.name}
              </h3>
              <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                Unlimited capacity
              </p>
              <p className="mt-4 text-2xl font-semibold tabular-nums">
                ₹{SAAS_SUBSCRIPTION.monthlyRatePerUserInr}
                <span className="text-sm font-normal text-zinc-500 dark:text-zinc-400">
                  /user/month
                </span>
              </p>
            </div>

            <div className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
              <h3 className="font-medium text-zinc-900 dark:text-zinc-50">
                {ON_PREM_SERVER.name}
              </h3>
              <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                Amortized over {ON_PREM_SERVER.amortizationMonths} months
                &middot; {ON_PREM_SERVER.capacityRps} req/s
              </p>
              <p className="mt-4 text-2xl font-semibold tabular-nums">
                ₹{ON_PREM_SERVER.upfrontCostInr.toLocaleString("en-IN")}
                <span className="text-sm font-normal text-zinc-500 dark:text-zinc-400">
                  {" "}
                  + ₹{ON_PREM_SERVER.monthlyPowerAndUpkeepInr.toLocaleString("en-IN")}/mo
                </span>
              </p>
              <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                Storage ₹{STORAGE_RATE_INR_PER_GB_MONTH}/GB-mo &middot; Egress ₹
                {DATA_TRANSFER_OUT_RATE_INR_PER_GB}/GB
              </p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
