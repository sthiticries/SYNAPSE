import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  INITIAL_AI_FORECASTS,
  INITIAL_AUDIT_LOGS,
  INITIAL_PEER_FEED,
  INITIAL_POS_BATCHES,
  MEDICINES,
  PHARMACY_STORES,
} from '../data/mockData';
import type {
  AiForecastItem,
  AuditLogEntry,
  ClusterId,
  Language,
  Medicine,
  PeerExchangeRequest,
  PharmacyStore,
  PosBatchItem,
  Reservation,
  Role,
  ToastMessage,
} from '../types/synapse';
import { formatINR } from '../utils/formatters';

interface SynapseContextValue {
  // Global UI state
  lang: Language;
  setLang: (l: Language) => void;
  role: Role;
  setRole: (r: Role) => void;
  guidedStep: number;
  setGuidedStep: (s: number) => void;
  showGuide: boolean;
  setShowGuide: (v: boolean) => void;

  // Shared domain state
  stores: PharmacyStore[];
  medicines: Medicine[];
  posBatches: PosBatchItem[];
  peerFeed: PeerExchangeRequest[];
  auditLogs: AuditLogEntry[];
  forecasts: AiForecastItem[];
  selectedCluster: ClusterId | 'all';
  setSelectedCluster: (c: ClusterId | 'all') => void;
  selectedMedicineId: string;
  setSelectedMedicineId: (id: string) => void;
  selectedStoreId: string;
  setSelectedStoreId: (id: string) => void;

  // Escrow & Reservation state
  activeReservation: Reservation | null;
  pickupModalOpen: boolean;
  setPickupModalOpen: (v: boolean) => void;
  walletBalance: number;
  lastCreditAmount: number | null;
  deadCapitalBonus: number;
  offlineMode: boolean;
  offlineQueueCount: number;
  remainingSeconds: number;
  totalPickupsCompleted: number;

  // Actions
  lockEscrowReservation: (medicineId: string, storeId: string) => void;
  verifyAndReleaseEscrow: (pinInput: string, barcodeInput: string) => {
    ok: boolean;
    reason?: string;
    credited?: number;
  };
  triggerDamagedCartonReroute: () => Reservation | null;
  applyBatchMarkdown: (batchId: string) => void;
  addNewPosBatch: (batch: {
    medicineName: string;
    batchCode: string;
    units: number;
    unitPrice: number;
    expiryDays: number;
    coldChainRequired: boolean;
  }) => void;
  acceptPeerRequest: (reqId: string) => void;
  simulateNewPeerQuery: () => void;
  toggleOfflineMode: () => void;
  toggleStoreComplianceSpike: (storeId: string) => void;
  allocateAiForecast: (forecastId: string) => void;
  resetDemo: () => void;

  // Toasts
  toasts: ToastMessage[];
  pushToast: (title: string, variant?: ToastMessage['variant'], description?: string) => void;
  dismissToast: (id: string) => void;
}

const SynapseContext = createContext<SynapseContextValue | null>(null);

function nowTimeStr() {
  const d = new Date();
  return d.toTimeString().slice(0, 8);
}

function makeTxHash(prefix = 'TX-SYN') {
  return `${prefix}-${Math.floor(100000 + Math.random() * 899999)}`;
}

