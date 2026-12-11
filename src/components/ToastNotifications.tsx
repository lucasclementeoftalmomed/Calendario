import React, { useState, useEffect } from 'react';
import { 
  AlertTriangle, 
  CheckCircle2, 
  Calendar, 
  Clock, 
  X, 
  ArrowRight, 
  Sparkles, 
  ShieldAlert, 
  Crown, 
  UserCheck, 
  Trash2,
  Volume2,
  VolumeX
} from 'lucide-react';
import { AppNotification } from '../types';
import { AudioAlert } from '../utils/audioAlert';

export interface ActiveToast extends AppNotification {
  toastId: string;
  durationMs: number;
  addedAt: number;
}

interface ToastNotificationsProps {
  toasts: ActiveToast[];
  onDismiss: (toastId: string) => void;
  onActionClick: (notification: AppNotification) => void;
}

export const ToastNotifications: React.FC<ToastNotificationsProps> = ({
  toasts,
  onDismiss,
  onActionClick,
}) => {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [soundOn, setSoundOn] = useState(() => AudioAlert.isSoundEnabled());

  const handleToggleSound = (e: React.MouseEvent) => {
    e.stopPropagation();
    const next = AudioAlert.toggleSound();
    setSoundOn(next);
  };

  if (toasts.length === 0) return null;

  return (
    <div 
      aria-live="assertive"
      className="fixed top-4 right-3 sm:right-5 z-50 flex flex-col gap-3 max-w-sm sm:max-w-md w-full pointer-events-none"
    >
      {toasts.map((toast) => {
        const isCoverage = toast.type === 'coverage_request';
        const isDelete = toast.type === 'admin_delete_shift';
        const isHovered = hoveredId === toast.toastId;

        return (
          <div
            key={toast.toastId}
            onMouseEnter={() => setHoveredId(toast.toastId)}
            onMouseLeave={() => setHoveredId(null)}
            className={`pointer-events-auto w-full rounded-2xl p-4 shadow-2xl border transition-all transform animate-in slide-in-from-top-4 duration-300 backdrop-blur-md overflow-hidden relative ${
              isCoverage
                ? 'bg-rose-50/95 border-rose-300 ring-2 ring-rose-500/20 text-rose-950'
                : isDelete
                ? 'bg-amber-50/95 border-amber-300 ring-2 ring-amber-500/20 text-amber-950'
                : 'bg-purple-50/95 border-purple-300 ring-2 ring-[#533082]/20 text-slate-900'
            }`}
          >
            {/* Header / Badge Row */}
            <div className="flex items-center justify-between gap-2 mb-2">
              <div className="flex items-center gap-1.5 flex-wrap">
                {isCoverage ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-rose-600 text-white shadow-xs">
                    <span className="w-2 h-2 rounded-full bg-white animate-ping shrink-0" />
                    Solicitação de Cobertura
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-[#533082] text-white shadow-xs">
                    <Crown className="w-3 h-3 text-[#88C874] shrink-0" />
                    Admin OftalmoMed
                  </span>
                )}

                {toast.unitName && (
                  <span className="text-[11px] font-bold text-slate-700 bg-white/70 px-2 py-0.5 rounded-md border border-slate-200">
                    📍 {toast.unitName}
                  </span>
                )}
              </div>

              {/* Sound & Close Buttons */}
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={handleToggleSound}
                  title={soundOn ? 'Desativar som dos alertas' : 'Ativar som dos alertas'}
                  className="p-1 text-slate-400 hover:text-slate-700 hover:bg-black/5 rounded-lg transition-colors"
                >
                  {soundOn ? (
                    <Volume2 className="w-3.5 h-3.5 text-purple-700" />
                  ) : (
                    <VolumeX className="w-3.5 h-3.5 text-slate-400" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => onDismiss(toast.toastId)}
                  className="p-1 text-slate-400 hover:text-slate-700 hover:bg-black/5 rounded-lg transition-colors"
                  title="Fechar notificação"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Title & Body */}
            <div className="space-y-1">
              <h4 className="text-sm font-extrabold text-slate-900 leading-snug flex items-center gap-1.5">
                {isCoverage && <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />}
                {!isCoverage && !isDelete && <CheckCircle2 className="w-4 h-4 text-[#533082] shrink-0" />}
                {isDelete && <Trash2 className="w-4 h-4 text-amber-700 shrink-0" />}
                <span>{toast.title}</span>
              </h4>

              <p className="text-xs text-slate-700 leading-relaxed font-normal">
                {toast.message}
              </p>

              {/* Exact Changes Diff Box (Simplificado e Visual) */}
              {toast.changes && toast.changes.length > 0 && (
                <div className="mt-2 p-2.5 bg-white/90 rounded-xl border border-slate-200/90 shadow-2xs space-y-1.5">
                  <div className="text-[10px] font-black uppercase tracking-wider text-slate-500 flex items-center justify-between">
                    <span>Mudanças na Escala</span>
                    <span className="text-[9px] font-normal text-slate-400">Antes ➔ Depois</span>
                  </div>
                  <div className="space-y-1">
                    {toast.changes.map((diff, idx) => (
                      <div 
                        key={idx} 
                        className="flex items-center justify-between gap-1.5 text-xs bg-slate-50/90 px-2 py-1 rounded-lg border border-slate-200/60"
                      >
                        <span className="font-bold text-slate-700 text-[11px] shrink-0">{diff.label}:</span>
                        <div className="flex items-center gap-1 text-right font-medium text-[11px] min-w-0">
                          {diff.from !== '-' && (
                            <>
                              <span className="line-through text-slate-400 truncate max-w-[100px] sm:max-w-[120px]">{diff.from}</span>
                              <span className="text-slate-400 font-bold">➔</span>
                            </>
                          )}
                          <span className="font-bold text-[#533082] bg-purple-100/90 px-1.5 py-0.5 rounded text-[11px] truncate max-w-[130px] sm:max-w-[150px]">
                            {diff.to}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {toast.authorName && (
                <div className="text-[10px] text-slate-500 font-medium pt-0.5">
                  Realizado por: <strong className="text-slate-700">{toast.authorName}</strong>
                </div>
              )}
            </div>

            {/* Quick Action Button */}
            {toast.action && (
              <div className="mt-3 pt-2.5 border-t border-black/5 flex items-center justify-between gap-2">
                <span className="text-[10px] text-slate-500">
                  Notificação para Recepção & Equipe
                </span>
                <button
                  type="button"
                  onClick={() => onActionClick(toast)}
                  className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold transition-all shadow-xs ${
                    isCoverage
                      ? 'bg-rose-600 hover:bg-rose-700 text-white'
                      : 'bg-[#533082] hover:bg-[#43236b] text-white'
                  }`}
                >
                  <span>{toast.action.label}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Remaining time progress bar */}
            <div className="absolute bottom-0 left-0 right-0 h-1 bg-black/10 overflow-hidden">
              <div
                className={`h-full transition-all linear ${
                  isCoverage ? 'bg-rose-600' : 'bg-[#533082]'
                }`}
                style={{
                  animation: `shrinkWidth ${toast.durationMs}ms linear forwards`,
                  animationPlayState: isHovered ? 'paused' : 'running',
                }}
              />
            </div>
          </div>
        );
      })}

      <style>{`
        @keyframes shrinkWidth {
          from { width: 100%; }
          to { width: 0%; }
        }
      `}</style>
    </div>
  );
};
