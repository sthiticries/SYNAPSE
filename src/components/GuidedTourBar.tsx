import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, CheckCircle2, Compass, X } from 'lucide-react';
import { useSynapse } from '../context/SynapseContext';
import { getT } from '../i18n/translations';
import type { Role } from '../types/synapse';
import { toLocalizedDigits } from '../utils/formatters';

const STEP_ROLE_MAP: Record<number, Role> = {
  1: 'caregiver',
  2: 'caregiver',
  3: 'pos',
  4: 'pos',
  5: 'admin',
};

const STEP_TIMES: Record<number, string> = {
  1: '12s',
  2: '8s',
  3: '22s',
  4: '45s',
  5: '15s',
};

export const GuidedTourBar: React.FC = () => {
  const {
    lang,
    guidedStep,
    setGuidedStep,
    showGuide,
    setShowGuide,
    setRole,
    activeReservation,
    setPickupModalOpen,
    lockEscrowReservation,
  } = useSynapse();
  const t = getT(lang);

  const steps = [1, 2, 3, 4, 5] as const;
  const currentMeta = t.guide.steps[guidedStep as 1 | 2 | 3 | 4 | 5];

  const handleSelectStep = (step: number) => {
    setGuidedStep(step);
    const targetRole = STEP_ROLE_MAP[step];
    setRole(targetRole);
    if (step === 2) {
      if (activeReservation) {
        setPickupModalOpen(true);
      } else {
        lockEscrowReservation('formoterol-12', 'barasat-medico');
      }
    }
    if (step === 3 || step === 4) {
      setPickupModalOpen(false);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <AnimatePresence>
      {showGuide && (
        <motion.section
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
          transition={{ duration: 0.2 }}
          className="border-b border-teal-200/80 bg-gradient-to-r from-teal-50 via-white to-orange-50/40"
        >
          <div className="mx-auto max-w-7xl px-4 py-3">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-teal-700 text-white">
                  <Compass className="h-3.5 w-3.5" />
                </span>
                <span className="text-xs font-bold uppercase tracking-wider text-teal-900">
                  {t.guide.bannerTitle}
                </span>
                <span className="hidden rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-600 ring-1 ring-slate-200 sm:inline">
                  {t.guide.stepOf} {toLocalizedDigits(guidedStep, lang)} / {toLocalizedDigits(5, lang)}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold text-slate-500 transition hover:bg-slate-200/70 hover:text-slate-800 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
                {t.guide.hide}
              </button>
            </div>

            {/* 5-Step Clickable Timeline */}
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-5">
              {steps.map((num) => {
                const isActive = guidedStep === num;
                const isDone = guidedStep > num;
                const meta = t.guide.steps[num];
                return (
                  <button
                    key={num}
                    type="button"
                    onClick={() => handleSelectStep(num)}
                    className={`group flex items-start gap-2 rounded-lg border p-2 text-left transition-all cursor-pointer ${
                      isActive
                        ? 'border-teal-600 bg-white shadow-sm ring-1 ring-teal-500/20'
                        : isDone
                          ? 'border-teal-200 bg-teal-50/70 hover:bg-white'
                          : 'border-slate-200 bg-white/70 hover:border-teal-300 hover:bg-white'
                    }`}
                  >
                    <span
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold font-mono-nums ${
                        isActive
                          ? 'bg-teal-700 text-white'
                          : isDone
                            ? 'bg-emerald-600 text-white'
                            : 'bg-slate-200 text-slate-700 group-hover:bg-teal-100 group-hover:text-teal-800'
                      }`}
                    >
                      {isDone ? (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      ) : (
                        toLocalizedDigits(num, lang)
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p
                        className={`truncate text-[11px] font-bold ${
                          isActive ? 'text-teal-900' : 'text-slate-700'
                        }`}
                      >
                        {meta.title}
                      </p>
                      <p className="text-[10px] font-medium text-slate-400">
                        ~{STEP_TIMES[num]} • {STEP_ROLE_MAP[num].toUpperCase()}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Active Step Guidance Prompt */}
            <div className="mt-2.5 flex flex-col gap-2 rounded-lg bg-slate-900 px-3 py-2 text-xs text-slate-100 sm:flex-row sm:items-center sm:justify-between">
              <p className="leading-relaxed">
                <strong className="text-teal-300 mr-1.5">
                  {toLocalizedDigits(guidedStep, lang)}. {currentMeta.title}:
                </strong>
                {currentMeta.desc}
              </p>
              <div className="flex shrink-0 items-center gap-1.5">
                {guidedStep < 5 && (
                  <button
                    type="button"
                    onClick={() => handleSelectStep(guidedStep + 1)}
                    className="inline-flex items-center gap-1 rounded-md bg-teal-600 px-2.5 py-1 text-[11px] font-bold text-white transition hover:bg-teal-500 cursor-pointer"
                  >
                    {t.guide.nextStep}
                    <ArrowRight className="h-3 w-3" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </motion.section>
      )}
    </AnimatePresence>
  );
};