export const SynapseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLang] = useState<Language>('en');
  const [role, setRole] = useState<Role>('caregiver');
  const [guidedStep, setGuidedStep] = useState<number>(1);
  const [showGuide, setShowGuide] = useState<boolean>(true);

  const [stores, setStores] = useState<PharmacyStore[]>(PHARMACY_STORES);
  const [medicines, setMedicines] = useState<Medicine[]>(MEDICINES);
  const [posBatches, setPosBatches] = useState<PosBatchItem[]>(INITIAL_POS_BATCHES);
  const [peerFeed, setPeerFeed] = useState<PeerExchangeRequest[]>(INITIAL_PEER_FEED);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(INITIAL_AUDIT_LOGS);
  const [forecasts, setForecasts] = useState<AiForecastItem[]>(INITIAL_AI_FORECASTS);

  const [selectedCluster, setSelectedCluster] = useState<ClusterId | 'all'>('barasat');
  const [selectedMedicineId, setSelectedMedicineId] = useState<string>('formoterol-12');
  const [selectedStoreId, setSelectedStoreId] = useState<string>('barasat-medico');

  const [activeReservation, setActiveReservation] = useState<Reservation | null>(null);
  const [pickupModalOpen, setPickupModalOpen] = useState<boolean>(false);
  const [walletBalance, setWalletBalance] = useState<number>(12450);
  const [lastCreditAmount, setLastCreditAmount] = useState<number | null>(null);
  const [deadCapitalBonus, setDeadCapitalBonus] = useState<number>(0);
  const [offlineMode, setOfflineMode] = useState<boolean>(false);
  const [offlineQueueCount, setOfflineQueueCount] = useState<number>(0);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(900);
  const [totalPickupsCompleted, setTotalPickupsCompleted] = useState<number>(142);

  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const toastCounter = useRef(0);

  // Sync HTML lang attribute for crisp Indic font fallback
  useEffect(() => {
    document.documentElement.setAttribute('data-lang', lang);
    document.documentElement.lang = lang;
  }, [lang]);

  // 15-minute live countdown timer for active reservation
  useEffect(() => {
    if (!activeReservation || activeReservation.status === 'verified') return;
    const interval = window.setInterval(() => {
      const secs = Math.max(0, Math.round((activeReservation.expiresAt - Date.now()) / 1000));
      setRemainingSeconds(secs);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [activeReservation]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (title: string, variant: ToastMessage['variant'] = 'teal', description?: string) => {
      const id = `toast-${++toastCounter.current}`;
      setToasts((prev) => [{ id, title, description, variant }, ...prev.slice(0, 3)]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    []
  );

  const appendAudit = useCallback((entry: Omit<AuditLogEntry, 'id' | 'timestamp'>) => {
    const newEntry: AuditLogEntry = {
      ...entry,
      id: `AUD-${Math.floor(8850 + Math.random() * 1000)}`,
      timestamp: nowTimeStr(),
    };
    setAuditLogs((prev) => [newEntry, ...prev]);
  }, []);

  const lockEscrowReservation = useCallback(
    (medicineId: string, storeId: string) => {
      const med = medicines.find((m) => m.id === medicineId);
      const store = stores.find((s) => s.id === storeId);
      if (!med || !store) return;
      const stock = med.stockByStore[storeId];
      if (!stock || stock.units <= 0) {
        pushToast('Store out of stock', 'red', 'Select a verified surplus store nearby.');
        return;
      }
      if (store.status === 'compliance_hold') {
        pushToast(
          'Store on Compliance Hold',
          'red',
          'Cold-chain or license verification alert active. Pick another store.'
        );
        return;
      }

      const discountPercent = stock.markdownPercent ?? 0;
      const lockedAmount =
        discountPercent > 0
          ? Number((med.synapsePrice * (1 - discountPercent / 100)).toFixed(2))
          : med.synapsePrice;

      // Primary demo story uses exact PIN 4892 for Barasat Medico / Formoterol
      const pin =
        medicineId === 'formoterol-12' && storeId === 'barasat-medico'
          ? '4892'
          : String(Math.floor(1000 + Math.random() * 8999));

      const expiresAt = Date.now() + 15 * 60 * 1000;
      const res: Reservation = {
        id: `RES-${Math.floor(1000 + Math.random() * 9000)}`,
        medicineId: med.id,
        medicineName: med.name,
        storeId: store.id,
        storeName: store.name,
        storeDistanceMeters: store.distanceMeters,
        storeWalkMins: store.walkMins,
        batchCode: stock.batchCode,
        expiryDays: stock.expiryDays,
        expiryDate: stock.expiryDate,
        originalPrice: med.synapsePrice,
        lockedAmount,
        discountPercent,
        pin,
        status: 'locked',
        createdAt: Date.now(),
        expiresAt,
        isQueuedOffline: offlineMode,
        txHash: makeTxHash(),
      };

      setActiveReservation(res);
      setRemainingSeconds(15 * 60);
      setPickupModalOpen(true);
      setLastCreditAmount(null);
      if (guidedStep < 2) setGuidedStep(2);

      // Push live notification into Pharmacy POS peer exchange feed
      const newPeerReq: PeerExchangeRequest = {
        id: `peer-live-${Date.now()}`,
        fromStoreName: 'Ananya Roy (Caregiver Mobile)',
        cluster: store.cluster,
        distanceMeters: store.distanceMeters,
        medicineName: med.name,
        batchCode: stock.batchCode,
        unitsRequested: 1,
        offeredAmount: lockedAmount,
        type: 'caregiver_reservation',
        urgency: 'critical',
        status: 'pending',
        pin,
        timestamp: 'Just now',
      };
      setPeerFeed((prev) => [newPeerReq, ...prev]);

      if (offlineMode) {
        setOfflineQueueCount((c) => c + 1);
      }

      appendAudit({
        eventType: 'escrow_locked',
        actor: 'Ananya Roy (Caregiver)',
        storeName: store.name,
        cluster: store.cluster,
        medicineName: med.name,
        amount: lockedAmount,
        pin,
        batchCode: stock.batchCode,
        details: offlineMode
          ? 'Held locally via SQLite encrypted queue + SMS cellular bridge.'
          : `₹${lockedAmount} locked in digital escrow (15-min hold). PIN ${pin} issued.`,
        status: offlineMode ? 'queued' : 'pass',
      });

      pushToast(
        lang === 'bn'
          ? `এস্ক্রো লক সফল (${formatINR(lockedAmount, lang)})`
          : lang === 'hi'
            ? `एस्क्रो लॉक सफल (${formatINR(lockedAmount, lang)})`
            : `Escrow Locked (${formatINR(lockedAmount, lang)})`,
        'teal',
        lang === 'bn'
          ? `পিন ${pin} • ${store.name} (${store.distanceMeters} মি)`
          : lang === 'hi'
            ? `पिन ${pin} • ${store.name} (${store.distanceMeters} मी)`
            : `PIN ${pin} sent via SMS • ${store.name} (${store.distanceMeters}m)`
      );
    },
    [appendAudit, guidedStep, lang, medicines, offlineMode, pushToast, stores]
  );

  const verifyAndReleaseEscrow = useCallback(
    (pinInput: string, barcodeInput: string) => {
      const cleanPin = pinInput.trim();
      const cleanBarcode = barcodeInput.trim().toUpperCase();

      // Scenario 3: deliberate cold-chain / license compliance fail test
      if (cleanBarcode === 'BS-BAD-TEMP' || cleanBarcode === 'EXPIRED-LIC') {
        appendAudit({
          eventType: 'compliance_hold',
          actor: 'SYNAPSE Automated Guard',
          storeName: activeReservation?.storeName ?? 'Barasat Medico',
          cluster: 'barasat',
          medicineName: activeReservation?.medicineName ?? 'Insulin Glargine Pen',
          amount: activeReservation?.lockedAmount ?? 450,
          pin: cleanPin || '4892',
          batchCode: cleanBarcode,
          details: 'Cold-chain breach (11.4°C) / license check failed. Escrow payout halted.',
          status: 'alert',
        });
        pushToast(
          'Compliance Hold Triggered',
          'red',
          'Cold-chain temperature breach detected. Escrow payout frozen & Admin alerted.'
        );
        return { ok: false, reason: 'compliance_hold' };
      }

      const expectedPin = activeReservation?.pin ?? '4892';
      const expectedBatch = activeReservation?.batchCode ?? 'BS-2026-X9';

      if (cleanPin !== expectedPin) {
        pushToast('PIN Mismatch', 'red', `Expected 4-digit PIN ${expectedPin}.`);
        return { ok: false, reason: 'pin_mismatch' };
      }
      if (cleanBarcode !== expectedBatch.toUpperCase()) {
        pushToast('Barcode Mismatch', 'red', `Expected batch ${expectedBatch}.`);
        return { ok: false, reason: 'batch_mismatch' };
      }

      const payout = activeReservation?.lockedAmount ?? 450;
      const storeName = activeReservation?.storeName ?? 'Barasat Medico';
      const medName = activeReservation?.medicineName ?? 'Formoterol 12mcg Inhaler';
      const verifiedTime = nowTimeStr();

      setWalletBalance((b) => Number((b + payout).toFixed(2)));
      setLastCreditAmount(payout);
      setTotalPickupsCompleted((c) => c + 1);

      if (activeReservation) {
        setActiveReservation({
          ...activeReservation,
          status: 'verified',
          verifiedAt: verifiedTime,
        });
      }

      // Mark corresponding peer feed request complete
      setPeerFeed((prev) =>
        prev.map((req) =>
          req.pin === cleanPin ? { ...req, status: 'completed' } : req
        )
      );

      // Decrement medicine stock unit
      if (activeReservation) {
        setMedicines((prev) =>
          prev.map((m) => {
            if (m.id !== activeReservation.medicineId) return m;
            const entry = m.stockByStore[activeReservation.storeId];
            if (!entry) return m;
            return {
              ...m,
              stockByStore: {
                ...m.stockByStore,
                [activeReservation.storeId]: {
                  ...entry,
                  units: Math.max(0, entry.units - 1),
                },
              },
            };
          })
        );
      }

      if (offlineMode) {
        setOfflineQueueCount((c) => c + 1);
      }

      appendAudit({
        eventType: offlineMode ? 'offline_synced' : 'handover_verified',
        actor: 'Rajesh Kumar (POS Counter)',
        storeName,
        cluster: 'barasat',
        medicineName: medName,
        amount: payout,
        pin: cleanPin,
        batchCode: cleanBarcode,
        details: offlineMode
          ? `Verified offline via SMS bridge. +₹${payout} payout queued in SQLite.`
          : `PIN ${cleanPin} & batch ${cleanBarcode} (>60d) verified. +₹${payout} released instantly.`,
        status: offlineMode ? 'queued' : 'pass',
      });

      pushToast(
        lang === 'bn'
          ? `+${formatINR(payout, lang)} ওয়ালেটে জমা হয়েছে!`
          : lang === 'hi'
            ? `+${formatINR(payout, lang)} वॉलेट में जमा!`
            : `+${formatINR(payout, lang)} Credited Instantly!`,
        'teal',
        offlineMode
          ? 'Saved to SQLite offline queue; auto-syncs when storm clears.'
          : 'Zero credit default risk • Digital escrow released'
      );

      if (guidedStep < 4) setGuidedStep(4);
      return { ok: true, credited: payout };
    },
    [activeReservation, appendAudit, guidedStep, lang, offlineMode, pushToast]
  );

  const triggerDamagedCartonReroute = useCallback((): Reservation | null => {
    const backupStore =
      stores.find((s) => s.id === 'barasat-health-point') ?? stores[2];
    const med =
      medicines.find((m) => m.id === (activeReservation?.medicineId ?? 'formoterol-12')) ??
      medicines[0];
    const backupStock = med.stockByStore[backupStore.id] ?? {
      batchCode: 'BH-2026-K4',
      expiryDays: 142,
      expiryDate: '2027-05-18',
    };

    const prevStoreName = activeReservation?.storeName ?? 'Barasat Medico';
    const originalPrice = activeReservation?.originalPrice ?? med.synapsePrice;
    const refundedAmt = activeReservation?.lockedAmount ?? originalPrice;
    const discountedAmount = Number((originalPrice * 0.95).toFixed(2));
    const newPin = '7314';
    const refundReceiptId = `RFD-${Math.floor(10000 + Math.random() * 89999)}`;

    const rerouted: Reservation = {
      id: `RES-RR-${Math.floor(1000 + Math.random() * 8999)}`,
      medicineId: med.id,
      medicineName: med.name,
      storeId: backupStore.id,
      storeName: backupStore.name,
      storeDistanceMeters: backupStore.distanceMeters,
      storeWalkMins: backupStore.walkMins,
      batchCode: backupStock.batchCode,
      expiryDays: backupStock.expiryDays,
      expiryDate: backupStock.expiryDate,
      originalPrice,
      lockedAmount: discountedAmount,
      discountPercent: 5,
      pin: newPin,
      status: 'rerouted',
      createdAt: Date.now(),
      expiresAt: Date.now() + 15 * 60 * 1000,
      previousStoreName: prevStoreName,
      refundAmount: refundedAmt,
      refundSeconds: 2.4,
      refundReceiptId,
      txHash: makeTxHash('RR'),
    };

    setActiveReservation(rerouted);
    setRemainingSeconds(15 * 60);
    setSelectedStoreId(backupStore.id);
    setLastCreditAmount(null);

    // Update peer feed to mark old rerouted and push new store entry
    setPeerFeed((prev) => [
      {
        id: `peer-rr-${Date.now()}`,
        fromStoreName: `Auto-Reroute → ${backupStore.name}`,
        cluster: backupStore.cluster,
        distanceMeters: backupStore.distanceMeters,
        medicineName: med.name,
        batchCode: backupStock.batchCode,
        unitsRequested: 1,
        offeredAmount: discountedAmount,
        type: 'caregiver_reservation',
        urgency: 'critical',
        status: 'accepted',
        pin: newPin,
        timestamp: 'Just now',
      },
      ...prev.map((req) =>
        req.pin === activeReservation?.pin
          ? { ...req, status: 'rerouted' as const }
          : req
      ),
    ]);

    appendAudit({
      eventType: 'refund_issued',
      actor: 'SYNAPSE Fail-Safe Engine',
      storeName: prevStoreName,
      cluster: 'barasat',
      medicineName: med.name,
      amount: refundedAmt,
      pin: activeReservation?.pin ?? '4892',
      batchCode: activeReservation?.batchCode ?? 'BS-2026-X9',
      details: `Damaged carton flagged. Zero-penalty refund completed in 2.4s (${refundReceiptId}).`,
      status: 'refunded',
    });

    appendAudit({
      eventType: 'auto_rerouted',
      actor: 'SYNAPSE Fail-Safe Engine',
      storeName: backupStore.name,
      cluster: backupStore.cluster,
      medicineName: med.name,
      amount: discountedAmount,
      pin: newPin,
      batchCode: backupStock.batchCode,
      details: `Auto-rerouted to ${backupStore.name} (600m) with 5% discount credit. New PIN ${newPin}.`,
      status: 'alert',
    });

    pushToast(
      lang === 'bn'
        ? 'অটো-রিরাউট সম্পন্ন (২.৪ সেকেন্ড)!'
        : lang === 'hi'
          ? 'ऑटो-रीरूट पूर्ण (2.4 सेकंड)!'
          : 'Auto-Rerouted in 2.4s!',
      'amber',
      `${formatINR(refundedAmt, lang)} refunded (₹0 penalty) → ${backupStore.name} (5% off)`
    );

    if (guidedStep < 5) setGuidedStep(5);
    return rerouted;
  }, [activeReservation, appendAudit, guidedStep, lang, medicines, pushToast, stores]);

  const applyBatchMarkdown = useCallback(
    (batchId: string) => {
      const target = posBatches.find((b) => b.id === batchId);
      if (!target || target.markdownApplied) return;
      const pct = target.recommendedMarkdown || 25;
      const recoveredValue = Math.round(target.units * target.unitPrice * (1 - pct / 100));

      setPosBatches((prev) =>
        prev.map((b) =>
          b.id === batchId
            ? { ...b, markdownApplied: true, listedOnNetwork: true }
            : b
        )
      );
      setDeadCapitalBonus((prev) => prev + recoveredValue);

      // Reflect markdown discount on medicine list for caregivers too
      setMedicines((prev) =>
        prev.map((m) => {
          if (m.id !== target.medicineId) return m;
          const existing = m.stockByStore['kumar-pharmacy'];
          if (!existing) return m;
          return {
            ...m,
            stockByStore: {
              ...m.stockByStore,
              'kumar-pharmacy': {
                ...existing,
                units: Math.max(existing.units, target.units),
                markdownPercent: pct,
                expiryDays: target.expiryDays,
                batchCode: target.batchCode,
              },
            },
          };
        })
      );

      appendAudit({
        eventType: 'markdown_listed',
        actor: 'Rajesh Kumar (POS)',
        storeName: 'Kumar Pharmacy',
        cluster: 'barasat',
        medicineName: target.medicineName,
        amount: recoveredValue,
        batchCode: target.batchCode,
        details: `${pct}% B2B auto-markdown listed on 500m peer exchange (${target.expiryDays}d left).`,
        status: 'pass',
      });

      pushToast(
        `${pct}% Markdown Live on Network`,
        'teal',
        `${target.medicineName} listed • Est. ${formatINR(recoveredValue, lang)} capital recovered`
      );
    },
    [appendAudit, lang, posBatches, pushToast]
  );

  const addNewPosBatch = useCallback(
    (batch: {
      medicineName: string;
      batchCode: string;
      units: number;
      unitPrice: number;
      expiryDays: number;
      coldChainRequired: boolean;
    }) => {
      const recMarkdown =
        batch.expiryDays <= 30 ? 40 : batch.expiryDays <= 60 ? 25 : batch.expiryDays <= 90 ? 15 : 0;
      const expiryDate = new Date(Date.now() + batch.expiryDays * 86400000)
        .toISOString()
        .slice(0, 10);

      const newItem: PosBatchItem = {
        id: `batch-${Date.now()}`,
        medicineId: 'custom',
        medicineName: batch.medicineName,
        batchCode: batch.batchCode.toUpperCase(),
        units: batch.units,
        unitPrice: batch.unitPrice,
        expiryDays: batch.expiryDays,
        expiryDate,
        recommendedMarkdown: recMarkdown,
        markdownApplied: false,
        listedOnNetwork: false,
        shelfLocation: 'Counter Scan In',
        coldChainRequired: batch.coldChainRequired,
      };
      setPosBatches((prev) => [newItem, ...prev]);
      pushToast(
        'Batch Logged into Expiry Engine',
        recMarkdown >= 25 ? 'amber' : 'teal',
        recMarkdown >= 25
          ? `Flagged (${batch.expiryDays}d left): ${recMarkdown}% B2B markdown recommended!`
          : `Healthy batch added (${batch.expiryDays}d remaining).`
      );
    },
    [pushToast]
  );

  const acceptPeerRequest = useCallback(
    (reqId: string) => {
      const req = peerFeed.find((r) => r.id === reqId);
      if (!req) return;
      setPeerFeed((prev) =>
        prev.map((r) => (r.id === reqId ? { ...r, status: 'accepted' } : r))
      );
      pushToast(
        'Peer Stock Hold Confirmed',
        'teal',
        `${req.medicineName} reserved for ${req.fromStoreName}`
      );
    },
    [peerFeed, pushToast]
  );

  const simulateNewPeerQuery = useCallback(() => {
    const samples = [
      {
        fromStoreName: 'Salt Lake Sector 5 Apotheke',
        cluster: 'sector5' as ClusterId,
        distanceMeters: 380,
        medicineName: 'Formoterol 12mcg Inhaler',
        batchCode: 'BS-2026-X9',
        unitsRequested: 1,
        offeredAmount: 450,
        urgency: 'critical' as const,
      },
      {
        fromStoreName: 'Shibpur Care Rx',
        cluster: 'howrah' as ClusterId,
        distanceMeters: 440,
        medicineName: 'Pediatric Drops (Paracetamol)',
        batchCode: 'KP-2026-P1',
        unitsRequested: 3,
        offeredAmount: 345,
        urgency: 'high' as const,
      },
      {
        fromStoreName: 'Barasat Health Point',
        cluster: 'barasat' as ClusterId,
        distanceMeters: 490,
        medicineName: 'IV Parenteral DNS 500ml',
        batchCode: 'HJ-2026-D4',
        unitsRequested: 4,
        offeredAmount: 960,
        urgency: 'high' as const,
      },
    ];
    const pick = samples[Math.floor(Math.random() * samples.length)];
    const newReq: PeerExchangeRequest = {
      id: `peer-${Date.now()}`,
      ...pick,
      type: 'peer_restock',
      status: 'pending',
      timestamp: 'Just now',
    };
    setPeerFeed((prev) => [newReq, ...prev]);
    pushToast('Incoming Peer Query', 'amber', `${pick.fromStoreName} needs ${pick.medicineName}`);
  }, [pushToast]);

  const toggleOfflineMode = useCallback(() => {
    setOfflineMode((prev) => {
      const next = !prev;
      if (next) {
        pushToast(
          'Storm Offline Mode Active',
          'amber',
          'POS switched to local SQLite encrypted queue + SMS cellular bridge.'
        );
      } else {
        const synced = offlineQueueCount;
        setOfflineQueueCount(0);
        if (synced > 0) {
          appendAudit({
            eventType: 'offline_synced',
            actor: 'SYNAPSE SQLite Sync Agent',
            storeName: 'Kumar Pharmacy',
            cluster: 'barasat',
            medicineName: `${synced} queued transactions`,
            amount: 0,
            details: `Network restored. ${synced} offline transaction(s) synced with zero data loss.`,
            status: 'pass',
          });
        }
        pushToast(
          'Network Restored & Synced',
          'teal',
          synced > 0 ? `${synced} queued transaction(s) synced seamlessly.` : 'All ledgers up to date.'
        );
      }
      return next;
    });
  }, [appendAudit, offlineQueueCount, pushToast]);

  const toggleStoreComplianceSpike = useCallback(
    (storeId: string) => {
      setStores((prev) =>
        prev.map((s) => {
          if (s.id !== storeId) return s;
          const spiking = s.status !== 'compliance_hold';
          appendAudit({
            eventType: 'compliance_hold',
            actor: 'IoT / Admin Monitor',
            storeName: s.name,
            cluster: s.cluster,
            medicineName: spiking ? 'All Cold-Chain Batches' : 'Compliance Restored',
            amount: 0,
            details: spiking
              ? 'Cold-chain temp spiked to 11.6°C! Store locked from B2B exchange.'
              : 'Refrigeration stabilized (3.8°C). Store rejoined active exchange.',
            status: spiking ? 'alert' : 'pass',
          });
          pushToast(
            spiking ? `${s.shortName} Locked (Temp Spike)` : `${s.shortName} Restored`,
            spiking ? 'red' : 'teal',
            spiking ? 'Excluded from B2B stock sharing until audited.' : 'Cold-chain verified OK.'
          );
          return {
            ...s,
            storageTempC: spiking ? 11.6 : 3.8,
            isColdChainOk: !spiking,
            status: spiking ? 'compliance_hold' : 'active',
          };
        })
      );
    },
    [appendAudit, pushToast]
  );

  const allocateAiForecast = useCallback(
    (forecastId: string) => {
      const target = forecasts.find((f) => f.id === forecastId);
      if (!target || target.allocated) return;
      setForecasts((prev) =>
        prev.map((f) => (f.id === forecastId ? { ...f, allocated: true } : f))
      );
      pushToast(
        'AI Reorder Buffer Allocated',
        'teal',
        `${target.recommendedUnits} units of ${target.medicineName} scheduled before ${target.peakWindow}.`
      );
    },
    [forecasts, pushToast]
  );

  const resetDemo = useCallback(() => {
    setStores(PHARMACY_STORES);
    setMedicines(MEDICINES);
    setPosBatches(INITIAL_POS_BATCHES);
    setPeerFeed(INITIAL_PEER_FEED);
    setAuditLogs(INITIAL_AUDIT_LOGS);
    setForecasts(INITIAL_AI_FORECASTS);
    setActiveReservation(null);
    setPickupModalOpen(false);
    setWalletBalance(12450);
    setLastCreditAmount(null);
    setDeadCapitalBonus(0);
    setOfflineMode(false);
    setOfflineQueueCount(0);
    setSelectedCluster('barasat');
    setSelectedMedicineId('formoterol-12');
    setSelectedStoreId('barasat-medico');
    setGuidedStep(1);
    setRole('caregiver');
    pushToast('Demo Reset Complete', 'slate', 'All stores, wallet, and reservations restored.');
  }, [pushToast]);

  return (
    <SynapseContext.Provider
      value={{
        lang,
        setLang,
        role,
        setRole,
        guidedStep,
        setGuidedStep,
        showGuide,
        setShowGuide,
        stores,
        medicines,
        posBatches,
        peerFeed,
        auditLogs,
        forecasts,
        selectedCluster,
        setSelectedCluster,
        selectedMedicineId,
        setSelectedMedicineId,
        selectedStoreId,
        setSelectedStoreId,
        activeReservation,
        pickupModalOpen,
        setPickupModalOpen,
        walletBalance,
        lastCreditAmount,
        deadCapitalBonus,
        offlineMode,
        offlineQueueCount,
        remainingSeconds,
        totalPickupsCompleted,
        lockEscrowReservation,
        verifyAndReleaseEscrow,
        triggerDamagedCartonReroute,
        applyBatchMarkdown,
        addNewPosBatch,
        acceptPeerRequest,
        simulateNewPeerQuery,
        toggleOfflineMode,
        toggleStoreComplianceSpike,
        allocateAiForecast,
        resetDemo,
        toasts,
        pushToast,
        dismissToast,
      }}
    >
      {children}
    </SynapseContext.Provider>
  );
};

export function useSynapse() {
  const ctx = useContext(SynapseContext);
  if (!ctx) throw new Error('useSynapse must be used inside SynapseProvider');
  return ctx;
}
