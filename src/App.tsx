import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Activity } from 'lucide-react';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { CaregiverPortal } from './components/caregiver/CaregiverPortal';
import { GuidedTourBar } from './components/GuidedTourBar';
import { Header } from './components/Header';
import { PickupTokenModal } from './components/PickupTokenModal';
import { PosCounter } from './components/pos/PosCounter';
import { ToastContainer } from './components/ToastContainer';
import { SynapseProvider, useSynapse } from './context/SynapseContext';
import { getT } from './i18n/translations';

const SynapseShell: React.FC = () => {
  const { role, lang } = useSynapse();
  const t = getT(lang);

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <Header />
      <GuidedTourBar />

      <main className="flex-1">
        <AnimatePresence mode="wait">
          <motion.div
            key={role}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
          >
            {role === 'caregiver' && <CaregiverPortal />}
            {role === 'pos' && <PosCounter />}
            {role === 'admin' && <AdminDashboard />}
          </motion.div>
        </AnimatePresence>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-4 text-center text-xs text-slate-500 sm:flex-row sm:text-left">
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-teal-700 text-white">
              <Activity className="h-3.5 w-3.5" />
            </span>
            <span className="font-bold text-slate-800">SYNAPSE</span>
            <span>• {t.tagline}</span>
          </div>
          <p className="font-medium text-slate-600">{t.nav.authorCredit}</p>
        </div>
      </footer>

      <PickupTokenModal />
      <ToastContainer />
    </div>
  );
};

export default function App() {
  return (
    <SynapseProvider>
      <SynapseShell />
    </SynapseProvider>
  );
}
