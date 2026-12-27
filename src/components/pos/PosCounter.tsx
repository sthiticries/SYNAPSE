import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertOctagon,
  ArrowRight,
  BellRing,
  CheckCircle2,
  Cpu,
  Plus,
  RefreshCw,
  ScanBarcode,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Tag,
  ThermometerSnowflake,
  TrendingUp,
  Wallet,
  Wifi,
  WifiOff,
  X,
  XCircle,
  Zap,
} from 'lucide-react';
import { useSynapse } from '../../context/SynapseContext';
import { getT } from '../../i18n/translations';
import type { Reservation } from '../../types/synapse';
import { formatDistance, formatINR, toLocalizedDigits } from '../../utils/formatters';

export const PosCounter: React.FC = () => {
  const {
    lang,
    activeReservation,
    walletBalance,
    lastCreditAmount,
    deadCapitalBonus,
    offlineMode,
    offlineQueueCount,
    toggleOfflineMode,
    peerFeed,
    acceptPeerRequest,
    simulateNewPeerQuery,
    verifyAndReleaseEscrow,
    triggerDamagedCartonReroute,
    posBatches,
    applyBatchMarkdown,
    addNewPosBatch,
    forecasts,
    allocateAiForecast,
    setRole,
    setPickupModalOpen,
  } = useSynapse();
  const t = getT(lang);

  const [pinInput, setPinInput] = useState(activeReservation?.pin ?? '4892');
  const [barcodeInput, setBarcodeInput] = useState(activeReservation?.batchCode ?? 'BS-2026-X9');
  const [isScanning, setIsScanning] = useState(false);
  const [scanChecks, setScanChecks] = useState({
    pin: 'pending' as 'pending' | 'pass' | 'fail',
    expiry: 'pending' as 'pending' | 'pass' | 'fail',
    license: 'pending' as 'pending' | 'pass' | 'fail',
    coldChain: 'pending' as 'pending' | 'pass' | 'fail',
  });
  const [creditFlash, setCreditFlash] = useState<number | null>(lastCreditAmount);

  // Exception modal state
  const [exceptionOpen, setExceptionOpen] = useState(false);
  const [exceptionStage, setExceptionStage] = useState(0);
  const [reroutedResult, setReroutedResult] = useState<Reservation | null>(null);

  // Expiry markdown table filter & mini add form
  const [batchFilter, setBatchFilter] = useState<'all' | 'expiring' | 'healthy'>('all');
  const [showAddBatch, setShowAddBatch] = useState(false);
  const [newMedName, setNewMedName] = useState('Atorvastatin 40mg Cardiac');
  const [newBatchCode, setNewBatchCode] = useState('KP-2027-AT4');
  const [newUnits, setNewUnits] = useState(6);
  const [newPrice, setNewPrice] = useState(285);
  const [newExpiryDays, setNewExpiryDays] = useState(45);

  useEffect(() => {
    if (activeReservation && activeReservation.status !== 'verified') {
      setPinInput(activeReservation.pin);
      setBarcodeInput(activeReservation.batchCode);
    }
  }, [activeReservation]);

  useEffect(() => {
    setCreditFlash(lastCreditAmount);
  }, [lastCreditAmount]);

  const handleLaserScan = (customBarcode?: string) => {
    const code = customBarcode ?? (activeReservation?.batchCode || 'BS-2026-X9');
    setBarcodeInput(code);
    setIsScanning(true);
    setScanChecks({ pin: 'pending', expiry: 'pending', license: 'pending', coldChain: 'pending' });

    window.setTimeout(() => {
      setIsScanning(false);
      const isBadTemp = code === 'BS-BAD-TEMP';
      const expectedPin = activeReservation?.pin ?? '4892';
      setScanChecks({
        pin: pinInput.trim() === expectedPin ? 'pass' : 'fail',
        expiry: 'pass',
        license: 'pass',
        coldChain: isBadTemp ? 'fail' : 'pass',
      });
    }, 950);
  };

  const handleVerifySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsScanning(true);
    window.setTimeout(() => {
      setIsScanning(false);
      const res = verifyAndReleaseEscrow(pinInput, barcodeInput);
      if (res.ok) {
        setScanChecks({ pin: 'pass', expiry: 'pass', license: 'pass', coldChain: 'pass' });
        setCreditFlash(res.credited ?? 450);
      } else if (res.reason === 'compliance_hold') {
        setScanChecks({ pin: 'pass', expiry: 'pass', license: 'pass', coldChain: 'fail' });
      } else if (res.reason === 'pin_mismatch') {
        setScanChecks({ pin: 'fail', expiry: 'pending', license: 'pending', coldChain: 'pending' });
      } else {
        setScanChecks({ pin: 'pass', expiry: 'fail', license: 'pass', coldChain: 'fail' });
      }
    }, 700);
  };

  const handleTriggerDamage = () => {
    setExceptionOpen(true);
    setExceptionStage(1);
    window.setTimeout(() => setExceptionStage(2), 650);
    window.setTimeout(() => setExceptionStage(3), 1300);
    window.setTimeout(() => {
      const rr = triggerDamagedCartonReroute();
      setReroutedResult(rr);
      setExceptionStage(4);
    }, 1950);
  };

  const filteredBatches = posBatches.filter((b) => {
    if (batchFilter === 'expiring') return b.expiryDays <= 60;
    if (batchFilter === 'healthy') return b.expiryDays > 60;
    return true;
  });

  const handleAddBatchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    addNewPosBatch({
      medicineName: newMedName,
      batchCode: newBatchCode,
      units: Number(newUnits),
      unitPrice: Number(newPrice),
      expiryDays: Number(newExpiryDays),
      coldChainRequired: false,
    });
    setShowAddBatch(false);
  };

  const statusPill = (st: 'pending' | 'pass' | 'fail') => {
    if (st === 'pass') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-800">
          <CheckCircle2 className="h-3 w-3" />
          {t.pos.passLabel}
        </span>
      );
    }
    if (st === 'fail') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2.5 py-0.5 text-[10px] font-extrabold text-red-800">
          <XCircle className="h-3 w-3" />
          {t.pos.failLabel}
        </span>
      );
    }
    return (
      <span className="rounded-full bg-slate-200 px-2.5 py-0.5 text-[10px] font-bold text-slate-600">
        {t.pos.pendingLabel}
      </span>
    );
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 pb-20">
      {/* POS Terminal Top Header Strip */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="overflow-hidden rounded-3xl bg-slate-900 bg-navy-grid p-5 text-white shadow-lg sm:p-6"
      >
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-500/20 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-teal-200 ring-1 ring-teal-400/30">
                <Cpu className="h-3 w-3" />
                {t.pos.headerBadge}
              </span>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-wider ${
                  offlineMode
                    ? 'bg-amber-500/25 text-amber-200 ring-1 ring-amber-400/40'
                    : 'bg-emerald-500/20 text-emerald-200 ring-1 ring-emerald-400/30'
                }`}
              >
                {offlineMode ? <WifiOff className="h-3 w-3" /> : <Wifi className="h-3 w-3" />}
                {offlineMode ? t.pos.syncStatusOffline : t.pos.syncStatusLive}
              </span>
            </div>

            <h1 className="mt-2.5 font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
              {t.pos.headerTitle}
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-slate-300">{t.pos.headerSubtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Digital Escrow Wallet Card */}
            <div className="min-w-[200px] rounded-2xl border border-teal-500/40 bg-teal-950/70 px-4 py-3 backdrop-blur-xs">
              <div className="flex items-center justify-between text-[11px] font-semibold text-teal-200">
                <span className="inline-flex items-center gap-1.5">
                  <Wallet className="h-3.5 w-3.5" />
                  {t.pos.walletLabel}
                </span>
                {creditFlash && (
                  <span className="rounded bg-emerald-500/30 px-1.5 py-0.5 font-mono-nums text-[10px] font-bold text-emerald-200">
                    +{formatINR(creditFlash, lang)}
                  </span>
                )}
              </div>
              <p className="mt-1 font-mono-nums text-2xl font-extrabold text-white">
                {formatINR(walletBalance, lang)}
              </p>
              <p className="text-[10px] text-teal-300/80">{t.pos.walletSub}</p>
            </div>

            {/* Offline Storm Toggle */}
            <button
              type="button"
              onClick={toggleOfflineMode}
              className={`inline-flex items-center gap-2 rounded-2xl border px-4 py-3 text-xs font-bold transition cursor-pointer ${
                offlineMode
                  ? 'border-emerald-400 bg-emerald-600 text-white hover:bg-emerald-500'
                  : 'border-amber-400/50 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25'
              }`}
            >
              {offlineMode ? <RefreshCw className="h-4 w-4" /> : <WifiOff className="h-4 w-4" />}
              <div className="text-left">
                <p>{offlineMode ? t.pos.reconnectBtn : t.pos.simulateOfflineBtn}</p>
                {offlineMode && (
                  <p className="text-[10px] font-normal opacity-90">
                    {t.pos.queuedCount}: {toLocalizedDigits(offlineQueueCount, lang)}
                  </p>
                )}
              </div>
            </button>
          </div>
        </div>
      </motion.section>

      {/* Automated Escrow Credit Release Celebration Banner */}
      <AnimatePresence>
        {creditFlash !== null && (
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10 }}
            className="mt-5 flex flex-col gap-3 rounded-2xl border border-emerald-300 bg-gradient-to-r from-emerald-600 to-teal-700 p-4 text-white shadow-md sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/20">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <div>
                <h2 className="font-display text-base font-extrabold">
                  {t.pos.creditBannerTitle} (+{formatINR(creditFlash, lang)})
                </h2>
                <p className="text-xs text-emerald-100">{t.pos.creditBannerSub}</p>
              </div>
            </div>
            <div className="rounded-xl bg-white/15 px-4 py-2 text-right font-mono-nums">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-100">
                {t.pos.newBalanceLabel}
              </p>
              <p className="text-xl font-extrabold">{formatINR(walletBalance, lang)}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Primary Workspace: Barcode Verifier (Left) | Live Peer B2B Feed (Right) */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Barcode Verification & License Check Simulator */}
        <section className="space-y-5 lg:col-span-7">
          <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50 px-5 py-3.5">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-700 text-white">
                  <ScanBarcode className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="font-display text-sm font-extrabold text-slate-900">
                    {t.pos.verifySectionTitle}
                  </h2>
                  <p className="text-xs text-slate-500">{t.pos.verifySectionSub}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleLaserScan('BS-BAD-TEMP')}
                className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-bold text-red-700 transition hover:bg-red-100 cursor-pointer"
              >
                <ShieldAlert className="h-3.5 w-3.5" />
                {t.pos.testComplianceFailBtn}
              </button>
            </div>

            <form onSubmit={handleVerifySubmit} className="space-y-4 p-5">
              {/* Laser Scanner Visual Viewport */}
              <div className="relative overflow-hidden rounded-2xl border-2 border-dashed border-teal-300 bg-slate-900 p-4 text-center">
                {isScanning && (
                  <div className="animate-laser-scan absolute left-3 right-3 h-0.5 bg-red-500 shadow-[0_0_12px_3px_rgba(239,68,68,0.85)]" />
                )}
                <div className="mx-auto flex max-w-xs flex-col items-center">
                  {/* Stylized crisp barcode */}
                  <div className="flex h-12 w-full items-stretch justify-center gap-[3px] rounded-lg bg-white px-4 py-2">
                    {[3, 1, 2, 4, 1, 2, 1, 3, 2, 1, 4, 2, 1, 3, 1, 2, 3, 1, 2].map((w, idx) => (
                      <span
                        key={idx}
                        className="bg-slate-900"
                        style={{ width: `${w * 2}px` }}
                      />
                    ))}
                  </div>
                  <p className="mt-2 font-mono-nums text-xs font-bold tracking-[0.2em] text-teal-300">
                    {barcodeInput || 'BS-2026-X9'}
                  </p>
                  {isScanning && (
                    <p className="mt-1 text-[11px] font-bold text-amber-300 animate-pulse">
                      {t.pos.scanningLabel}
                    </p>
                  )}
                </div>
              </div>

              {/* Inputs Row */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <label
                      htmlFor="pos-pin"
                      className="text-xs font-bold text-slate-700"
                    >
                      {t.pos.pinInputLabel}
                    </label>
                    <button
                      type="button"
                      onClick={() => setPinInput(activeReservation?.pin ?? '4892')}
                      className="text-[10px] font-bold text-teal-700 hover:underline cursor-pointer"
                    >
                      {t.pos.autoFillHint}: {activeReservation?.pin ?? '4892'}
                    </button>
                  </div>
                  <input
                    id="pos-pin"
                    type="text"
                    maxLength={4}
                    value={pinInput}
                    onChange={(e) => setPinInput(e.target.value)}
                    placeholder="4892"
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 font-mono-nums text-lg font-extrabold tracking-[0.25em] text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                  />
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <label
                      htmlFor="pos-barcode"
                      className="text-xs font-bold text-slate-700"
                    >
                      {t.pos.barcodeInputLabel}
                    </label>
                    <button
                      type="button"
                      onClick={() => handleLaserScan()}
                      className="text-[10px] font-bold text-teal-700 hover:underline cursor-pointer"
                    >
                      {t.pos.scanBarcodeBtn}
                    </button>
                  </div>
                  <input
                    id="pos-barcode"
                    type="text"
                    value={barcodeInput}
                    onChange={(e) => setBarcodeInput(e.target.value)}
                    placeholder="BS-2026-X9"
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 font-mono-nums text-base font-bold uppercase text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                  />
                </div>
              </div>

              {/* Automated Compliance Checklist */}
              <div className="grid grid-cols-1 gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-3.5 sm:grid-cols-2">
                <div className="flex items-center justify-between gap-2 rounded-xl bg-white px-3 py-2 text-xs font-semibold text-slate-700 ring-1 ring-slate-200/70">
                  <span>{t.pos.checkPin}</span>
                  {statusPill(scanChecks.pin)}
                </div>
                <div className="flex items-center justify-between gap-2 rounded-xl bg-white px-3 py-2 text-xs font-semibold text-slate-700 ring-1 ring-slate-200/70">
                  <span>{t.pos.checkExpiry}</span>
                  {statusPill(scanChecks.expiry)}
                </div>
                <div className="flex items-center justify-between gap-2 rounded-xl bg-white px-3 py-2 text-xs font-semibold text-slate-700 ring-1 ring-slate-200/70">
                  <span>{t.pos.checkLicense}</span>
                  {statusPill(scanChecks.license)}
                </div>
                <div className="flex items-center justify-between gap-2 rounded-xl bg-white px-3 py-2 text-xs font-semibold text-slate-700 ring-1 ring-slate-200/70">
                  <span>{t.pos.checkColdChain}</span>
                  {statusPill(scanChecks.coldChain)}
                </div>
              </div>

              {/* Primary Action: Verify & Release Escrow */}
              <button
                type="submit"
                disabled={isScanning}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-teal-700 px-5 py-3.5 text-sm font-extrabold text-white shadow-md shadow-teal-700/20 transition hover:bg-teal-800 disabled:opacity-70 cursor-pointer"
              >
                <ShieldCheck className="h-5 w-5 shrink-0" />
                <span>{t.pos.verifyPickupBtn}</span>
              </button>

              {/* Emergency Exception Button: Report Damaged Carton */}
              <div className="rounded-2xl border border-orange-200 bg-orange-50/80 p-3.5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-2.5">
                    <AlertOctagon className="mt-0.5 h-5 w-5 shrink-0 text-orange-600" />
                    <div>
                      <p className="text-xs font-extrabold text-orange-950">
                        {t.pos.damageBtn}
                      </p>
                      <p className="text-[11px] text-orange-800">{t.pos.damageSub}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleTriggerDamage}
                    className="shrink-0 rounded-xl bg-orange-600 px-4 py-2.5 text-xs font-extrabold text-white shadow-sm transition hover:bg-orange-700 active:scale-[0.98] cursor-pointer"
                  >
                    🚨 {t.pos.damageBtn}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </section>

        {/* Right Column: Live Peer B2B Exchange Feed + AI Demand Predictor */}
        <aside className="space-y-5 lg:col-span-5">
          {/* Peer B2B Exchange Feed */}
          <div className="rounded-3xl border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-5 py-3.5">
              <div className="flex items-center gap-2">
                <BellRing className="h-4 w-4 text-teal-700" />
                <div>
                  <h2 className="font-display text-sm font-extrabold text-slate-900">
                    {t.pos.feedTitle}
                  </h2>
                  <p className="text-[11px] text-slate-500">{t.pos.feedSubtitle}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={simulateNewPeerQuery}
                className="rounded-lg border border-teal-200 bg-teal-50 px-2.5 py-1 text-[11px] font-bold text-teal-800 transition hover:bg-teal-100 cursor-pointer"
              >
                + {t.pos.simulateInquiryBtn}
              </button>
            </div>

            <div className="max-h-[340px] space-y-2.5 overflow-y-auto p-4">
              <AnimatePresence initial={false}>
                {peerFeed.map((req) => (
                  <motion.div
                    key={req.id}
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className={`rounded-2xl border p-3.5 text-xs ${
                      req.type === 'caregiver_reservation' && req.status === 'pending'
                        ? 'border-teal-400 bg-teal-50/70 ring-1 ring-teal-200'
                        : req.status === 'rerouted'
                          ? 'border-orange-200 bg-orange-50/60'
                          : req.status === 'completed'
                            ? 'border-emerald-200 bg-emerald-50/60'
                            : 'border-slate-200 bg-slate-50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-bold text-slate-900">{req.fromStoreName}</span>
                          {req.pin && (
                            <span className="rounded bg-slate-900 px-1.5 py-0.5 font-mono-nums text-[10px] font-bold text-teal-300">
                              PIN {toLocalizedDigits(req.pin, lang)}
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 font-semibold text-teal-800">
                          {req.medicineName} × {toLocalizedDigits(req.unitsRequested, lang)}
                        </p>
                        <p className="text-[11px] text-slate-500 font-mono-nums">
                          {formatDistance(req.distanceMeters, lang)} • {req.batchCode} • {req.timestamp}
                        </p>
                      </div>
                      <span className="font-mono-nums text-sm font-extrabold text-slate-900">
                        {formatINR(req.offeredAmount, lang)}
                      </span>
                    </div>

                    <div className="mt-2.5 flex items-center justify-between">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                          req.status === 'completed'
                            ? 'bg-emerald-100 text-emerald-800'
                            : req.status === 'rerouted'
                              ? 'bg-orange-100 text-orange-800'
                              : req.status === 'accepted'
                                ? 'bg-teal-100 text-teal-800'
                                : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {req.status}
                      </span>

                      {req.status === 'pending' && (
                        <button
                          type="button"
                          onClick={() => acceptPeerRequest(req.id)}
                          className="rounded-lg bg-teal-700 px-2.5 py-1 text-[11px] font-bold text-white transition hover:bg-teal-800 cursor-pointer"
                        >
                          {t.pos.acceptHoldBtn}
                        </button>
                      )}
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </div>

          {/* Pillar C: AI Demand & Reorder Predictor */}
          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-100 text-indigo-700">
                <TrendingUp className="h-4 w-4" />
              </span>
              <div>
                <h3 className="font-display text-sm font-extrabold text-slate-900">
                  {t.pos.aiTitle}
                </h3>
                <p className="text-[11px] text-slate-500">{t.pos.aiSub}</p>
              </div>
            </div>

            <div className="mt-3.5 space-y-2.5">
              {forecasts.slice(0, 2).map((fc) => (
                <div
                  key={fc.id}
                  className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-900">{fc.medicineName}</span>
                    <span className="rounded-full bg-orange-100 px-2 py-0.5 font-mono-nums text-[10px] font-extrabold text-orange-800">
                      +{toLocalizedDigits(fc.surgePercent, lang)}%
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-600">{fc.driver[lang]}</p>
                  <div className="mt-2 flex items-center justify-between">
                    <span className="text-[10px] font-semibold text-slate-500">
                      {fc.peakWindow}
                    </span>
                    <button
                      type="button"
                      disabled={fc.allocated}
                      onClick={() => allocateAiForecast(fc.id)}
                      className={`rounded-lg px-2.5 py-1 text-[10px] font-bold transition cursor-pointer ${
                        fc.allocated
                          ? 'bg-emerald-100 text-emerald-800 cursor-default'
                          : 'bg-slate-900 text-white hover:bg-teal-700'
                      }`}
                    >
                      {fc.allocated ? t.pos.allocatedBadge : t.pos.allocateBtn}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>

      {/* Pillar B: Automated Expiry Markdown Engine */}
      <section className="mt-6 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
              <Tag className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-display text-base font-extrabold text-slate-900">
                {t.pos.expiryEngineTitle}
              </h2>
              <p className="text-xs text-slate-500">{t.pos.expiryEngineSub}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-xl bg-emerald-50 px-3 py-1.5 text-xs font-extrabold text-emerald-800 ring-1 ring-emerald-200 font-mono-nums">
              {t.pos.deadCapitalLabel}: {formatINR(48200 + deadCapitalBonus, lang)}
            </span>
            <button
              type="button"
              onClick={() => setShowAddBatch(!showAddBatch)}
              className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-teal-700 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              {t.pos.addBatchBtn}
            </button>
          </div>
        </div>

        {/* Optional Add Batch Drawer */}
        <AnimatePresence>
          {showAddBatch && (
            <motion.form
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              onSubmit={handleAddBatchSubmit}
              className="grid grid-cols-2 gap-3 border-b border-slate-200 bg-slate-50 p-4 sm:grid-cols-6"
            >
              <input
                required
                value={newMedName}
                onChange={(e) => setNewMedName(e.target.value)}
                placeholder="Medicine name"
                className="col-span-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold"
              />
              <input
                required
                value={newBatchCode}
                onChange={(e) => setNewBatchCode(e.target.value)}
                placeholder="Batch code"
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono-nums text-xs font-semibold"
              />
              <input
                type="number"
                min={1}
                value={newUnits}
                onChange={(e) => setNewUnits(Number(e.target.value))}
                placeholder="Units"
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono-nums text-xs font-semibold"
              />
              <input
                type="number"
                min={1}
                value={newExpiryDays}
                onChange={(e) => setNewExpiryDays(Number(e.target.value))}
                placeholder="Days left"
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono-nums text-xs font-semibold"
              />
              <button
                type="submit"
                className="rounded-lg bg-teal-700 px-3 py-2 text-xs font-bold text-white hover:bg-teal-800 cursor-pointer"
              >
                Save & Scan
              </button>
            </motion.form>
          )}
        </AnimatePresence>

        {/* Filter Pills */}
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 bg-slate-50/50 px-5 py-2.5">
          {(
            [
              { id: 'all', label: t.pos.filterAll },
              { id: 'expiring', label: t.pos.filterExpiring },
              { id: 'healthy', label: t.pos.filterHealthy },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setBatchFilter(f.id)}
              className={`rounded-lg px-3 py-1 text-xs font-bold transition cursor-pointer ${
                batchFilter === f.id
                  ? 'bg-teal-700 text-white'
                  : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3">{t.pos.colMedicine}</th>
                <th className="px-5 py-3">{t.pos.colExpiry}</th>
                <th className="px-5 py-3">{t.pos.colValue}</th>
                <th className="px-5 py-3 text-right">{t.pos.colAction}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredBatches.map((batch) => {
                const isCritical = batch.expiryDays <= 30;
                const isMarkdownZone = batch.expiryDays <= 60;
                const totalValue = batch.units * batch.unitPrice;
                const pctBar = Math.min(100, Math.round((batch.expiryDays / 120) * 100));
                const discountPrice = Math.round(
                  totalValue * (1 - (batch.recommendedMarkdown || 25) / 100)
                );

                return (
                  <tr key={batch.id} className="hover:bg-slate-50/80 transition">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900">{batch.medicineName}</span>
                        {batch.coldChainRequired && (
                          <ThermometerSnowflake className="h-3.5 w-3.5 text-sky-600" />
                        )}
                      </div>
                      <p className="mt-0.5 font-mono-nums text-[11px] text-slate-500">
                        {batch.batchCode} • {toLocalizedDigits(batch.units, lang)} {t.common.units} • {batch.shelfLocation}
                      </p>
                    </td>

                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2">
                        <span
                          className={`font-mono-nums font-extrabold ${
                            isCritical
                              ? 'text-red-700'
                              : isMarkdownZone
                                ? 'text-amber-700'
                                : 'text-emerald-700'
                          }`}
                        >
                          {toLocalizedDigits(batch.expiryDays, lang)} {t.common.days}
                        </span>
                        <span className="text-[11px] text-slate-400">({batch.expiryDate})</span>
                      </div>
                      <div className="mt-1.5 h-1.5 w-36 overflow-hidden rounded-full bg-slate-200">
                        <div
                          className={`h-full rounded-full ${
                            isCritical
                              ? 'bg-red-600'
                              : isMarkdownZone
                                ? 'bg-amber-500'
                                : 'bg-emerald-500'
                          }`}
                          style={{ width: `${pctBar}%` }}
                        />
                      </div>
                    </td>

                    <td className="px-5 py-3.5 font-mono-nums">
                      <p className="font-bold text-slate-900">{formatINR(totalValue, lang)}</p>
                      {batch.recommendedMarkdown > 0 && (
                        <p className="text-[11px] font-semibold text-emerald-700">
                          B2B Net: {formatINR(discountPrice, lang)}
                        </p>
                      )}
                    </td>

                    <td className="px-5 py-3.5 text-right">
                      {batch.markdownApplied ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-[11px] font-bold text-emerald-800">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {t.pos.markdownAppliedBadge} (-{toLocalizedDigits(batch.recommendedMarkdown || 25, lang)}%)
                        </span>
                      ) : batch.recommendedMarkdown > 0 ? (
                        <button
                          type="button"
                          onClick={() => applyBatchMarkdown(batch.id)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-3 py-1.5 text-[11px] font-bold text-white shadow-xs transition hover:bg-amber-700 cursor-pointer"
                        >
                          <Sparkles className="h-3.5 w-3.5" />
                          {t.pos.applyMarkdownBtn} (-{toLocalizedDigits(batch.recommendedMarkdown, lang)}%)
                        </button>
                      ) : (
                        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-500">
                          Healthy Stock
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Handover Exception & Auto-Reroute Modal */}
      <AnimatePresence>
        {exceptionOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[85] flex items-center justify-center bg-slate-900/75 p-4 backdrop-blur-xs"
            onClick={() => exceptionStage >= 4 && setExceptionOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.93, y: 18 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg overflow-hidden rounded-3xl bg-white shadow-2xl ring-1 ring-red-200"
            >
              <div className="bg-gradient-to-r from-red-600 to-orange-600 px-5 py-4 text-white">
                <div className="flex items-start justify-between">
                  <div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider">
                      <Zap className="h-3 w-3" />
                      {exceptionStage < 4 ? t.pos.exceptionModalSubtitle : t.pos.exceptionDoneTitle}
                    </span>
                    <h3 className="mt-1.5 font-display text-lg font-extrabold">
                      {t.pos.exceptionModalTitle}
                    </h3>
                  </div>
                  {exceptionStage >= 4 && (
                    <button
                      type="button"
                      onClick={() => setExceptionOpen(false)}
                      className="rounded-lg bg-white/15 p-1.5 hover:bg-white/25 cursor-pointer"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>

              <div className="space-y-4 p-5">
                {/* Animated Fail-Safe Execution Timeline */}
                <div className="space-y-2.5 text-xs">
                  {(lang === 'bn'
                    ? [
                        { step: 1, time: '০.৪s', text: 'কাউন্টারে ক্ষতিগ্রস্ত কার্টন সিল চিহ্নিত। ব্যাচ লক।' },
                        { step: 2, time: '১.২s', text: 'শূন্য-পেনাল্টি এস্ক্রো রিফান্ড (<৩ সেকেন্ড) প্রক্রিয়াধীন।' },
                        { step: 3, time: '২.১s', text: 'নিকটবর্তী বিকল্প স্টোর পাওয়া গেছে: বারাসাত হেলথ পয়েন্ট (৬০০ মি, ৩ বক্স)।' },
                        { step: 4, time: '২.৪s', text: '৫% ছাড় ও নতুন পিন ৭৩১৪ সহ অর্ডার অটো-রিরাউট সম্পন্ন!' },
                      ]
                    : lang === 'hi'
                      ? [
                          { step: 1, time: '0.4s', text: 'काउंटर पर क्षतिग्रस्त कार्टन सील चिह्नित। बैच लॉक।' },
                          { step: 2, time: '1.2s', text: 'ज़ीरो-पेनल्टी एस्क्रो रिफ़ंड (<3s) तुरंत जारी।' },
                          { step: 3, time: '2.1s', text: 'बैकअप स्टोर मिला: बारासात हेल्थ पॉइंट (600 मी, 3 बॉक्स)।' },
                          { step: 4, time: '2.4s', text: '5% छूट क्रेडिट और नए पिन 7314 के साथ ऑटो-रीरूट पूर्ण!' },
                        ]
                      : [
                          { step: 1, time: '0.4s', text: 'Damaged carton seal flagged at counter. Batch locked.' },
                          { step: 2, time: '1.2s', text: 'Instant zero-penalty escrow refund triggered (<3s) to caregiver.' },
                          { step: 3, time: '2.1s', text: 'Scanned 500m–600m backup node: Barasat Health Point (3 boxes, 142d).' },
                          { step: 4, time: '2.4s', text: 'Order auto-rerouted with 5% discount credit & new PIN 7314!' },
                        ]
                  ).map((item) => {
                    const done = exceptionStage >= item.step;
                    return (
                      <div
                        key={item.step}
                        className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 transition-all ${
                          done
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
                            : 'border-slate-200 bg-slate-50 text-slate-400'
                        }`}
                      >
                        <span
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono-nums text-[10px] font-bold ${
                            done ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-500'
                          }`}
                        >
                          {done ? <CheckCircle2 className="h-3.5 w-3.5" /> : item.step}
                        </span>
                        <span className="flex-1 font-semibold">{item.text}</span>
                        <span className="font-mono-nums text-[10px] font-bold">{item.time}</span>
                      </div>
                    );
                  })}
                </div>

                {/* Final Receipt Summary */}
                {exceptionStage >= 4 && reroutedResult && (
                  <>
                    <div className="grid grid-cols-2 gap-2.5 rounded-2xl bg-slate-900 p-4 text-xs text-white">
                      <div>
                        <p className="text-[10px] text-slate-400 uppercase">{t.pos.exceptionRefundLabel}</p>
                        <p className="font-mono-nums text-base font-extrabold text-emerald-400">
                          {formatINR(reroutedResult.refundAmount ?? 450, lang)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-slate-400 uppercase">{t.pos.exceptionPenaltyLabel}</p>
                        <p className="font-mono-nums text-base font-extrabold text-teal-300">
                          {formatINR(0, lang)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-slate-400 uppercase">{t.pos.exceptionRerouteLabel}</p>
                        <p className="font-bold">{reroutedResult.storeName} (600m)</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-slate-400 uppercase">{t.pos.exceptionNewPinLabel}</p>
                        <p className="font-mono-nums text-base font-extrabold text-orange-400">
                          {toLocalizedDigits(reroutedResult.pin, lang)} (5% OFF)
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-col gap-2 sm:flex-row">
                      <button
                        type="button"
                        onClick={() => {
                          setExceptionOpen(false);
                          setRole('caregiver');
                          setPickupModalOpen(true);
                        }}
                        className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-teal-800 cursor-pointer"
                      >
                        {t.pos.viewCaregiverPassBtn}
                        <ArrowRight className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setExceptionOpen(false)}
                        className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        {t.caregiver.closeBtn}
                      </button>
                    </div>
                  </>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
