import type { Metadata } from "next";
import Link from "next/link";
import { Footer } from "@/components/home/footer";
import { Navbar } from "@/components/home/navbar";

export const metadata: Metadata = {
  title: "About Us — EcoTrack",
  description:
    "Learn about EcoTrack's mission, vision, environmental impact, and verified waste collection process.",
};

const IMPACT_PILLARS = [
  {
    metric: "100%",
    label: "Traceable Collection",
    description:
      "Every scheduled pickup is logged from doorstep handoff to certified material recovery.",
  },
  {
    metric: "Zero",
    label: "Guesswork Sorting",
    description:
      "Live waste categories and clear stream guidelines reduce contamination before pickup.",
  },
  {
    metric: "Lower CO2",
    label: "Optimized Routing",
    description:
      "Coordinated operator dispatch cuts unnecessary collection miles and urban emissions.",
  },
] as const;

const COLLECTION_PROCESS = [
  {
    step: "01",
    title: "Account & Stream Selection",
    description:
      "Customers create an account and select from active recyclable, organic, or e-waste categories.",
  },
  {
    step: "02",
    title: "Pickup Scheduling",
    description:
      "Choose a convenient pickup window and location without needing manual phone coordination.",
  },
  {
    step: "03",
    title: "Operator Verification",
    description:
      "Trained EcoTrack operators inspect sorted materials on-site and record verified weights.",
  },
  {
    step: "04",
    title: "Certified Recovery & Rewards",
    description:
      "Materials are delivered to partner recyclers while customers receive transparent impact updates.",
  },
] as const;

export default function AboutPage() {
  return (
    <div className="flex min-h-screen flex-col bg-white font-sans text-zinc-900">
      <Navbar />

      <main className="flex-1">
        {/* Platform Introduction */}
        <section className="bg-gradient-to-b from-emerald-50/70 via-white to-white py-16 sm:py-24">
          <div className="mx-auto max-w-5xl px-4 text-center sm:px-6 lg:px-8">
            <span className="inline-flex items-center rounded-full border border-emerald-200 bg-white px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-emerald-700">
              About EcoTrack
            </span>
            <h1 className="mt-5 text-4xl font-bold tracking-tight text-zinc-950 sm:text-5xl">
              Building Cleaner Cities Through{" "}
              <span className="text-emerald-600">Smart Waste Logistics</span>
            </h1>
            <p className="mx-auto mt-5 max-w-3xl text-base leading-relaxed text-zinc-600 sm:text-lg">
              EcoTrack is an environmental technology platform connecting
              households, businesses, and certified collection operators. We
              replace fragmented waste disposal with a transparent, scheduled,
              and verifiable recycling workflow.
            </p>
            <div className="mt-8 flex flex-col justify-center gap-3.5 sm:flex-row">
              <Link
                href="/services"
                className="inline-flex h-11 items-center justify-center rounded-full bg-emerald-600 px-6 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
              >
                Explore Services
              </Link>
              <Link
                href="/waste-categories"
                className="inline-flex h-11 items-center justify-center rounded-full border border-emerald-200 bg-white px-6 text-sm font-semibold text-emerald-800 transition-colors hover:bg-emerald-50"
              >
                View Waste Categories
              </Link>
            </div>
          </div>
        </section>

        {/* Mission & Vision */}
        <section className="border-t border-emerald-100 bg-white py-16 sm:py-20">
          <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:px-6 md:grid-cols-2 lg:px-8">
            <div className="rounded-3xl border border-emerald-100 bg-emerald-50/40 p-8 sm:p-10">
              <span className="inline-block rounded-full bg-white px-3 py-1 text-xs font-semibold uppercase tracking-wider text-emerald-700 ring-1 ring-emerald-200">
                Our Mission
              </span>
              <h2 className="mt-4 text-2xl font-bold text-zinc-900 sm:text-3xl">
                Make Responsible Recycling Effortless
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-zinc-600 sm:text-base">
                Empower every household and workplace to sort, schedule, and
                verify recyclable waste pickup in minutes—ensuring valuable
                materials stay in circulation instead of reaching landfills.
              </p>
            </div>

            <div className="rounded-3xl border border-emerald-200 bg-gradient-to-br from-emerald-600 to-teal-700 p-8 text-white sm:p-10">
              <span className="inline-block rounded-full bg-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-emerald-50">
                Our Vision
              </span>
              <h2 className="mt-4 text-2xl font-bold sm:text-3xl">
                Circular Resource Recovery at City Scale
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-emerald-50/90 sm:text-base">
                A future where urban waste streams are digitally tracked,
                cleanly separated at the source, and seamlessly routed back into
                sustainable manufacturing and community regeneration.
              </p>
            </div>
          </div>
        </section>

        {/* Environmental Impact */}
        <section className="border-t border-emerald-100 bg-emerald-50/40 py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <span className="inline-flex items-center rounded-full bg-white px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-emerald-700 ring-1 ring-emerald-200">
                Environmental Impact
              </span>
              <h2 className="mt-4 text-3xl font-bold tracking-tight text-zinc-900 sm:text-4xl">
                Designed for Measurable Diversion
              </h2>
              <p className="mt-3 text-base text-zinc-600">
                Every verified collection reduces landfill methane, preserves
                virgin raw materials, and supports cleaner local neighborhoods.
              </p>
            </div>

            <div className="mt-12 grid gap-6 sm:grid-cols-3">
              {IMPACT_PILLARS.map((item) => (
                <div
                  key={item.label}
                  className="rounded-2xl border border-emerald-100 bg-white p-7 shadow-xs"
                >
                  <p className="text-3xl font-bold text-emerald-600">
                    {item.metric}
                  </p>
                  <h3 className="mt-2 text-lg font-semibold text-zinc-900">
                    {item.label}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-zinc-600">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Waste Collection Process */}
        <section className="border-t border-emerald-100 bg-white py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <span className="inline-flex items-center rounded-full bg-emerald-50 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-emerald-700">
                Collection Process
              </span>
              <h2 className="mt-4 text-3xl font-bold tracking-tight text-zinc-900 sm:text-4xl">
                How EcoTrack Handles Every Pickup
              </h2>
            </div>

            <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {COLLECTION_PROCESS.map((stage) => (
                <div
                  key={stage.step}
                  className="rounded-2xl border border-emerald-100 bg-emerald-50/25 p-6"
                >
                  <span className="font-mono text-sm font-bold text-emerald-600">
                    STAGE {stage.step}
                  </span>
                  <h3 className="mt-3 text-lg font-semibold text-zinc-900">
                    {stage.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-zinc-600">
                    {stage.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
