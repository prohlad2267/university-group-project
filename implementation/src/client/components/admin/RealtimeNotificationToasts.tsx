import React from 'react';
import { ShoppingBag, AlertTriangle, AlertCircle, X, ChevronRight, Volume2, VolumeX, ArrowRight } from 'lucide-react';
import { RealtimeAlertItem } from '../../hooks/useRealtimeNotifications.js';

interface RealtimeNotificationToastsProps {
  toasts: RealtimeAlertItem[];
  onDismiss: (id: string) => void;
  onNavigate: (route: string) => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
}

export const RealtimeNotificationToasts: React.FC<RealtimeNotificationToastsProps> = ({
  toasts,
  onDismiss,
  onNavigate,
  soundEnabled,
  onToggleSound,
}) => {
  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-20 right-4 z-50 flex flex-col gap-3 max-w-sm w-full pointer-events-none">
      {toasts.map((toast) => {
        const isOrder = toast.category === 'NEW_ORDER' || toast.type === 'success';
        const isOutOfStock = toast.title.toLowerCase().includes('out of stock');

        return (
          <div
            key={toast._id || toast.id}
            className={`pointer-events-auto transform transition-all duration-300 animate-in slide-in-from-top-4 fade-in rounded-2xl p-4 shadow-2xl border backdrop-blur-md ${
              isOrder
                ? 'bg-slate-950/95 text-white border-emerald-500/40 ring-1 ring-emerald-500/20'
                : isOutOfStock
                ? 'bg-slate-950/95 text-white border-rose-500/40 ring-1 ring-rose-500/20'
                : 'bg-slate-950/95 text-white border-amber-500/40 ring-1 ring-amber-500/20'
            }`}
          >
            {/* Header row with badge, sound, and close button */}
            <div className="flex items-center justify-between gap-2 mb-2">
              <div className="flex items-center gap-2">
                <div
                  className={`w-6 h-6 rounded-lg flex items-center justify-center font-bold text-xs ${
                    isOrder
                      ? 'bg-emerald-500/20 text-emerald-400'
                      : isOutOfStock
                      ? 'bg-rose-500/20 text-rose-400'
                      : 'bg-amber-500/20 text-amber-400'
                  }`}
                >
                  {isOrder ? (
                    <ShoppingBag className="w-3.5 h-3.5" />
                  ) : (
                    <AlertTriangle className="w-3.5 h-3.5" />
                  )}
                </div>
                <span
                  className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full ${
                    isOrder
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : isOutOfStock
                      ? 'bg-rose-500/20 text-rose-300'
                      : 'bg-amber-500/20 text-amber-300'
                  }`}
                >
                  {isOrder ? 'New Order Alert' : isOutOfStock ? 'Critical Out of Stock' : 'Low Stock Warning'}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  onClick={onToggleSound}
                  title={soundEnabled ? 'Mute Chimes' : 'Unmute Chimes'}
                  className="p-1 text-slate-400 hover:text-white transition rounded-md"
                >
                  {soundEnabled ? <Volume2 className="w-3 h-3 text-indigo-400" /> : <VolumeX className="w-3 h-3 text-slate-500" />}
                </button>
                <button
                  onClick={() => onDismiss(toast._id || toast.id || '')}
                  className="p-1 text-slate-400 hover:text-white transition rounded-md"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Title & Description */}
            <h4 className="text-xs font-bold text-slate-100">{toast.title}</h4>
            <p className="text-[11px] text-slate-300 mt-1 leading-snug line-clamp-3">
              {toast.message}
            </p>

            {/* Quick Action Button */}
            <div className="mt-3 pt-2.5 border-t border-slate-800 flex items-center justify-between">
              <span className="text-[10px] text-slate-500 font-mono">
                {new Date(toast.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
              </span>

              <button
                onClick={() => {
                  onDismiss(toast._id || toast.id || '');
                  if (isOrder) {
                    onNavigate('/admin?tab=orders');
                  } else {
                    onNavigate('/admin?tab=inventory');
                  }
                }}
                className={`px-3 py-1 rounded-xl text-[11px] font-bold flex items-center gap-1 transition ${
                  isOrder
                    ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black'
                    : 'bg-indigo-600 hover:bg-indigo-500 text-white'
                }`}
              >
                <span>{isOrder ? 'View Order' : 'Restock Now'}</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
};
