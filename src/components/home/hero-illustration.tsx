export function HeroIllustration() {
  return (
    <div className="relative mx-auto w-full max-w-lg">
      {/* Ambient emerald glow */}
      <div
        className="absolute -inset-4 rounded-3xl bg-gradient-to-tr from-emerald-100/80 via-teal-50/60 to-white blur-2xl"
        aria-hidden="true"
      />

      <div className="relative overflow-hidden rounded-3xl border border-emerald-100 bg-white p-6 shadow-xl shadow-emerald-950/5 sm:p-8">
        {/* Top status bar */}
        <div className="flex items-center justify-between border-b border-emerald-50 pb-4">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
            <span className="text-xs font-semibold uppercase tracking-wider text-emerald-800">
              Smart Collection Network
            </span>
          </div>
          <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
            Active Routing
          </span>
        </div>

        {/* Central vector scene */}
        <svg
          viewBox="0 0 420 240"
          className="mt-5 w-full"
          role="img"
          aria-label="Illustration of EcoTrack smart recycling bins and circular waste recovery flow"
        >
          <defs>
            <linearGradient id="ecoGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#059669" />
              <stop offset="100%" stopColor="#10b981" />
            </linearGradient>
            <linearGradient id="softBg" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#ecfdf5" />
              <stop offset="100%" stopColor="#ffffff" />
            </linearGradient>
          </defs>

          <rect x="8" y="8" width="404" height="224" rx="20" fill="url(#softBg)" />

          {/* Circular economy orbit */}
          <circle
            cx="210"
            cy="115"
            r="74"
            fill="none"
            stroke="#a7f3d0"
            strokeWidth="2"
            strokeDasharray="6 6"
          />

          {/* Left smart bin: Plastics & Paper */}
          <g transform="translate(56, 86)">
            <rect width="62" height="78" rx="12" fill="#ffffff" stroke="#a7f3d0" strokeWidth="2" />
            <rect x="8" y="-8" width="46" height="12" rx="6" fill="#059669" />
            <circle cx="31" cy="38" r="14" fill="#d1fae5" />
            <path
              d="M26 38l4 4 7-8"
              fill="none"
              stroke="#059669"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <rect x="14" y="60" width="34" height="6" rx="3" fill="#a7f3d0" />
          </g>

          {/* Center hub: EcoTrack Leaf & Shield */}
          <g transform="translate(170, 70)">
            <rect width="80" height="90" rx="18" fill="url(#ecoGrad)" />
            <path
              d="M40 24c-11 2-17 10-17 20 0 8 6 14 14 14 9 0 16-7 16-18 0-6-2-11-5-16-3 2-5 2-8 0Z"
              fill="#ffffff"
              opacity="0.95"
            />
            <path
              d="M29 58c3-6 8-11 15-15"
              fill="none"
              stroke="#059669"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <rect x="18" y="70" width="44" height="6" rx="3" fill="#a7f3d0" opacity="0.85" />
          </g>

          {/* Right smart bin: E-Waste & Organics */}
          <g transform="translate(302, 86)">
            <rect width="62" height="78" rx="12" fill="#ffffff" stroke="#a7f3d0" strokeWidth="2" />
            <rect x="8" y="-8" width="46" height="12" rx="6" fill="#10b981" />
            <circle cx="31" cy="38" r="14" fill="#d1fae5" />
            <path
              d="M31 30v16M23 38h16"
              fill="none"
              stroke="#059669"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <rect x="14" y="60" width="34" height="6" rx="3" fill="#a7f3d0" />
          </g>

          {/* Connecting flow arrows */}
          <path
            d="M124 120h38"
            stroke="#10b981"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <path
            d="M258 120h38"
            stroke="#10b981"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </svg>

        {/* Bottom feature pills */}
        <div className="mt-5 grid grid-cols-3 gap-3 text-center">
          <div className="rounded-xl bg-emerald-50/70 px-3 py-2.5">
            <p className="text-xs font-medium text-emerald-700">Sorted</p>
            <p className="mt-0.5 text-sm font-semibold text-zinc-900">
              By Stream
            </p>
          </div>
          <div className="rounded-xl bg-emerald-50/70 px-3 py-2.5">
            <p className="text-xs font-medium text-emerald-700">Verified</p>
            <p className="mt-0.5 text-sm font-semibold text-zinc-900">
              Pickups
            </p>
          </div>
          <div className="rounded-xl bg-emerald-50/70 px-3 py-2.5">
            <p className="text-xs font-medium text-emerald-700">Circular</p>
            <p className="mt-0.5 text-sm font-semibold text-zinc-900">
              Recovery
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
