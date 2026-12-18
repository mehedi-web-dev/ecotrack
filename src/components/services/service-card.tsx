import type { ReactNode } from "react";
import type { EcoService } from "@/lib/services";

interface ServiceCardProps {
  service: EcoService;
  showStatusBadge?: boolean;
  footer?: ReactNode;
}

export function ServiceCard({
  service,
  showStatusBadge = false,
  footer,
}: ServiceCardProps) {
  return (
    <article className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-emerald-100 bg-white shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md">
      <div>
        <div className="relative h-40 w-full bg-gradient-to-br from-emerald-50 to-teal-50">
          {service.image ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={service.image}
              alt={service.name}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-emerald-700">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white shadow-xs">
                <svg
                  className="h-6 w-6"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
                  <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
                </svg>
              </span>
            </div>
          )}

          {showStatusBadge ? (
            <span
              className={`absolute left-3 top-3 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                service.isActive
                  ? "bg-emerald-600 text-white"
                  : "bg-zinc-700 text-white"
              }`}
            >
              {service.isActive ? "Active" : "Inactive"}
            </span>
          ) : null}
        </div>

        <div className="p-6">
          <h2 className="text-xl font-semibold text-zinc-900">
            {service.name}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-zinc-600">
            {service.description}
          </p>

          {service.highlights.length > 0 ? (
            <div className="mt-4 flex flex-wrap gap-1.5">
              {service.highlights.map((item) => (
                <span
                  key={item}
                  className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-800"
                >
                  {item}
                </span>
              ))}
            </div>
          ) : null}
        </div>
      </div>

      {footer ? (
        <div className="border-t border-zinc-100 px-6 py-4">{footer}</div>
      ) : null}
    </article>
  );
}
