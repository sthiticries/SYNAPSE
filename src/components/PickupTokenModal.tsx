import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Copy,
  MapPin,
  MessageSquare,
  Navigation,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useSynapse } from '../context/SynapseContext';
import { getT } from '../i18n/translations';
import { formatCountdown, formatDistance, formatINR, toLocalizedDigits } from '../utils/formatters';
import { QrTokenSvg } from './QrTokenSvg';

export const PickupTokenModal: React.FC = () => {
  const {
    lang,
    activeReservation,
    pickupModalOpen,
    setPickupModalOpen,
    remainingSeconds,
    stores,
    setRole,
    setGuidedStep,
  } = useSynapse();
  const t = getT(lang);
  const [copied, setCopied] = useState(false);

  if (!activeReservation) return null;

  const store = stores.find((s) => s.id === activeReservation.storeId);
  const routeSteps = store ? store.routeSteps[lang] : [];
  const isRerouted = activeReservation.status === 'rerouted';
  const isVerified = activeReservation.status === 'verified';

  const handleCopy = () => {
    navigator.clipboard?.writeText(activeReservation.pin).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleJumpToPos = () => {
    setPickupModalOpen(false);
    setRole('pos');
    setGuidedStep(3);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const urgencyPercent = Math.min(100, Math.max(0, (remainingSeconds / 900) * 100));

  return (
    <AnimatePresence>
      {pickupModalOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-900/70 p-4 backdrop-blur-xs"
          onClick={() => setPickupModalOpen(false)}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            className="relative max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white shadow-2xl ring-1 ring-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header Strip */}
            <div
              className={`bg-navy-grid px-5 py-4 text-white ${
                isVerified
                  ? 'bg-emerald-700'
                  : isRerouted
                    ? 'bg-orange-600'
                    : 'bg-slate-900'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider">
                    {isVerified ? (
                      <CheckCircle2 className="h-3 w-3" />
                    ) : isRerouted ? (
                      <AlertTriangle className="h-3 w-3" />
                    ) : (
                      <ShieldCheck className="h-3 w-3 text-teal-300" />
                    )}
                    {isVerified
                      ? t.caregiver.smsVerifiedTitle
                      : isRerouted
                        ? t.caregiver.reroutedBannerTitle
                        : t.caregiver.modalTitle}
                  </span>
                  <h2 className="mt-2 font-display text-lg font-extrabold leading-tight">
                    {activeReservation.medicineName}
                  </h2>
                  <p className="mt-0.5 text-xs text-white/80">
                    {activeReservation.storeName} • {formatDistance(activeReservation.storeDistanceMeters, lang)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPickupModalOpen(false)}
                  className="rounded-lg bg-white/10 p-1.5 text-white/90 transition hover:bg-white/20 cursor-pointer"
                  aria-label={t.caregiver.closeBtn}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="space-y-4 p-5">
              {/* Auto-Reroute Refund Receipt Banner */}
              {isRerouted && (
                <div className="rounded-xl border border-orange-200 bg-orange-50 p-3 text-xs text-orange-950">
                  <p className="font-bold">{t.caregiver.reroutedBannerTitle}</p>
                  <p className="mt-0.5 text-orange-800 leading-relaxed">
                    {t.caregiver.reroutedBannerDesc}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2 font-mono-nums text-[11px] font-semibold">
                    <span className="rounded-md bg-white px-2 py-0.5 text-emerald-700 ring-1 ring-emerald-200">
                      {t.caregiver.refundReceipt}: {activeReservation.refundReceiptId} ({formatINR(activeReservation.refundAmount ?? 450, lang)})
                    </span>
                    <span className="rounded-md bg-white px-2 py-0.5 text-orange-700 ring-1 ring-orange-200">
                      {t.caregiver.savedLabel}: {formatINR(activeReservation.originalPrice - activeReservation.lockedAmount, lang)} (5%)
                    </span>
                  </div>
                </div>
              )}

              {/* Verified Success Banner */}
              {isVerified && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
                  <p className="font-bold flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    {t.caregiver.smsVerifiedTitle}
                  </p>
                  <p className="mt-0.5 text-emerald-800">{t.caregiver.smsVerifiedDesc}</p>
                </div>
              )}

              {/* PIN + QR Block */}
              <div className="grid grid-cols-1 items-center gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-[1fr_auto]">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    {t.caregiver.pinLabel}
                  </p>
                  <div className="mt-1 flex items-center gap-3">
                    <span className="font-mono-nums text-4xl font-extrabold tracking-[0.22em] text-slate-900">
                      {toLocalizedDigits(activeReservation.pin, lang)}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopy}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 shadow-xs transition hover:border-teal-400 hover:text-teal-700 cursor-pointer"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      {copied ? t.caregiver.copied : t.caregiver.copyPin}
                    </button>
                  </div>

                  {/* Countdown Progress */}
                  {!isVerified && (
                    <div className="mt-3">
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span className="inline-flex items-center gap-1 text-slate-600">
                          <Clock className="h-3.5 w-3.5 text-orange-600" />
                          {t.caregiver.countdownLabel}
                        </span>
                        <span className="font-mono-nums text-orange-700 font-bold">
                          {formatCountdown(remainingSeconds, lang)}
                        </span>
                      </div>
                      <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                        <div
                          className={`h-full rounded-full transition-all duration-700 ${
                            isRerouted ? 'bg-orange-500' : 'bg-teal-600'
                          }`}
                          style={{ width: `${urgencyPercent}%` }}
                        />
                      </div>
                    </div>
                  )}

                  <div className="mt-3 flex flex-wrap gap-2 text-[11px] font-medium text-slate-600">
                    <span className="rounded-md bg-white px-2 py-0.5 ring-1 ring-slate-200 font-mono-nums">
                      {t.caregiver.batchLabel}: {activeReservation.batchCode}
                    </span>
                    <span className="rounded-md bg-white px-2 py-0.5 ring-1 ring-slate-200 font-mono-nums">
                      {formatINR(activeReservation.lockedAmount, lang)}
                    </span>
                    <span className="rounded-md bg-white px-2 py-0.5 ring-1 ring-slate-200 font-mono-nums">
                      {t.caregiver.txHashLabel}: {activeReservation.txHash}
                    </span>
                  </div>
                </div>

                <div className="flex flex-col items-center">
                  <QrTokenSvg
                    value={`SYNAPSE|${activeReservation.id}|${activeReservation.pin}|${activeReservation.batchCode}`}
                    size={112}
                    accentColor={isRerouted ? '#c2410c' : isVerified ? '#047857' : '#0f172a'}
                  />
                  <span className="mt-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                    QR Fast-Lane
                  </span>
                </div>
              </div>

              {/* SMS Confirmation Preview */}
              <div className="flex items-start gap-2.5 rounded-xl border border-teal-200 bg-teal-50/70 p-3 text-xs">
                <MessageSquare className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />
                <div>
                  <p className="font-bold text-teal-900">{t.caregiver.smsPreviewLabel}</p>
                  <p className="mt-0.5 font-mono-nums text-[11px] text-teal-800 leading-relaxed">
                    "SYNAPSE: {formatINR(activeReservation.lockedAmount, lang)} locked at{' '}
                    {activeReservation.storeName} ({formatDistance(activeReservation.storeDistanceMeters, lang)}). Batch{' '}
                    {activeReservation.batchCode}. Show PIN {activeReservation.pin} within 15 min."
                  </p>
                </div>
              </div>

              {/* Step-by-Step Walking Route */}
              <div>
                <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-700">
                  <Navigation className="h-3.5 w-3.5 text-teal-700" />
                  {t.caregiver.routeTitle} ({activeReservation.storeWalkMins} min)
                </h3>
                <ol className="mt-2 space-y-2">
                  {routeSteps.map((step, i) => (
                    <li
                      key={i}
                      className="flex items-start gap-2.5 rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-xs text-slate-700"
                    >
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-teal-700 text-[10px] font-bold text-white font-mono-nums">
                        {toLocalizedDigits(i + 1, lang)}
                      </span>
                      <span className="leading-relaxed">{step}</span>
                    </li>
                  ))}
                </ol>
                {store && (
                  <p className="mt-2 flex items-center gap-1.5 text-[11px] text-slate-500">
                    <MapPin className="h-3.5 w-3.5 text-slate-400" />
                    {store.address} • {store.phone}
                  </p>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col gap-2 pt-1 sm:flex-row">
                {!isVerified && (
                  <button
                    type="button"
                    onClick={handleJumpToPos}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-teal-800 cursor-pointer"
                  >
                    {t.caregiver.openPosBtn}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setPickupModalOpen(false)}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 cursor-pointer"
                >
                  {t.caregiver.closeBtn}
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
