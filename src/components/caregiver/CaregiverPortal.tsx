import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  Ambulance,
  CalendarClock,
  Camera,
  CheckCircle2,
  Clock,
  FileSearch,
  Lock,
  MapPin,
  Mic,
  PhoneCall,
  Search,
  ShieldCheck,
  Sparkles,
  ThermometerSnowflake,
  Ticket,
  X,
  Zap,
} from 'lucide-react';
import { useSynapse } from '../../context/SynapseContext';
import { getT } from '../../i18n/translations';
import type { ClusterId } from '../../types/synapse';
import { formatDistance, formatINR, formatMinutes, toLocalizedDigits } from '../../utils/formatters';
import { InventoryRadarMap } from './InventoryRadarMap';

export const CaregiverPortal: React.FC = () => {
  const {
    lang,
    stores,
    medicines,
    selectedCluster,
    setSelectedCluster,
    selectedMedicineId,
    setSelectedMedicineId,
    selectedStoreId,
    setSelectedStoreId,
    activeReservation,
    setPickupModalOpen,
    lockEscrowReservation,
    pushToast,
  } = useSynapse();
  const t = getT(lang);

  const [query, setQuery] = useState('Formoterol 12mcg Inhaler');
  const [showDropdown, setShowDropdown] = useState(false);
  const [radiusMeters, setRadiusMeters] = useState<number>(1000);
  const [sortBy, setSortBy] = useState<'nearest' | 'expiry' | 'price'>('nearest');
  const [rxScanning, setRxScanning] = useState(false);
  const [voiceActive, setVoiceActive] = useState(false);
  const [sosOpen, setSosOpen] = useState(false);
  const [callbackDone, setCallbackDone] = useState(false);

  const activeMedicine =
    medicines.find((m) => m.id === selectedMedicineId) ?? medicines[0];

  const matchingMedicines = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return medicines;
    return medicines.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        m.genericName.toLowerCase().includes(q) ||
        m.emergencyTags.some((tag) => tag.toLowerCase().includes(q)) ||
        m.symptoms.some(
          (sym) =>
            sym.en.toLowerCase().includes(q) ||
            sym.bn.toLowerCase().includes(q) ||
            sym.hi.toLowerCase().includes(q)
        )
    );
  }, [medicines, query]);

  const visibleStores = useMemo(() => {
    const filtered = stores.filter((s) => {
      const clusterOk = selectedCluster === 'all' || s.cluster === selectedCluster;
      const distOk = s.distanceMeters <= radiusMeters;
      return clusterOk && distOk;
    });
    const list = filtered.length > 0 ? filtered : stores.filter((s) => selectedCluster === 'all' || s.cluster === selectedCluster);
    return [...list].sort((a, b) => {
      const sa = activeMedicine.stockByStore[a.id];
      const sb = activeMedicine.stockByStore[b.id];
      if (sortBy === 'expiry') return (sb?.expiryDays ?? 0) - (sa?.expiryDays ?? 0);
      if (sortBy === 'price') {
        const pa = activeMedicine.synapsePrice * (1 - (sa?.markdownPercent ?? 0) / 100);
        const pb = activeMedicine.synapsePrice * (1 - (sb?.markdownPercent ?? 0) / 100);
        return pa - pb;
      }
      return a.distanceMeters - b.distanceMeters;
    });
  }, [activeMedicine, radiusMeters, selectedCluster, sortBy, stores]);

  const selectedStore =
    stores.find((s) => s.id === selectedStoreId) ??
    visibleStores.find((s) => (activeMedicine.stockByStore[s.id]?.units ?? 0) > 0) ??
    visibleStores[0];

  const selectedStock = selectedStore ? activeMedicine.stockByStore[selectedStore.id] : null;
  const effectiveMarkdown = selectedStock?.markdownPercent ?? 0;
  const finalPrice = Number(
    (activeMedicine.synapsePrice * (1 - effectiveMarkdown / 100)).toFixed(2)
  );
  const canReserve =
    !!selectedStore &&
    !!selectedStock &&
    selectedStock.units > 0 &&
    selectedStore.status !== 'compliance_hold';

  const quickSymptomChips = [
    { label: lang === 'bn' ? 'শ্বাসকষ্ট / হাঁপানি' : lang === 'hi' ? 'सांस फूलना / अस्थमा' : 'Breathlessness / Asthma', medId: 'formoterol-12' },
    { label: lang === 'bn' ? 'আইভি / ট্রমা' : lang === 'hi' ? 'आईवी / ट्रॉमा' : 'IV / Trauma', medId: 'iv-parenteral-dns' },
    { label: lang === 'bn' ? 'শিশুর জ্বর' : lang === 'hi' ? 'बच्चों का बुखार' : 'Pediatric Drops', medId: 'pediatric-drops' },
    { label: lang === 'bn' ? 'ইনসুলিন (কোল্ড-চেইন)' : lang === 'hi' ? 'इंसुलिन (कोल्ड-चेन)' : 'Insulin (Cold-Chain)', medId: 'insulin-glargine' },
    { label: lang === 'bn' ? 'হৃদরোগ জরুরী' : lang === 'hi' ? 'हृदय आपातकाल' : 'Cardiac Emergency', medId: 'enoxaparin-40' },
  ];

  const handleSelectMedicine = (medId: string) => {
    const med = medicines.find((m) => m.id === medId);
    if (!med) return;
    setSelectedMedicineId(medId);
    setQuery(med.name);
    setShowDropdown(false);
    // Auto-select nearest in-stock store in current cluster
    const candidate = stores
      .filter((s) => (selectedCluster === 'all' || s.cluster === selectedCluster))
      .sort((a, b) => a.distanceMeters - b.distanceMeters)
      .find((s) => (med.stockByStore[s.id]?.units ?? 0) > 0 && s.status !== 'compliance_hold');
    if (candidate) setSelectedStoreId(candidate.id);
  };

  const handleRxScan = () => {
    setRxScanning(true);
    window.setTimeout(() => {
      setRxScanning(false);
      handleSelectMedicine('formoterol-12');
      pushToast(
        'Prescription OCR Matched!',
        'teal',
        'Detected: Formoterol 12mcg Inhaler • 2 verified surplus boxes found 400m away.'
      );
    }, 1100);
  };

  const handleVoiceSearch = () => {
    setVoiceActive(true);
    window.setTimeout(() => {
      setVoiceActive(false);
      handleSelectMedicine('formoterol-12');
      pushToast('Voice Query Processed', 'teal', 'Searching nearby stock for Formoterol 12mcg Inhaler.');
    }, 1200);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 pb-24">
      {/* Hero Emergency Search Banner */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-3xl bg-slate-900 bg-navy-grid p-5 text-white shadow-lg sm:p-7"
      >
        <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-teal-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-16 left-20 h-48 w-48 rounded-full bg-orange-500/15 blur-3xl" />

        <div className="relative z-10">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-500/20 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-teal-200 ring-1 ring-teal-400/30">
              <Zap className="h-3.5 w-3.5" />
              {t.caregiver.heroBadge}
            </span>

            {activeReservation && (
              <button
                type="button"
                onClick={() => setPickupModalOpen(true)}
                className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-bold text-white shadow-md transition cursor-pointer ${
                  activeReservation.status === 'rerouted'
                    ? 'bg-orange-600 hover:bg-orange-500'
                    : activeReservation.status === 'verified'
                      ? 'bg-emerald-600 hover:bg-emerald-500'
                      : 'bg-teal-600 hover:bg-teal-500'
                }`}
              >
                <Ticket className="h-3.5 w-3.5" />
                {t.caregiver.alreadyReserved} ({toLocalizedDigits(activeReservation.pin, lang)})
              </button>
            )}
          </div>

          <h1 className="mt-3 font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
            {t.caregiver.heroTitle}
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-300 leading-relaxed">
            {t.caregiver.heroSubtitle}
          </p>

          {/* Search Bar + Autocomplete + OCR & Voice */}
          <div className="relative mt-5">
            <div className="flex flex-col gap-2 rounded-2xl bg-white p-2 shadow-xl ring-1 ring-white/20 sm:flex-row sm:items-center">
              <div className="relative flex flex-1 items-center gap-2 px-2">
                <Search className="h-5 w-5 shrink-0 text-teal-700" />
                <input
                  type="text"
                  value={query}
                  onFocus={() => setShowDropdown(true)}
                  onBlur={() => window.setTimeout(() => setShowDropdown(false), 180)}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setShowDropdown(true);
                  }}
                  placeholder={t.caregiver.searchPlaceholder}
                  className="w-full bg-transparent py-2 text-sm font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => {
                      setQuery('');
                      setShowDropdown(true);
                    }}
                    className="rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                    aria-label="Clear search"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1.5 border-t border-slate-100 pt-2 sm:border-l sm:border-t-0 sm:pl-2 sm:pt-0">
                <button
                  type="button"
                  onClick={handleVoiceSearch}
                  className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition sm:flex-none cursor-pointer ${
                    voiceActive
                      ? 'border-orange-400 bg-orange-50 text-orange-700 animate-pulse'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-teal-300 hover:text-teal-700'
                  }`}
                >
                  <Mic className="h-3.5 w-3.5" />
                  <span className="hidden md:inline">
                    {voiceActive ? t.caregiver.voiceListening : t.caregiver.voiceBtn}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={handleRxScan}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 transition hover:border-teal-300 hover:text-teal-700 sm:flex-none cursor-pointer"
                >
                  <Camera className="h-3.5 w-3.5" />
                  <span className="whitespace-nowrap">
                    {rxScanning ? t.caregiver.rxScanning : t.caregiver.rxUploadBtn}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (matchingMedicines[0]) handleSelectMedicine(matchingMedicines[0].id);
                  }}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-teal-600 cursor-pointer"
                >
                  {t.caregiver.searchBtn}
                </button>
              </div>
            </div>

            {/* Instant Autocomplete Dropdown */}
            <AnimatePresence>
              {showDropdown && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 4 }}
                  className="absolute left-0 right-0 top-full z-30 mt-2 max-h-72 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-2 shadow-2xl"
                >
                  {matchingMedicines.length === 0 ? (
                    <p className="p-3 text-center text-xs text-slate-500">{t.common.noResults}</p>
                  ) : (
                    matchingMedicines.map((med) => {
                      const totalNearby = Object.values(med.stockByStore).reduce(
                        (sum, e) => sum + e.units,
                        0
                      );
                      return (
                        <button
                          key={med.id}
                          type="button"
                          onMouseDown={() => handleSelectMedicine(med.id)}
                          className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition cursor-pointer ${
                            med.id === selectedMedicineId
                              ? 'bg-teal-50 ring-1 ring-teal-200'
                              : 'hover:bg-slate-50'
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-slate-900">
                              {med.name}
                            </p>
                            <p className="truncate text-xs text-slate-500">{med.genericName}</p>
                          </div>
                          <div className="shrink-0 text-right">
                            <p className="font-mono-nums text-xs font-bold text-teal-700">
                              {formatINR(med.synapsePrice, lang)}
                            </p>
                            <p className="text-[10px] font-semibold text-emerald-700">
                              {toLocalizedDigits(totalNearby, lang)} {t.common.units}
                            </p>
                          </div>
                        </button>
                      );
                    })
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Emergency Symptom Quick Chips */}
          <div className="mt-3.5 flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-semibold text-slate-400">
              {t.caregiver.quickSymptoms}
            </span>
            {quickSymptomChips.map((chip) => {
              const isSelected = selectedMedicineId === chip.medId;
              return (
                <button
                  key={chip.medId}
                  type="button"
                  onClick={() => handleSelectMedicine(chip.medId)}
                  className={`rounded-full px-3 py-1 text-[11px] font-bold transition cursor-pointer ${
                    isSelected
                      ? 'bg-orange-500 text-white shadow-xs'
                      : 'bg-white/10 text-slate-200 hover:bg-white/20'
                  }`}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>
        </div>
      </motion.section>

      {/* Auto-Rerouted Banner (Visible right on Caregiver Home if POS triggered it!) */}
      <AnimatePresence>
        {activeReservation?.status === 'rerouted' && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="mt-5 flex flex-col gap-3 rounded-2xl border border-orange-300 bg-orange-50 p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-600 text-white">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-extrabold text-orange-950">
                  {t.caregiver.reroutedBannerTitle}
                </h2>
                <p className="mt-0.5 text-xs text-orange-900 leading-relaxed">
                  {t.caregiver.reroutedBannerDesc}
                </p>
                <div className="mt-2 flex flex-wrap gap-2 text-[11px] font-bold font-mono-nums">
                  <span className="rounded-md bg-white px-2 py-0.5 text-emerald-700 ring-1 ring-emerald-200">
                    {formatINR(activeReservation.refundAmount ?? 450, lang)} Refunded (2.4s)
                  </span>
                  <span className="rounded-md bg-white px-2 py-0.5 text-orange-700 ring-1 ring-orange-200">
                    New PIN: {toLocalizedDigits(activeReservation.pin, lang)} • {activeReservation.storeName} (600m)
                  </span>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setPickupModalOpen(true)}
              className="shrink-0 rounded-xl bg-orange-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-orange-700 cursor-pointer"
            >
              {t.caregiver.alreadyReserved} →
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Filter Controls Bar */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-slate-500">{t.caregiver.clusterLabel}:</span>
          {(
            [
              { id: 'barasat', label: 'Barasat' },
              { id: 'howrah', label: 'Howrah' },
              { id: 'sector5', label: 'Sector 5' },
              { id: 'all', label: t.caregiver.allClusters },
            ] as { id: ClusterId | 'all'; label: string }[]
          ).map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => {
                setSelectedCluster(c.id);
                const firstStore = stores.find(
                  (s) =>
                    (c.id === 'all' || s.cluster === c.id) &&
                    (activeMedicine.stockByStore[s.id]?.units ?? 0) > 0
                );
                if (firstStore) setSelectedStoreId(firstStore.id);
              }}
              className={`rounded-lg px-2.5 py-1 text-xs font-bold transition cursor-pointer ${
                selectedCluster === c.id
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs">
            <span className="font-bold text-slate-500">{t.caregiver.radiusLabel}:</span>
            {[500, 1000].map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRadiusMeters(r)}
                className={`rounded-lg px-2.5 py-1 font-mono-nums text-xs font-bold transition cursor-pointer ${
                  radiusMeters === r
                    ? 'bg-teal-700 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {formatDistance(r, lang)}
              </button>
            ))}
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'nearest' | 'expiry' | 'price')}
            aria-label="Sort pharmacies"
            className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-bold text-slate-700 focus:border-teal-500 focus:outline-none cursor-pointer"
          >
            <option value="nearest">{t.caregiver.sortNearest}</option>
            <option value="expiry">{t.caregiver.sortExpiry}</option>
            <option value="price">{t.caregiver.sortPrice}</option>
          </select>
        </div>
      </div>

      {/* Main 2-Column Workspace: Map + Store List (Left) | Escrow Reservation Card (Right) */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-7">
          {/* Selected Medicine Meta Strip */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-teal-200/80 bg-teal-50/70 px-4 py-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-base font-extrabold text-slate-900">
                  {activeMedicine.name}
                </h2>
                {activeMedicine.coldChainRequired && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-bold text-sky-800">
                    <ThermometerSnowflake className="h-3 w-3" />
                    2–8°C
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-600">
                {activeMedicine.genericName} • {activeMedicine.dosageForm}
              </p>
            </div>
            <div className="text-right">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                MRP <span className="line-through font-mono-nums">{formatINR(activeMedicine.mrp, lang)}</span>
              </p>
              <p className="font-mono-nums text-lg font-extrabold text-teal-800">
                {formatINR(activeMedicine.synapsePrice, lang)}
              </p>
            </div>
          </div>

          {/* Live Interactive 500m Radar Map */}
          <InventoryRadarMap
            stores={visibleStores}
            medicine={activeMedicine}
            radiusMeters={radiusMeters}
            selectedStoreId={selectedStore?.id ?? ''}
            onSelectStore={(id) => setSelectedStoreId(id)}
          />

          {/* Pharmacy Cards List */}
          <div className="space-y-3">
            {visibleStores.map((store) => {
              const stock = activeMedicine.stockByStore[store.id];
              const units = stock?.units ?? 0;
              const isOut = units === 0;
              const isHold = store.status === 'compliance_hold';
              const isSelected = store.id === selectedStore?.id;
              const isReroutedStore =
                activeReservation?.status === 'rerouted' &&
                activeReservation.storeId === store.id;
              const discountPct = stock?.markdownPercent ?? 0;
              const storePrice = Number(
                (activeMedicine.synapsePrice * (1 - discountPct / 100)).toFixed(2)
              );

              return (
                <motion.div
                  key={store.id}
                  layout
                  onClick={() => setSelectedStoreId(store.id)}
                  className={`relative rounded-2xl border p-4 transition-all cursor-pointer ${
                    isSelected
                      ? isReroutedStore
                        ? 'border-orange-500 bg-orange-50/40 shadow-md ring-2 ring-orange-200'
                        : 'border-teal-600 bg-white shadow-md ring-2 ring-teal-500/20'
                      : isOut
                        ? 'border-slate-200 bg-slate-50/80 opacity-85 hover:opacity-100'
                        : 'border-slate-200 bg-white hover:border-teal-300 hover:shadow-xs'
                  }`}
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display text-sm font-extrabold text-slate-900">
                          {store.name}
                        </h3>
                        {isHold ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2.5 py-0.5 text-[10px] font-bold text-red-800">
                            <AlertTriangle className="h-3 w-3" />
                            {t.caregiver.storeLockedHold}
                          </span>
                        ) : isOut ? (
                          <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-[10px] font-bold text-rose-800">
                            {t.caregiver.outOfStockBadge} ({t.caregiver.zeroUnits})
                          </span>
                        ) : isReroutedStore ? (
                          <span className="rounded-full bg-orange-600 px-2.5 py-0.5 text-[10px] font-bold text-white">
                            {t.caregiver.backupBadge} • 5% OFF
                          </span>
                        ) : store.distanceMeters <= 500 ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800">
                            <CheckCircle2 className="h-3 w-3" />
                            {t.caregiver.inStockBadge}
                          </span>
                        ) : (
                          <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold text-amber-800">
                            {t.caregiver.backupBadge}
                          </span>
                        )}

                        {discountPct > 0 && !isOut && (
                          <span className="rounded-full bg-orange-100 px-2 py-0.5 text-[10px] font-bold text-orange-800">
                            {t.caregiver.markdownTag} -{toLocalizedDigits(discountPct, lang)}%
                          </span>
                        )}
                      </div>

                      <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                        {store.address}
                      </p>

                      {/* Badges */}
                      <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                        <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-slate-700 font-mono-nums">
                          {formatDistance(store.distanceMeters, lang)} • {formatMinutes(store.walkMins, lang)} {t.caregiver.walkLabel}
                        </span>

                        {!isOut && stock && (
                          <>
                            <span className="inline-flex items-center gap-1 rounded-md bg-teal-50 px-2 py-0.5 text-teal-800 font-mono-nums">
                              <CalendarClock className="h-3 w-3" />
                              {t.caregiver.expiryLabel}: {toLocalizedDigits(stock.expiryDays, lang)} {t.caregiver.daysLeft}
                            </span>
                            <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-slate-700 font-mono-nums">
                              {stock.batchCode}
                            </span>
                          </>
                        )}

                        <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-emerald-700">
                          <ShieldCheck className="h-3 w-3" />
                          {t.caregiver.licenseVerified}
                        </span>

                        <span
                          className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-mono-nums ${
                            store.isColdChainOk
                              ? 'bg-sky-50 text-sky-700'
                              : 'bg-red-100 text-red-700'
                          }`}
                        >
                          <ThermometerSnowflake className="h-3 w-3" />
                          {store.storageTempC}°C
                        </span>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center justify-between gap-3 border-t border-slate-100 pt-2 sm:flex-col sm:items-end sm:border-0 sm:pt-0">
                      <div className="text-left sm:text-right">
                        <p className="font-mono-nums text-base font-extrabold text-slate-900">
                          {isOut ? '—' : formatINR(storePrice, lang)}
                        </p>
                        <p
                          className={`text-xs font-bold ${
                            isOut ? 'text-rose-600' : 'text-teal-700'
                          }`}
                        >
                          {isOut
                            ? t.caregiver.zeroUnits
                            : `${toLocalizedDigits(units, lang)} ${
                                units === 1 ? t.caregiver.boxLeft : t.caregiver.boxesLeft
                              }`}
                        </p>
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>

        {/* Right Sticky Column: 1-Tap Escrow Card + Substitutes + Speed Comparison */}
        <div className="space-y-5 lg:col-span-5">
          {/* 1-Tap Escrow Reservation Card */}
          <div className="sticky top-28 space-y-5">
            <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-lg">
              <div className="bg-gradient-to-r from-teal-800 to-teal-600 px-5 py-4 text-white">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-teal-100">
                    <Lock className="h-3.5 w-3.5" />
                    {t.caregiver.reserveCardTitle}
                  </span>
                  <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-bold">
                    15-Min Hold
                  </span>
                </div>
                <h3 className="mt-2 font-display text-lg font-extrabold leading-snug">
                  {activeMedicine.name}
                </h3>
                {selectedStore && (
                  <p className="mt-0.5 text-xs text-teal-100">
                    {selectedStore.name} • {formatDistance(selectedStore.distanceMeters, lang)} ({formatMinutes(selectedStore.walkMins, lang)} {t.caregiver.walkLabel})
                  </p>
                )}
              </div>

              <div className="space-y-4 p-5">
                {canReserve && selectedStock && selectedStore ? (
                  <>
                    {/* Price Breakdown */}
                    <div className="space-y-2.5 rounded-2xl bg-slate-50 p-4 text-sm">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-600">{t.caregiver.medicineCost}</span>
                        <span className="font-mono-nums font-bold text-slate-900">
                          {formatINR(finalPrice, lang)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-600">{t.caregiver.escrowDeposit}</span>
                        <span className="font-mono-nums font-bold text-emerald-700">
                          {formatINR(0, lang)}
                        </span>
                      </div>
                      <div className="border-t border-slate-200 pt-2 flex items-center justify-between">
                        <span className="font-bold text-slate-900">
                          {lang === 'bn' ? 'মোট এস্ক্রো লক' : lang === 'hi' ? 'कुल एस्क्रो लॉक' : 'Total Escrow Lock'}
                        </span>
                        <span className="font-mono-nums text-xl font-extrabold text-teal-800">
                          {formatINR(finalPrice, lang)}
                        </span>
                      </div>
                    </div>

                    {/* Safety Checks Preview */}
                    <div className="grid grid-cols-2 gap-2 text-[11px] font-semibold">
                      <div className="flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-2.5 py-2 text-emerald-800">
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                        <span>
                          {t.caregiver.expiryLabel}: {toLocalizedDigits(selectedStock.expiryDays, lang)}d (&gt;60d)
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50 px-2.5 py-2 text-teal-800">
                        <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">{selectedStore.licenseNo}</span>
                      </div>
                    </div>

                    <p className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                      <Sparkles className="h-3.5 w-3.5 shrink-0 text-teal-600" />
                      {t.caregiver.refundableNote}
                    </p>

                    <button
                      type="button"
                      onClick={() => lockEscrowReservation(activeMedicine.id, selectedStore.id)}
                      className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-teal-700 to-teal-600 px-5 py-3.5 text-sm font-extrabold text-white shadow-md shadow-teal-700/20 transition hover:from-teal-800 hover:to-teal-700 active:scale-[0.99] cursor-pointer"
                    >
                      <Lock className="h-4 w-4 shrink-0" />
                      <span>
                        {t.caregiver.lockEscrowCta} — {formatINR(finalPrice, lang)}
                      </span>
                    </button>

                    {activeReservation && (
                      <button
                        type="button"
                        onClick={() => setPickupModalOpen(true)}
                        className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-bold text-slate-700 transition hover:border-teal-400 hover:text-teal-800 cursor-pointer"
                      >
                        <Ticket className="h-4 w-4 text-teal-700" />
                        {t.caregiver.alreadyReserved} — PIN{' '}
                        <span className="font-mono-nums">{toLocalizedDigits(activeReservation.pin, lang)}</span>
                      </button>
                    )}
                  </>
                ) : (
                  <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-center text-xs text-amber-900">
                    <AlertTriangle className="mx-auto mb-2 h-6 w-6 text-amber-600" />
                    <p className="font-bold">{t.caregiver.selectStorePrompt}</p>
                    <button
                      type="button"
                      onClick={() => {
                        const available = stores.find(
                          (s) =>
                            (activeMedicine.stockByStore[s.id]?.units ?? 0) > 0 &&
                            s.status !== 'compliance_hold'
                        );
                        if (available) setSelectedStoreId(available.id);
                      }}
                      className="mt-3 rounded-lg bg-teal-700 px-3 py-1.5 font-bold text-white hover:bg-teal-800 cursor-pointer"
                    >
                      Auto-Select Nearest Surplus
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Generic Substitutes Card */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-700">
                <FileSearch className="h-3.5 w-3.5 text-teal-700" />
                {t.caregiver.substitutesTitle}
              </h4>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {activeMedicine.substitutes.map((sub) => (
                  <span
                    key={sub}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700"
                  >
                    {sub}
                  </span>
                ))}
              </div>
            </div>

            {/* Speed Benchmark Comparison Strip */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-700">
                <Clock className="h-3.5 w-3.5 text-orange-600" />
                {t.caregiver.compareTitle}
              </h4>
              <div className="mt-3 space-y-2.5 text-xs">
                <div>
                  <div className="mb-1 flex justify-between font-bold text-teal-800">
                    <span>{t.caregiver.compareSynapse}</span>
                    <span>{t.caregiver.compareSynapseVal}</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-100">
                    <div className="h-full w-[16%] rounded-full bg-teal-600" />
                  </div>
                </div>
                <div>
                  <div className="mb-1 flex justify-between font-semibold text-orange-700">
                    <span>{t.caregiver.compareQuick}</span>
                    <span>{t.caregiver.compareQuickVal}</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-100">
                    <div className="h-full w-[38%] rounded-full bg-orange-500" />
                  </div>
                </div>
                <div>
                  <div className="mb-1 flex justify-between font-medium text-slate-500">
                    <span>{t.caregiver.compareEpharm}</span>
                    <span>{t.caregiver.compareEpharmVal}</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-100">
                    <div className="h-full w-[96%] rounded-full bg-slate-400" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* One-Tap Floating Emergency Pharmacist Help Button */}
      <button
        type="button"
        onClick={() => {
          setSosOpen(true);
          setCallbackDone(false);
        }}
        className="fixed bottom-5 left-5 z-40 inline-flex items-center gap-2 rounded-full bg-orange-600 px-4 py-3 text-xs font-extrabold text-white shadow-xl ring-4 ring-orange-600/20 transition hover:bg-orange-700 hover:scale-105 cursor-pointer"
      >
        <PhoneCall className="h-4 w-4 animate-pulse" />
        <span>{t.caregiver.sosBtn}</span>
      </button>

      {/* Emergency Assistance Modal */}
      <AnimatePresence>
        {sosOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[85] flex items-center justify-center bg-slate-900/65 p-4 backdrop-blur-xs"
            onClick={() => setSosOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl ring-1 ring-slate-200"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-100 text-orange-700">
                    <PhoneCall className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-display text-base font-extrabold text-slate-900">
                      {t.caregiver.sosTitle}
                    </h3>
                    <p className="text-xs text-slate-500">Barasat Cluster • 24×7 Line</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSosOpen(false)}
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <p className="mt-3 text-xs text-slate-600 leading-relaxed">{t.caregiver.sosDesc}</p>

              <div className="mt-4 space-y-2.5">
                <a
                  href="tel:+919830451804"
                  onClick={(e) => {
                    e.preventDefault();
                    pushToast(
                      'Dialing On-Call Pharmacist',
                      'teal',
                      'Connecting to Dr. Subir Chatterjee, R.Ph (+91 98304 51804)...'
                    );
                  }}
                  className="flex items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-3 text-xs font-extrabold text-white transition hover:bg-teal-800"
                >
                  <PhoneCall className="h-4 w-4" />
                  {t.caregiver.callPharmacist}
                </a>
                <button
                  type="button"
                  onClick={() => {
                    setCallbackDone(true);
                    pushToast(t.caregiver.callbackSent, 'teal');
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-teal-200 bg-teal-50 px-4 py-2.5 text-xs font-bold text-teal-800 transition hover:bg-teal-100 cursor-pointer"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {callbackDone ? t.caregiver.callbackSent : t.caregiver.requestCallback}
                </button>
                <a
                  href="tel:108"
                  onClick={(e) => {
                    e.preventDefault();
                    pushToast('Emergency 108 Dial Ready', 'red', 'West Bengal EMS Ambulance Dispatch');
                  }}
                  className="flex items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-bold text-red-700 transition hover:bg-red-100"
                >
                  <Ambulance className="h-4 w-4" />
                  {t.caregiver.callAmbulance}
                </a>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
