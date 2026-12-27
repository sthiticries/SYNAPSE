import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, CheckCircle2, Info, ShieldAlert, X } from 'lucide-react';
import { useSynapse } from '../context/SynapseContext';

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useSynapse();

  const styles = {
    teal: {
      wrap: 'border-teal-200 bg-white text-slate-900',
      bar: 'bg-teal-600',
      icon: <CheckCircle2 className="h-5 w-5 text-teal-600 shrink-0" />,
    },
    amber: {
      wrap: 'border-amber-200 bg-white text-slate-900',
      bar: 'bg-orange-500',
      icon: <AlertTriangle className="h-5 w-5 text-orange-500 shrink-0" />,
    },
    red: {
      wrap: 'border-red-200 bg-white text-slate-900',
      bar: 'bg-red-600',
      icon: <ShieldAlert className="h-5 w-5 text-red-600 shrink-0" />,
    },
    slate: {
      wrap: 'border-slate-200 bg-slate-900 text-white',
      bar: 'bg-slate-400',
      icon: <Info className="h-5 w-5 text-teal-300 shrink-0" />,
    },
  };

  return (
    <div
      className="pointer-events-none fixed bottom-4 right-4 z-[90] flex w-full max-w-sm flex-col gap-2 px-4 sm:px-0"
      aria-live="polite"
    >
      <AnimatePresence>
        {toasts.map((toast) => {
          const st = styles[toast.variant];
          return (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, x: 48, scale: 0.96 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 48, scale: 0.96 }}
              transition={{ type: 'spring', stiffness: 400, damping: 30 }}
              className={`pointer-events-auto relative overflow-hidden rounded-xl border p-3.5 shadow-lg ${st.wrap}`}
            >
              <span className={`absolute bottom-0 left-0 top-0 w-1 ${st.bar}`} />
              <div className="flex items-start gap-3 pl-1">
                {st.icon}
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold leading-snug">{toast.title}</p>
                  {toast.description && (
                    <p
                      className={`mt-0.5 text-[11px] leading-relaxed ${
                        toast.variant === 'slate' ? 'text-slate-300' : 'text-slate-600'
                      }`}
                    >
                      {toast.description}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => dismissToast(toast.id)}
                  className="rounded-md p-0.5 opacity-60 hover:opacity-100 cursor-pointer"
                  aria-label="Dismiss notification"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
};
