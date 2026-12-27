import React from 'react';
import { motion } from 'framer-motion';
import {
  Activity,
  BarChart3,
  Compass,
  Globe,
  RotateCcw,
  Stethoscope,
  Store,
  Ticket,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { useSynapse } from '../context/SynapseContext';
import { getT } from '../i18n/translations';
import type { Language, Role } from '../types/synapse';
import { toLocalizedDigits } from '../utils/formatters';

const LANG_OPTIONS: { code: Language; label: string; short: string }[] = [
  { code: 'en', label: 'English', short: 'EN' },
  { code: 'bn', label: 'বাংলা', short: 'বাংলা' },
  { code: 'hi', label: 'हिंदी', short: 'हिंदी' },
];

export const Header: React.FC = () => {
  const {
    lang,
    setLang,
    role,
    setRole,
    showGuide,
    setShowGuide,
    resetDemo,
    offlineMode,
    activeReservation,
    setPickupModalOpen,
  } = useSynapse();
  const t = getT(lang);

  const roles: { id: Role; label: string; short: string; icon: React.ReactNode }[] = [
    {
      id: 'caregiver',
      label: t.roles.caregiver,
      short: t.roles.caregiverShort,
      icon: <Stethoscope className="h-4 w-4" />,
    },
    {
      id: 'pos',
      label: t.roles.pos,
      short: t.roles.posShort,
      icon: <Store className="h-4 w-4" />,
    },
    {
      id: 'admin',
      label: t.roles.admin,
      short: t.roles.adminShort,
      icon: <BarChart3 className="h-4 w-4" />,
    },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/90 bg-white/95 backdrop-blur-md shadow-xs">
      {/* Top Slate Navy Utility Bar */}
      <div className="bg-slate-900 text-slate-200">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-1.5 text-xs">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 font-medium text-teal-300">
              <span
                className={`h-2 w-2 rounded-full ${
                  offlineMode ? 'bg-amber-400 animate-pulse' : 'bg-teal-400 animate-pulse'
                }`}
              />
              {offlineMode ? t.nav.offlineMode : t.nav.onlineMode}
            </span>
            <span className="hidden text-slate-500 sm:inline">|</span>
            <span className="hidden text-slate-300 sm:inline">{t.tagline}</span>
          </div>

          <div className="flex items-center gap-2">
            {/* Language Switcher */}
            <div
              className="flex items-center rounded-lg border border-slate-700 bg-slate-800/90 p-0.5"
              role="group"
              aria-label="Language selector"
            >
              <Globe className="mx-1.5 h-3.5 w-3.5 text-teal-400" />
              {LANG_OPTIONS.map((opt) => {
                const active = lang === opt.code;
                return (
                  <button
                    key={opt.code}
                    type="button"
                    onClick={() => setLang(opt.code)}
                    className={`rounded-md px-2 py-0.5 text-[11px] font-semibold transition-all cursor-pointer ${
                      active
                        ? 'bg-teal-600 text-white shadow-xs'
                        : 'text-slate-300 hover:bg-slate-700 hover:text-white'
                    }`}
                  >
                    <span className="hidden sm:inline">{opt.label}</span>
                    <span className="sm:hidden">{opt.short}</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setShowGuide(!showGuide)}
              className={`hidden items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold transition cursor-pointer md:inline-flex ${
                showGuide
                  ? 'border-teal-500/60 bg-teal-900/60 text-teal-200'
                  : 'border-slate-700 bg-slate-800 text-slate-300 hover:text-white'
              }`}
            >
              <Compass className="h-3.5 w-3.5" />
              {t.nav.guideBtn}
            </button>

            <button
              type="button"
              onClick={resetDemo}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2 py-1 text-[11px] font-semibold text-slate-300 transition hover:border-amber-500/60 hover:text-amber-300 cursor-pointer"
              title={t.nav.resetBtn}
            >
              <RotateCcw className="h-3 w-3" />
              <span className="hidden sm:inline">{t.nav.resetBtn}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Nav Bar with Brand & 3-Role Switcher */}
      <div className="mx-auto flex max-w-7xl flex-col gap-2.5 px-4 py-2.5 lg:flex-row lg:items-center lg:justify-between">
        {/* Brand Logo */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-teal-700 to-teal-500 text-white shadow-sm ring-1 ring-teal-600/30">
              <Activity className="h-5 w-5" strokeWidth={2.5} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-display text-lg font-extrabold tracking-tight text-slate-900">
                  SYNAPSE
                </span>
                <span className="rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-bold tracking-wider text-teal-700 ring-1 ring-teal-200 uppercase">
                  LIVE P2P
                </span>
              </div>
              <p className="text-[11px] font-medium text-slate-500 leading-tight">
                {t.brandSubtitle}
              </p>
            </div>
          </div>

          {/* Mobile active PIN shortcut */}
          {activeReservation && (
            <button
              type="button"
              onClick={() => {
                setRole('caregiver');
                setPickupModalOpen(true);
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold text-white shadow-xs lg:hidden cursor-pointer ${
                activeReservation.status === 'rerouted'
                  ? 'bg-orange-600 hover:bg-orange-700'
                  : activeReservation.status === 'verified'
                    ? 'bg-emerald-600'
                    : 'bg-teal-700 hover:bg-teal-800'
              }`}
            >
              <Ticket className="h-3.5 w-3.5" />
              <span className="font-mono-nums">
                {toLocalizedDigits(activeReservation.pin, lang)}
              </span>
            </button>
          )}
        </div>

        {/* Role Switcher Pills */}
        <div className="flex items-center gap-2">
          <nav
            className="grid w-full grid-cols-3 rounded-xl border border-slate-200 bg-slate-100 p-1 lg:flex lg:w-auto"
            aria-label="Interface role switcher"
          >
            {roles.map((item) => {
              const isActive = role === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setRole(item.id)}
                  className={`relative flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-bold transition-colors sm:px-3.5 cursor-pointer ${
                    isActive
                      ? 'text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="activeRolePill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-lg bg-teal-700 shadow-sm"
                    />
                  )}
                  <span className="relative z-10 flex items-center gap-1.5 whitespace-nowrap">
                    {item.icon}
                    <span className="hidden xl:inline">{item.label}</span>
                    <span className="xl:hidden">{item.short}</span>
                  </span>
                </button>
              );
            })}
          </nav>

          {/* Desktop Active Reservation Quick Pill */}
          {activeReservation && (
            <button
              type="button"
              onClick={() => {
                setPickupModalOpen(true);
              }}
              className={`hidden lg:inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold text-white shadow-sm transition cursor-pointer whitespace-nowrap ${
                activeReservation.status === 'rerouted'
                  ? 'bg-orange-600 hover:bg-orange-700 animate-pulse'
                  : activeReservation.status === 'verified'
                    ? 'bg-emerald-600 hover:bg-emerald-700'
                    : 'bg-slate-900 hover:bg-slate-800'
              }`}
            >
              {offlineMode ? (
                <WifiOff className="h-3.5 w-3.5 text-amber-300" />
              ) : (
                <Ticket className="h-3.5 w-3.5 text-teal-300" />
              )}
              <span>{t.nav.activePass}:</span>
              <span className="font-mono-nums tracking-wider">
                {toLocalizedDigits(activeReservation.pin, lang)}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Subtle offline alert ribbon */}
      {offlineMode && (
        <div className="border-t border-amber-200 bg-amber-50 px-4 py-1.5 text-center text-xs font-semibold text-amber-900">
          <span className="inline-flex items-center gap-1.5">
            <WifiOff className="h-3.5 w-3.5 text-amber-600" />
            {t.pos.syncStatusOffline}
          </span>
        </div>
      )}
    </header>
  );
};
