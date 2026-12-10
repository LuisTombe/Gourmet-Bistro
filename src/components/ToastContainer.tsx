import React from 'react';
import { useRestaurant } from '../context/RestaurantContext.tsx';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useRestaurant();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0">
      {toasts.map((toast) => {
        const isSuccess = toast.type === 'success';
        const isError = toast.type === 'error';

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-start gap-3 p-3.5 rounded-xl shadow-lg border backdrop-blur-md transition-all transform animate-in slide-in-from-bottom-3 duration-200 ${
              isSuccess
                ? 'bg-ink text-white border-success/60'
                : isError
                ? 'bg-secondary text-white border-surface-blush/40'
                : 'bg-ink text-white border-accent/60'
            }`}
          >
            <div className="shrink-0 mt-0.5">
              {isSuccess && <CheckCircle2 className="w-5 h-5 text-emerald-300" />}
              {isError && <AlertCircle className="w-5 h-5 text-surface-blush" />}
              {!isSuccess && !isError && <Info className="w-5 h-5 text-surface-blush" />}
            </div>

            <div className="flex-1 text-xs leading-relaxed font-medium text-white">
              {toast.message}
            </div>

            <button
              onClick={() => dismissToast(toast.id)}
              className="text-white/75 hover:text-white p-1 rounded-md shrink-0 cursor-pointer"
              aria-label="Cerrar notificación"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
