import Link from "next/link";
import { RecyclingChatbot } from "@/components/chatbot/recycling-chatbot";
import { CategoriesSection } from "@/components/home/categories-section";
import { Footer } from "@/components/home/footer";
import { HeroIllustration } from "@/components/home/hero-illustration";
import { Navbar } from "@/components/home/navbar";

const WHY_CHOOSE_US = [
  {
    title: "Verified Recycling Partners",
    description:
      "Every collected batch is routed to certified material recovery facilities with transparent chain-of-custody tracking.",
  },
  {
    title: "On-Demand & Scheduled Pickups",
    description:
      "Book one-time collections or recurring pickups that fit your household or commercial schedule.",
  },
  {
    title: "Role-Based Operations",
    description:
      "Dedicated workflows for customers, field operators, and administrators keep every pickup accurate and accountable.",
  },
  {
    title: "Measurable Eco-Impact",
    description:
      "Track diverted waste weight, carbon savings, and reward points earned across every completed collection.",
  },
] as const;

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Create Your Account",
    description:
      "Register in seconds with email or Google sign-in to access your customer portal.",
  },
  {
    step: "02",
    title: "Select Waste Category",
    description:
      "Choose from active recyclable, organic, or e-waste categories supported in your zone.",
  },
  {
    step: "03",
    title: "Schedule a Pickup",
    description:
      "Pick a convenient date, time window, and pickup location for your sorted materials.",
  },
  {
    step: "04",
    title: "Operator Collection & Weighing",
    description:
      "A verified EcoTrack operator arrives, inspects the stream, and logs the confirmed weight.",
  },
  {
    step: "05",
    title: "Track Impact & Rewards",
    description:
      "Watch your recycling metrics grow and earn eco-rewards for every kilogram diverted.",
  },
] as const;

const SERVICES = [
  {
    badge: "Residential",
    title: "Doorstep Recycling Pickups",
    description:
      "Convenient scheduled pickups for households sorting plastics, paper, glass, metals, and organics.",
  },
  {
    badge: "Commercial",
    title: "Office & Retail Waste Audits",
    description:
      "Recurring collection plans and diversion reporting tailored for workplaces, cafes, and campuses.",
  },
  {
    badge: "Specialized",
    title: "Safe E-Waste Recovery",
    description:
      "Responsible handling of retired electronics, batteries, and cables to keep toxins out of landfills.",
  },
  {
    badge: "Logistics",
    title: "Smart Operator Dispatch",
    description:
      "Route-optimized collection assignments that cut fleet emissions and ensure punctual pickups.",
  },
] as const;

