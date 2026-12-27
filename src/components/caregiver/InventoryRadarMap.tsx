import React from 'react';
import { ShieldAlert } from 'lucide-react';
import { useSynapse } from '../../context/SynapseContext';
import { getT } from '../../i18n/translations';
import type { Medicine, PharmacyStore } from '../../types/synapse';
import { formatDistance, toLocalizedDigits } from '../../utils/formatters';

interface InventoryRadarMapProps {
  stores: PharmacyStore[];
  medicine: Medicine;
  radiusMeters: number;
  selectedStoreId: string;
  onSelectStore: (id: string) => void;
}

export const InventoryRadarMap: React.FC<InventoryRadarMapProps> = ({
  stores,
  medicine,
  radiusMeters,
  selectedStoreId,
  onSelectStore,
}) => {
  const { lang, activeReservation } = useSynapse();
  const t = getT(lang);

  // User position centered slightly left-center
  const userX = 24;
  const userY = 58;

  const selectedStore = stores.find((s) => s.id === selectedStoreId) ?? stores[0];
  const isReroutedTarget = (storeId: string) =>
    activeReservation?.status === 'rerouted' && activeReservation.storeId === storeId;

  return (
    <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
      {/* Map Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-teal-500 animate-pulse" />
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
            {t.caregiver.mapTitle}
          </h3>
        </div>
        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 font-mono-nums">
          {formatDistance(radiusMeters, lang)} {t.caregiver.radiusLabel}
        </span>
      </div>

      {/* Interactive SVG Hyper-Local Radar Map */}
      <div className="relative aspect-[16/10] w-full bg-[#eef7f6] sm:aspect-[16/9]">
        <svg
          viewBox="0 0 100 66"
          className="h-full w-full select-none"
          role="img"
          aria-label={t.caregiver.mapTitle}
        >
          <defs>
            <radialGradient id="radarGrad" cx={`${userX}%`} cy="58%" r="72%">
              <stop offset="0%" stopColor="#0d9488" stopOpacity="0.16" />
              <stop offset="60%" stopColor="#0d9488" stopOpacity="0.06" />
              <stop offset="100%" stopColor="#0f172a" stopOpacity="0" />
            </radialGradient>
            <pattern id="mapBlocks" width="10" height="10" patternUnits="userSpaceOnUse">
              <path
                d="M 10 0 L 0 0 0 10"
                fill="none"
                stroke="#cbd5e1"
                strokeWidth="0.25"
                strokeOpacity="0.65"
              />
            </pattern>
          </defs>

          {/* Background city blocks & roads */}
          <rect width="100" height="66" fill="#f1f5f9" />
          <rect width="100" height="66" fill="url(#mapBlocks)" />
          <rect width="100" height="66" fill="url(#radarGrad)" />

          {/* Stylized local park / corridor accents */}
          <rect x="44" y="14" width="14" height="10" rx="2" fill="#d1fae5" opacity="0.65" />
          <text x="51" y="20" textAnchor="middle" fontSize="2" fill="#047857" fontWeight="600">
            Pioneer Park
          </text>
          <rect x="8" y="8" width="12" height="12" rx="2" fill="#e2e8f0" opacity="0.7" />
          <rect x="78" y="8" width="16" height="14" rx="2" fill="#e2e8f0" opacity="0.55" />
          <rect x="52" y="47" width="13" height="10" rx="2" fill="#e2e8f0" opacity="0.6" />

          {/* Arterial Roads (Jessore Rd / Link Rd) */}
          <path
            d="M 0 38 Q 35 34 65 26 T 100 18"
            fill="none"
            stroke="#ffffff"
            strokeWidth="3.2"
          />
          <path
            d="M 0 38 Q 35 34 65 26 T 100 18"
            fill="none"
            stroke="#cbd5e1"
            strokeWidth="0.35"
            strokeDasharray="1.5 1.5"
          />
          <path
            d="M 24 0 L 24 40 L 42 54 L 84 52 L 100 44"
            fill="none"
            stroke="#ffffff"
            strokeWidth="2.8"
          />
          <path d="M 60 0 L 66 28 L 76 66" fill="none" stroke="#ffffff" strokeWidth="2.4" />
          <text x="12" y="34" fontSize="2.1" fill="#64748b" fontWeight="600" transform="rotate(-6 12 34)">
            Jessore / Main Rd
          </text>
          <text x="72" y="61" fontSize="2" fill="#64748b" fontWeight="600">
            Link Rd
          </text>

          {/* Concentric 500m & 1000m Radar Rings */}
          <circle
            cx={userX}
            cy={userY * 0.66}
            r="26"
            fill="none"
            stroke="#0d9488"
            strokeWidth="0.45"
            strokeDasharray="2 1.6"
            opacity="0.7"
          />
          <text x={userX + 18} y={userY * 0.66 - 19} fontSize="2.2" fill="#0f766e" fontWeight="700">
            {formatDistance(500, lang)}
          </text>

          <circle
            cx={userX}
            cy={userY * 0.66}
            r="46"
            fill="none"
            stroke="#64748b"
            strokeWidth="0.35"
            strokeDasharray="1.5 2"
            opacity="0.5"
          />
          <text x={userX + 36} y={userY * 0.66 - 29} fontSize="2.1" fill="#64748b" fontWeight="600">
            {formatDistance(1000, lang)}
          </text>

          {/* Animated Walking Route Line to Selected Store */}
          {selectedStore && (
            <path
              d={`M ${userX} ${userY * 0.66} Q ${(userX + selectedStore.mapX) / 2} ${
                Math.min(userY * 0.66, selectedStore.mapY * 0.66) - 6
              } ${selectedStore.mapX} ${selectedStore.mapY * 0.66}`}
              fill="none"
              stroke={isReroutedTarget(selectedStore.id) ? '#ea580c' : '#0f766e'}
              strokeWidth="0.95"
              strokeDasharray="2.2 1.6"
              className="animate-dash-march"
              strokeLinecap="round"
            />
          )}

          {/* User Location Pin (Ananya) */}
          <g transform={`translate(${userX}, ${userY * 0.66})`}>
            <circle r="4.5" fill="#0f172a" opacity="0.16" className="animate-radar-ping" />
            <circle r="2.6" fill="#0f172a" stroke="#ffffff" strokeWidth="0.8" />
            <rect x="-7.5" y="3.8" width="15" height="4.2" rx="1.2" fill="#0f172a" />
            <text y="6.6" textAnchor="middle" fontSize="2" fill="#ffffff" fontWeight="700">
              {lang === 'bn' ? 'আপনি' : lang === 'hi' ? 'आप' : 'YOU'}
            </text>
          </g>

          {/* Pharmacy Store Markers */}
          {stores.map((store) => {
            const stock = medicine.stockByStore[store.id];
            const units = stock?.units ?? 0;
            const isSelected = store.id === selectedStoreId;
            const isOut = units === 0;
            const isHold = store.status === 'compliance_hold';
            const rerouted = isReroutedTarget(store.id);

            const sx = store.mapX;
            const sy = store.mapY * 0.66;

            const pinFill = isHold
              ? '#dc2626'
              : rerouted
                ? '#ea580c'
                : isOut
                  ? '#94a3b8'
                  : store.distanceMeters > 500
                    ? '#d97706'
                    : '#0f766e';

            return (
              <g
                key={store.id}
                transform={`translate(${sx}, ${sy})`}
                onClick={() => onSelectStore(store.id)}
                className="cursor-pointer"
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') onSelectStore(store.id);
                }}
              >
                {!isOut && !isHold && (
                  <circle
                    r={isSelected ? 5.2 : 3.8}
                    fill={pinFill}
                    opacity={isSelected ? 0.28 : 0.16}
                    className="animate-radar-ping"
                  />
                )}
                <circle
                  r={isSelected ? 3.8 : 3}
                  fill={pinFill}
                  stroke="#ffffff"
                  strokeWidth={isSelected ? 1.1 : 0.75}
                />
                <text
                  y="1.05"
                  textAnchor="middle"
                  fontSize="2.8"
                  fill="#ffffff"
                  fontWeight="800"
                >
                  {isHold ? '!' : toLocalizedDigits(units, lang)}
                </text>

                {/* Store Label Pill */}
                <g transform="translate(0, -5.2)">
                  <rect
                    x="-11.5"
                    y="-3.8"
                    width="23"
                    height="5.2"
                    rx="1.5"
                    fill={isSelected ? '#0f172a' : '#ffffff'}
                    stroke={isSelected ? '#0f172a' : '#cbd5e1'}
                    strokeWidth="0.35"
                  />
                  <text
                    y="-0.6"
                    textAnchor="middle"
                    fontSize="2.15"
                    fill={isSelected ? '#ffffff' : '#0f172a'}
                    fontWeight="700"
                  >
                    {store.shortName}
                  </text>
                </g>

                {/* Distance Pill */}
                <text
                  y="6.2"
                  textAnchor="middle"
                  fontSize="2"
                  fill={isSelected ? '#0f172a' : '#475569'}
                  fontWeight="700"
                >
                  {formatDistance(store.distanceMeters, lang)}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Compliance Hold subtle corner badge if any store is locked */}
        {stores.some((s) => s.status === 'compliance_hold') && (
          <div className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-lg bg-red-600 px-2 py-1 text-[10px] font-bold text-white shadow-sm">
            <ShieldAlert className="h-3 w-3" />
            {t.caregiver.storeLockedHold}
          </div>
        )}
      </div>

      {/* Legend Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50 px-4 py-2 text-[11px] font-semibold text-slate-600">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-slate-900" />
            {t.caregiver.mapLegendYou}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-slate-400" />
            {t.caregiver.mapLegendOut}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-teal-700" />
            {t.caregiver.mapLegendSurplus}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-orange-600" />
            {t.caregiver.mapLegendBackup}
          </span>
        </div>
        <span className="font-mono-nums text-[10px] text-slate-500">
          GPS: 22.7224° N, 88.4810° E
        </span>
      </div>
    </div>
  );
};
