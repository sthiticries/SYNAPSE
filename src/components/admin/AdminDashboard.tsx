import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  IndianRupee,
  Search,
  ShieldCheck,
  Store,
  ThermometerSnowflake,
} from 'lucide-react';
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useSynapse } from '../../context/SynapseContext';
import {
  CLUSTER_RECOVERY_DATA,
  CYCLICAL_STOCKOUT_DATA,
  RELIABILITY_DATA,
} from '../../data/mockData';
import { getT } from '../../i18n/translations';
import type { ClusterId } from '../../types/synapse';
import { formatINR, toLocalizedDigits } from '../../utils/formatters';

export const AdminDashboard: React.FC = () => {
  const {
    lang,
    stores,
    auditLogs,
    deadCapitalBonus,
    totalPickupsCompleted,
    toggleStoreComplianceSpike,
    pushToast,
  } = useSynapse();
  const t = getT(lang);

  const [hubFilter, setHubFilter] = useState<'all' | ClusterId>('all');
  const [auditSearch, setAuditSearch] = useState('');
  const [eventFilter, setEventFilter] = useState<string>('all');
  const [researchTab, setResearchTab] = useState<'benchmark' | 'scope' | 'voices'>('benchmark');

  const activeStoreCount = stores.filter((s) => s.status !== 'compliance_hold').length;
  const clusterTotalRecovered =
    stores.reduce((acc, s) => acc + s.deadCapitalRecovered, 0) + deadCapitalBonus;

  const clusterChartData = useMemo(
    () =>
      CLUSTER_RECOVERY_DATA.map((d) =>
        d.cluster === 'Barasat' ? { ...d, recovered: d.recovered + deadCapitalBonus } : d
      ),
    [deadCapitalBonus]
  );

  const filteredStores = useMemo(
    () => stores.filter((s) => hubFilter === 'all' || s.cluster === hubFilter),
    [hubFilter, stores]
  );

  const filteredAudit = useMemo(() => {
    const q = auditSearch.trim().toLowerCase();
    return auditLogs.filter((entry) => {
      const eventOk = eventFilter === 'all' || entry.eventType === eventFilter;
      const clusterOk = hubFilter === 'all' || entry.cluster === hubFilter;
      const textOk =
        !q ||
        entry.storeName.toLowerCase().includes(q) ||
        entry.medicineName.toLowerCase().includes(q) ||
        (entry.pin ?? '').includes(q) ||
        (entry.batchCode ?? '').toLowerCase().includes(q) ||
        entry.details.toLowerCase().includes(q);
      return eventOk && clusterOk && textOk;
    });
  }, [auditLogs, auditSearch, eventFilter, hubFilter]);

  const handleExportCsv = () => {
    const header = [
      'ID',
      'Timestamp',
      'Event',
      'Actor',
      'Store',
      'Cluster',
      'Medicine',
      'Amount_INR',
      'PIN',
      'Batch',
      'Status',
      'Details',
    ];
    const rows = filteredAudit.map((r) =>
      [
        r.id,
        r.timestamp,
        r.eventType,
        `"${r.actor}"`,
        `"${r.storeName}"`,
        r.cluster,
        `"${r.medicineName}"`,
        r.amount,
        r.pin ?? '',
        r.batchCode ?? '',
        r.status,
        `"${r.details.replace(/"/g, "'")}"`,
      ].join(',')
    );
    const csv = [header.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `synapse-audit-ledger-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    pushToast('Audit CSV Exported', 'teal', `${filteredAudit.length} records downloaded.`);
  };

  const eventBadge = (type: string) => {
    switch (type) {
      case 'handover_verified':
        return 'bg-emerald-100 text-emerald-800';
      case 'escrow_locked':
        return 'bg-teal-100 text-teal-800';
      case 'auto_rerouted':
      case 'refund_issued':
        return 'bg-orange-100 text-orange-800';
      case 'compliance_hold':
        return 'bg-red-100 text-red-800';
      case 'markdown_listed':
        return 'bg-amber-100 text-amber-800';
      default:
        return 'bg-slate-200 text-slate-700';
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 pb-20">
      {/* Admin Hero Header */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="overflow-hidden rounded-3xl bg-slate-900 bg-navy-grid p-5 text-white shadow-lg sm:p-6"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-500/20 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-teal-200 ring-1 ring-teal-400/30">
              <BarChart3 className="h-3.5 w-3.5" />
              {t.admin.headerBadge}
            </span>
            <h1 className="mt-2 font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
              {t.admin.headerTitle}
            </h1>
            <p className="mt-1 text-sm text-slate-300">{t.admin.headerSubtitle}</p>
          </div>

          {/* Cluster Hub Filter */}
          <div className="flex flex-wrap gap-1.5 rounded-xl bg-slate-800/90 p-1 ring-1 ring-slate-700">
            {(
              [
                { id: 'all', label: t.caregiver.allClusters },
                { id: 'barasat', label: 'Barasat' },
                { id: 'howrah', label: 'Howrah' },
                { id: 'sector5', label: 'Sector 5' },
              ] as const
            ).map((h) => (
              <button
                key={h.id}
                type="button"
                onClick={() => setHubFilter(h.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                  hubFilter === h.id
                    ? 'bg-teal-600 text-white'
                    : 'text-slate-300 hover:bg-slate-700 hover:text-white'
                }`}
              >
                {h.label}
              </button>
            ))}
          </div>
        </div>
      </motion.section>

      {/* 4 Impact KPI Cards */}
      <section className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-teal-200/80 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">{t.admin.kpiCapitalLabel}</span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
              <IndianRupee className="h-5 w-5" />
            </span>
          </div>
          <p className="mt-2 font-mono-nums text-2xl font-extrabold text-slate-900">
            {formatINR(48000, lang)}
          </p>
          <p className="mt-1 text-[11px] font-semibold text-teal-700">
            {t.admin.kpiCapitalSub}: {formatINR(clusterTotalRecovered, lang)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">{t.admin.kpiTimeLabel}</span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
              <Clock className="h-5 w-5" />
            </span>
          </div>
          <p className="mt-2 font-mono-nums text-2xl font-extrabold text-slate-900">
            {toLocalizedDigits('10.8', lang)} mins
          </p>
          <p className="mt-1 text-[11px] font-semibold text-orange-700">
            {t.admin.kpiTimeSub} • {toLocalizedDigits(totalPickupsCompleted, lang)} pickups
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">{t.admin.kpiErrorLabel}</span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <ShieldCheck className="h-5 w-5" />
            </span>
          </div>
          <p className="mt-2 font-mono-nums text-2xl font-extrabold text-slate-900">
            {toLocalizedDigits('0.8', lang)}%
          </p>
          <p className="mt-1 text-[11px] font-semibold text-emerald-700">
            {t.admin.kpiErrorSub}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">{t.admin.kpiStoresLabel}</span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-800">
              <Store className="h-5 w-5" />
            </span>
          </div>
          <p className="mt-2 font-mono-nums text-2xl font-extrabold text-slate-900">
            {toLocalizedDigits(activeStoreCount, lang)} / {toLocalizedDigits(stores.length, lang)}
          </p>
          <p className="mt-1 text-[11px] font-semibold text-slate-600">
            {t.admin.kpiStoresSub}
          </p>
        </div>
      </section>

      {/* Interactive Recharts Analytics Grid */}
      <section className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Chart 1: Cyclical Stockout Spikes vs Store Liquidity (PDF Fig 1) */}
        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-7">
          <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-sm font-extrabold text-slate-900">
                {t.admin.chartStockoutTitle}
              </h2>
              <p className="text-xs text-slate-500">{t.admin.chartStockoutSub}</p>
            </div>
            <div className="flex gap-1.5 text-[10px] font-bold">
              <span className="rounded-full bg-orange-100 px-2 py-0.5 text-orange-800">
                Day 13: 55%
              </span>
              <span className="rounded-full bg-red-100 px-2 py-0.5 text-red-800">
                Day 27: 62%
              </span>
            </div>
          </div>

          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={CYCLICAL_STOCKOUT_DATA} margin={{ top: 10, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  dataKey="day"
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  tickFormatter={(v) => `D${v}`}
                />
                <YAxis yAxisId="left" tick={{ fontSize: 11, fill: '#dc2626' }} unit="%" />
                <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11, fill: '#0f766e' }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #e2e8f0',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Area
                  yAxisId="left"
                  type="monotone"
                  dataKey="rejectionRate"
                  name="Stockout Rejection %"
                  fill="#fecaca"
                  stroke="#dc2626"
                  strokeWidth={2.5}
                  fillOpacity={0.55}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="liquidity"
                  name="Store Cash Liquidity"
                  stroke="#0f766e"
                  strokeWidth={2.5}
                  strokeDasharray="5 4"
                  dot={{ r: 2.5 }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: Dead Capital Recovery by Hub */}
        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-5">
          <h2 className="font-display text-sm font-extrabold text-slate-900">
            {t.admin.chartClusterTitle}
          </h2>
          <p className="mb-3 text-xs text-slate-500">{t.admin.chartClusterSub}</p>

          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={clusterChartData} margin={{ top: 10, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="cluster" tick={{ fontSize: 11, fill: '#334155', fontWeight: 600 }} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  tickFormatter={(v) => `₹${Math.round(v / 1000)}k`}
                />
                <Tooltip
                  formatter={(v: number) => formatINR(v, lang)}
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #e2e8f0',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="recovered" name="Recovered (₹)" fill="#0f766e" radius={[8, 8, 0, 0]} />
                <Bar dataKey="target" name="Target (₹)" fill="#cbd5e1" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 3: System Resilience & Auto-Recovery Reliability (PDF Fig 2) */}
        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-6">
          <h2 className="font-display text-sm font-extrabold text-slate-900">
            {t.admin.chartReliabilityTitle}
          </h2>
          <p className="mb-3 text-xs text-slate-500">{t.admin.chartReliabilitySub}</p>

          <div className="h-[210px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={RELIABILITY_DATA}
                layout="vertical"
                margin={{ top: 4, right: 24, left: 10, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                <XAxis type="number" domain={[90, 100]} unit="%" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis
                  type="category"
                  dataKey="scenario"
                  width={150}
                  tick={{ fontSize: 11, fill: '#334155', fontWeight: 600 }}
                />
                <Tooltip
                  formatter={(v: number) => `${v}%`}
                  contentStyle={{ borderRadius: '12px', fontSize: '12px' }}
                />
                <Bar dataKey="rate" name="Recovery Rate" radius={[0, 8, 8, 0]} barSize={22}>
                  {RELIABILITY_DATA.map((entry, idx) => (
                    <Cell key={idx} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 4: Fulfillment Speed Comparison Cards */}
        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-6">
          <h2 className="font-display text-sm font-extrabold text-slate-900">
            {t.admin.chartLatencyTitle}
          </h2>
          <p className="mb-4 text-xs text-slate-500">{t.admin.chartLatencySub}</p>

          <div className="space-y-4">
            {[
              {
                name: 'SYNAPSE Hyper-Local P2P',
                time: '10.8 mins',
                note: '100% Verified Batch & Escrow Hold',
                width: '14%',
                bar: 'bg-teal-600',
                badge: 'bg-teal-100 text-teal-800',
              },
              {
                name: 'Quick-Commerce Health',
                time: '15–30 mins',
                note: 'Frequent stockouts on specialized Rx',
                width: '34%',
                bar: 'bg-orange-500',
                badge: 'bg-orange-100 text-orange-800',
              },
              {
                name: 'Standard E-Pharmacies',
                time: '24–48 hrs',
                note: 'Central warehouse delay • Unviable in emergency',
                width: '96%',
                bar: 'bg-slate-400',
                badge: 'bg-slate-200 text-slate-700',
              },
            ].map((row) => (
              <div key={row.name}>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-slate-800">{row.name}</span>
                  <span className={`rounded-full px-2.5 py-0.5 font-mono-nums text-[10px] font-extrabold ${row.badge}`}>
                    {row.time}
                  </span>
                </div>
                <div className="mt-1.5 h-3 w-full overflow-hidden rounded-full bg-slate-100">
                  <div className={`h-full rounded-full ${row.bar}`} style={{ width: row.width }} />
                </div>
                <p className="mt-1 text-[11px] text-slate-500">{row.note}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Partner Store Registry & Cold-Chain Monitor */}
      <section className="mt-6 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="font-display text-base font-extrabold text-slate-900">
              {t.admin.storeTableTitle}
            </h2>
            <p className="text-xs text-slate-500">{t.admin.storeTableSub}</p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-700 ring-1 ring-emerald-200">
            <Activity className="h-3.5 w-3.5" />
            Live Cold-Chain Telemetry
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3">Pharmacy & Hub</th>
                <th className="px-5 py-3">Pharmacist & License</th>
                <th className="px-5 py-3">Storage Temp</th>
                <th className="px-5 py-3">POS Agent</th>
                <th className="px-5 py-3">Recovered / Yr</th>
                <th className="px-5 py-3 text-right">Compliance Control</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredStores.map((store) => {
                const isHold = store.status === 'compliance_hold';
                return (
                  <tr
                    key={store.id}
                    className={isHold ? 'bg-red-50/70' : 'hover:bg-slate-50/70'}
                  >
                    <td className="px-5 py-3.5">
                      <p className="font-bold text-slate-900">{store.name}</p>
                      <p className="text-[11px] capitalize text-slate-500">{store.cluster}</p>
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-slate-800">{store.pharmacistName}</p>
                      <p className="font-mono-nums text-[11px] text-emerald-700">
                        {store.licenseNo} (Valid {store.licenseValidTill})
                      </p>
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono-nums text-[11px] font-bold ${
                          isHold
                            ? 'bg-red-100 text-red-800 animate-pulse'
                            : 'bg-sky-100 text-sky-800'
                        }`}
                      >
                        <ThermometerSnowflake className="h-3.5 w-3.5" />
                        {store.storageTempC}°C {isHold ? '(SPIKE!)' : 'OK'}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 font-medium text-slate-700">{store.posSystem}</td>
                    <td className="px-5 py-3.5 font-mono-nums font-bold text-teal-800">
                      {formatINR(
                        store.id === 'kumar-pharmacy'
                          ? store.deadCapitalRecovered + deadCapitalBonus
                          : store.deadCapitalRecovered,
                        lang
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => toggleStoreComplianceSpike(store.id)}
                        className={`rounded-xl px-3 py-1.5 text-[11px] font-bold transition cursor-pointer ${
                          isHold
                            ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                            : 'border border-red-200 bg-red-50 text-red-700 hover:bg-red-100'
                        }`}
                      >
                        {isHold ? t.admin.restoreComplianceBtn : t.admin.simulateSpikeBtn}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Active Compliance Audit Ledger */}
      <section className="mt-6 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-base font-extrabold text-slate-900">
              {t.admin.auditTitle}
            </h2>
            <p className="text-xs text-slate-500">{t.admin.auditSub}</p>
          </div>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-teal-700 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            {t.admin.exportCsvBtn}
          </button>
        </div>

        {/* Search & Event Filter */}
        <div className="flex flex-col gap-2.5 border-b border-slate-100 bg-slate-50 px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={auditSearch}
              onChange={(e) => setAuditSearch(e.target.value)}
              placeholder={t.admin.searchAuditPlaceholder}
              className="w-full rounded-xl border border-slate-200 bg-white py-1.5 pl-9 pr-3 text-xs font-medium text-slate-800 focus:border-teal-600 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'all', label: t.admin.allEvents },
              { id: 'escrow_locked', label: 'Escrow Lock' },
              { id: 'handover_verified', label: 'Verified' },
              { id: 'auto_rerouted', label: 'Rerouted' },
              { id: 'markdown_listed', label: 'Markdown' },
              { id: 'compliance_hold', label: 'Compliance' },
            ].map((ev) => (
              <button
                key={ev.id}
                type="button"
                onClick={() => setEventFilter(ev.id)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
                  eventFilter === ev.id
                    ? 'bg-teal-700 text-white'
                    : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100'
                }`}
              >
                {ev.label}
              </button>
            ))}
          </div>
        </div>

        <div className="max-h-[380px] overflow-auto">
          <table className="w-full min-w-[780px] text-left text-xs">
            <thead className="sticky top-0 border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-2.5">Time & ID</th>
                <th className="px-5 py-2.5">Event</th>
                <th className="px-5 py-2.5">Store & Medicine</th>
                <th className="px-5 py-2.5">Amount</th>
                <th className="px-5 py-2.5">Audit Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredAudit.map((entry) => (
                <tr key={entry.id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3 font-mono-nums">
                    <p className="font-bold text-slate-900">{entry.timestamp}</p>
                    <p className="text-[10px] text-slate-500">{entry.id}</p>
                  </td>
                  <td className="px-5 py-3">
                    <span
                      className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase ${eventBadge(
                        entry.eventType
                      )}`}
                    >
                      {entry.eventType.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="px-5 py-3">
                    <p className="font-bold text-slate-900">{entry.storeName}</p>
                    <p className="text-[11px] text-teal-800">{entry.medicineName}</p>
                  </td>
                  <td className="px-5 py-3 font-mono-nums font-bold text-slate-900">
                    {entry.amount > 0 ? formatINR(entry.amount, lang) : '—'}
                  </td>
                  <td className="px-5 py-3 text-[11px] text-slate-600 max-w-xs">
                    {entry.details}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Field Research & Global Benchmark Reference Panel */}
      <section className="mt-6 rounded-3xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-teal-700" />
            <h3 className="font-display text-sm font-extrabold text-slate-900">
              Research Evidence & Engineering Scope
            </h3>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'benchmark', label: t.admin.researchTabBenchmark },
                { id: 'scope', label: t.admin.researchTabScope },
                { id: 'voices', label: t.admin.researchTabVoices },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setResearchTab(tab.id)}
                className={`rounded-lg px-3 py-1 text-xs font-bold transition cursor-pointer ${
                  researchTab === tab.id
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 text-xs">
          {researchTab === 'benchmark' && (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              {[
                {
                  dim: 'Primary Motivation',
                  eu: 'PharmaSwap (EU): FMD waste compliance & sustainability',
                  india: 'SYNAPSE (India): ₹48k/yr working capital rescue + acute emergency life-safety',
                },
                {
                  dim: 'Stock Urgency',
                  eu: 'Standard B2B redistribution (2–5 business days)',
                  india: 'Hyper-local emergency pickup hold (10–12 minutes)',
                },
                {
                  dim: 'Financial Settlement',
                  eu: 'Monthly SEPA invoicing & institutional credit',
                  india: 'Instant automated digital escrow lock & <3s zero-penalty refund',
                },
              ].map((b) => (
                <div key={b.dim} className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                    {b.dim}
                  </p>
                  <p className="mt-2 text-slate-600">{b.eu}</p>
                  <p className="mt-2 rounded-lg bg-teal-50 p-2 font-bold text-teal-900 ring-1 ring-teal-200/70">
                    {b.india}
                  </p>
                </div>
              ))}
            </div>
          )}

          {researchTab === 'scope' && (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
                <p className="flex items-center gap-1.5 font-extrabold text-emerald-900">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  Demonstrated in Interactive Prototype
                </p>
                <ul className="mt-2 space-y-1.5 text-emerald-900/90 list-disc pl-4">
                  <li>3-role synchronized workspace (Caregiver, POS Counter, Admin)</li>
                  <li>Real-time English / Bengali / Hindi dynamic i18n engine</li>
                  <li>Escrow credit lock, 4-digit PIN (4892) & QR pickup token</li>
                  <li>2D barcode scan, expiry (&gt;60d) & cold-chain compliance check</li>
                  <li>Damaged carton zero-penalty refund (&lt;3s) & auto-reroute (600m)</li>
                  <li>Storm offline SQLite queue simulation & CSV audit export</li>
                </ul>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <p className="flex items-center gap-1.5 font-extrabold text-slate-800">
                  <AlertTriangle className="h-4 w-4 text-amber-600" />
                  Deliberately Left Out (Production Roadmap)
                </p>
                <ul className="mt-2 space-y-1.5 text-slate-600 list-disc pl-4">
                  <li>Live UPI / NEFT banking gateway webhooks (simulated ledger used)</li>
                  <li>Hardware IoT smart cabinets with RFID weight sensors</li>
                  <li>Direct state drug control live registry API integration</li>
                  <li>Automated drone delivery & 3rd-party courier fleet logistics</li>
                </ul>
              </div>
            </div>
          )}

          {researchTab === 'voices' && (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <blockquote className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <p className="italic text-slate-700 leading-relaxed">
                  "We lose over ₹45,000 to ₹60,000 every year because specialized medicines sit and
                  expire on our shelves. I'm 100% willing to share stock — only if there is
                  guaranteed instant payment via escrow."
                </p>
                <footer className="mt-2 font-bold text-slate-900">
                  — Rajesh Kumar (42), Kumar Pharmacy • Howrah (16 yrs)
                </footer>
              </blockquote>
              <blockquote className="rounded-2xl border border-teal-200 bg-teal-50/70 p-4">
                <p className="italic text-teal-950 leading-relaxed">
                  "During emergencies we run around in chaos. My mother was breathless while I spent
                  90 minutes visiting 4 pharmacies in 30°C+ heat. No app delivers specialized
                  cardiac or respiratory drugs in 12 minutes."
                </p>
                <footer className="mt-2 font-bold text-teal-900">
                  — Ananya Roy (29), Emergency Caregiver • Barasat
                </footer>
              </blockquote>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