const AWARENESS_PILLARS = [
  {
    title: "Rinse & Dry Recyclables",
    detail:
      "Clean, dry containers prevent batch contamination and keep paper and cardboard fibers reusable.",
  },
  {
    title: "Separate E-Waste Early",
    detail:
      "Batteries and circuit boards contain recoverable metals—never mix them with general household waste.",
  },
  {
    title: "Compost Organic Scraps",
    detail:
      "Diverting food and garden waste reduces methane emissions and returns nutrients to local soil.",
  },
] as const;

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col bg-white font-sans text-zinc-900">
      <Navbar />

      <main className="flex-1">
        {/* 1. Hero Section */}
        <section
          id="home"
          className="relative overflow-hidden bg-gradient-to-b from-emerald-50/70 via-white to-white py-16 sm:py-24 lg:py-28"
        >
          <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:gap-16 lg:px-8">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-emerald-700 shadow-2xs">
                <span
                  className="h-2 w-2 rounded-full bg-emerald-500"
                  aria-hidden="true"
                />
                Smart Environmental Technology
              </span>

              <h1 className="mt-6 text-4xl font-bold tracking-tight text-zinc-950 sm:text-5xl lg:text-6xl">
                Turn Everyday Waste Into{" "}
                <span className="text-emerald-600">Verified Impact</span>
              </h1>

              <p className="mt-5 text-base leading-relaxed text-zinc-600 sm:text-lg">
                EcoTrack connects households and businesses with verified
                recycling operators. Schedule pickups, sort by live waste
                categories, and track every kilogram diverted from landfills.
              </p>

              <div className="mt-8 flex flex-col gap-3.5 sm:flex-row sm:items-center">
                <Link
                  href="/register"
                  className="inline-flex h-12 items-center justify-center rounded-full bg-emerald-600 px-7 text-sm font-semibold text-white shadow-sm transition-all hover:bg-emerald-700"
                >
                  Get Started Free
                </Link>
                <a
                  href="#categories"
                  className="inline-flex h-12 items-center justify-center rounded-full border border-emerald-200 bg-white px-7 text-sm font-semibold text-emerald-800 transition-colors hover:bg-emerald-50"
                >
                  Explore Categories
                </a>
              </div>

              <div className="mt-10 grid grid-cols-3 gap-6 border-t border-emerald-100 pt-8">
                <div>
                  <p className="text-2xl font-bold text-zinc-950">100%</p>
                  <p className="mt-1 text-xs text-zinc-600 sm:text-sm">
                    Traceable Pickups
                  </p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-zinc-950">5-Step</p>
                  <p className="mt-1 text-xs text-zinc-600 sm:text-sm">
                    Collection Flow
                  </p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-zinc-950">Zero</p>
                  <p className="mt-1 text-xs text-zinc-600 sm:text-sm">
                    Hidden Fees
                  </p>
                </div>
              </div>
            </div>

            <HeroIllustration />
          </div>
        </section>

        {/* 2. Dynamic Waste Categories (GET /api/categories) */}
        <CategoriesSection />

        {/* 3. Why Choose Us / About Us */}
        <section
          id="about"
          className="border-t border-emerald-100 bg-emerald-50/40 py-20 sm:py-24"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <span className="inline-flex items-center rounded-full bg-white px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-emerald-700 ring-1 ring-emerald-200">
                Why Choose Us
              </span>
              <h2 className="mt-4 text-3xl font-bold tracking-tight text-zinc-900 sm:text-4xl">
                Built for Transparency, Speed, and Sustainability
              </h2>
              <p className="mt-3 text-base text-zinc-600 sm:text-lg">
                We combine modern logistics with verified recycling standards so
                responsible waste disposal feels effortless.
              </p>
            </div>

            <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {WHY_CHOOSE_US.map((item, idx) => (
                <div
                  key={item.title}
                  className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md"
                >
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-sm font-bold text-white">
                    0{idx + 1}
                  </span>
                  <h3 className="mt-5 text-lg font-semibold text-zinc-900">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-zinc-600">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 4. How It Works (5 Collection Workflow Steps) */}
        <section
          id="how-it-works"
          className="border-t border-emerald-100 bg-white py-20 sm:py-24"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <span className="inline-flex items-center rounded-full bg-emerald-50 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-emerald-700">
                How It Works
              </span>
              <h2 className="mt-4 text-3xl font-bold tracking-tight text-zinc-900 sm:text-4xl">
                Five Simple Steps From Curbside to Recovery
              </h2>
              <p className="mt-3 text-base text-zinc-600 sm:text-lg">
                Our streamlined five-step workflow ensures every pickup is
                scheduled, verified, and rewarded.
              </p>
            </div>

            <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-5">
              {WORKFLOW_STEPS.map((item) => (
                <div
                  key={item.step}
                  className="relative flex flex-col rounded-2xl border border-emerald-100 bg-emerald-50/25 p-6 transition-colors hover:border-emerald-300 hover:bg-emerald-50/60"
                >
                  <span className="font-mono text-sm font-bold text-emerald-600">
                    STEP {item.step}
                  </span>
                  <h3 className="mt-3 text-base font-semibold text-zinc-900">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-zinc-600">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 5. Services & Solutions (Additional Section 1) */}
        <section
          id="services"
          className="border-t border-emerald-100 bg-emerald-50/40 py-20 sm:py-24"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
              <div className="max-w-2xl">
                <span className="inline-flex items-center rounded-full bg-white px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-emerald-700 ring-1 ring-emerald-200">
                  Our Services
                </span>
                <h2 className="mt-4 text-3xl font-bold tracking-tight text-zinc-900 sm:text-4xl">
                  Tailored Collection for Homes, Businesses, and Fleets
                </h2>
              </div>
              <Link
                href="/register"
                className="inline-flex h-11 shrink-0 items-center justify-center rounded-full bg-emerald-600 px-6 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
              >
                Request a Pickup
              </Link>
            </div>

            <div className="mt-12 grid gap-6 sm:grid-cols-2">
              {SERVICES.map((service) => (
                <div
                  key={service.title}
                  className="rounded-2xl border border-emerald-100 bg-white p-7 shadow-xs transition-all duration-200 hover:border-emerald-300 hover:shadow-md"
                >
                  <span className="inline-block rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                    {service.badge}
                  </span>
                  <h3 className="mt-4 text-xl font-semibold text-zinc-900">
                    {service.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-zinc-600 sm:text-base">
                    {service.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 6. Recycling Awareness */}
        <section
          id="awareness"
          className="border-t border-emerald-100 bg-white py-20 sm:py-24"
        >
          <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
            <div>
              <span className="inline-flex items-center rounded-full bg-emerald-50 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-emerald-700">
                Recycling Awareness
              </span>
              <h2 className="mt-4 text-3xl font-bold tracking-tight text-zinc-900 sm:text-4xl">
                Better Sorting Multiplies Every Kilogram Recycled
              </h2>
              <p className="mt-4 text-base leading-relaxed text-zinc-600 sm:text-lg">
                Contamination is the #1 reason recyclable materials end up in
                landfills. A few seconds of smart sorting at the source keeps
                entire collection batches clean and recoverable.
              </p>

              <div className="mt-8 space-y-4">
                {AWARENESS_PILLARS.map((pillar) => (
                  <div
                    key={pillar.title}
                    className="flex gap-4 rounded-2xl border border-emerald-100 bg-emerald-50/30 p-4"
                  >
                    <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-xs font-bold text-white">
                      ✓
                    </span>
                    <div>
                      <h3 className="text-sm font-semibold text-zinc-900 sm:text-base">
                        {pillar.title}
                      </h3>
                      <p className="mt-1 text-sm text-zinc-600">
                        {pillar.detail}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-3xl border border-emerald-200 bg-gradient-to-br from-emerald-600 to-teal-700 p-8 text-white shadow-lg sm:p-10">
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-100">
                Circular Economy Spotlight
              </p>
              <h3 className="mt-3 text-2xl font-bold sm:text-3xl">
                Clean streams power local remanufacturing.
              </h3>
              <p className="mt-4 text-sm leading-relaxed text-emerald-50/90 sm:text-base">
                When plastics, metals, and paper are sorted properly before
                pickup, recovery facilities require less energy to process them
                and can return higher-grade raw materials back into circulation.
              </p>
              <div className="mt-8 grid grid-cols-2 gap-4 border-t border-white/20 pt-6">
                <div>
                  <p className="text-2xl font-bold">Up to 75%</p>
                  <p className="mt-1 text-xs text-emerald-100">
                    Energy saved recycling aluminum &amp; plastics
                  </p>
                </div>
                <div>
                  <p className="text-2xl font-bold">Cleaner</p>
                  <p className="mt-1 text-xs text-emerald-100">
                    Neighborhoods &amp; lower landfill methane
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 7. Community CTA Banner (Additional Section 2) */}
        <section
          id="impact"
          className="border-t border-emerald-100 bg-emerald-50/60 py-16 sm:py-20"
        >
          <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
            <div className="rounded-3xl border border-emerald-200 bg-white px-6 py-12 text-center shadow-sm sm:px-12">
              <h2 className="text-3xl font-bold tracking-tight text-zinc-900 sm:text-4xl">
                Ready to Make Every Pickup Count?
              </h2>
              <p className="mx-auto mt-4 max-w-2xl text-base text-zinc-600 sm:text-lg">
                Create your free EcoTrack customer account today or sign in to
                manage your upcoming collections.
              </p>
              <div className="mt-8 flex flex-col justify-center gap-3.5 sm:flex-row">
                <Link
                  href="/register"
                  className="inline-flex h-12 items-center justify-center rounded-full bg-emerald-600 px-8 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
                >
                  Create Free Account
                </Link>
                <Link
                  href="/login"
                  className="inline-flex h-12 items-center justify-center rounded-full border border-zinc-200 bg-white px-8 text-sm font-semibold text-zinc-800 transition-colors hover:bg-zinc-50"
                >
                  Sign In
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
      <RecyclingChatbot />
    </div>
  );
}
