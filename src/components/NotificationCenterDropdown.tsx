import React, { useState, useRef, useEffect } from 'react';
import { 
  Bell, 
  AlertTriangle, 
  Crown, 
  Check, 
  CheckCheck, 
  Trash2, 
  ExternalLink, 
  Sparkles, 
  Volume2, 
  VolumeX, 
  Clock, 
  Filter,
  ShieldCheck,
  RefreshCw,
  X
} from 'lucide-react';
import { AppNotification } from '../types';
import { AudioAlert } from '../utils/audioAlert';
import { formatDateBR } from '../utils/formatters';

interface NotificationCenterDropdownProps {
  notifications: AppNotification[];
  onMarkAsRead: (id: string) => void;
  onMarkAllAsRead: () => void;
  onClearAll: () => void;
  onSelectNotification: (notification: AppNotification) => void;
  onSimulateCoverageAlert: () => void;
  onSimulateAdminChangeAlert: () => void;
}

export const NotificationCenterDropdown: React.FC<NotificationCenterDropdownProps> = ({
  notifications,
  onMarkAsRead,
  onMarkAllAsRead,
  onClearAll,
  onSelectNotification,
  onSimulateCoverageAlert,
  onSimulateAdminChangeAlert,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [activeFilter, setActiveFilter] = useState<'all' | 'coverage' | 'admin'>('all');
  const [soundEnabled, setSoundEnabled] = useState(() => AudioAlert.isSoundEnabled());
  const dropdownRef = useRef<HTMLDivElement>(null);

  const unreadCount = notifications.filter(n => !n.read).length;

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  const handleToggleSound = () => {
    const next = AudioAlert.toggleSound();
    setSoundEnabled(next);
  };

  const filteredNotifications = notifications.filter(n => {
    if (activeFilter === 'coverage') return n.type === 'coverage_request';
    if (activeFilter === 'admin') return n.type !== 'coverage_request';
    return true;
  });

  const formatRelativeTime = (isoString: string) => {
    try {
      const date = new Date(isoString);
      const now = new Date();
      const diffMs = now.getTime() - date.getTime();
      const diffMins = Math.floor(diffMs / 60000);
      const diffHours = Math.floor(diffMins / 60);

      if (diffMins < 1) return 'Agora mesmo';
      if (diffMins < 60) return `Há ${diffMins} min`;
      if (diffHours < 24) return `Hoje às ${date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`;
      return `${date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })} às ${date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`;
    } catch {
      return 'Recentemente';
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Trigger Bell Button */}
      <button
        type="button"
        onClick={() => setIsOpen(prev => !prev)}
        className={`relative flex items-center justify-center p-2 rounded-lg transition-all border ${
          isOpen
            ? 'bg-white/25 text-white border-white/40 shadow-xs'
            : unreadCount > 0
            ? 'bg-rose-500/20 text-white border-rose-400/40 hover:bg-rose-500/30'
            : 'bg-white/10 text-purple-100 hover:text-white hover:bg-white/15 border-white/15'
        }`}
        title="Central de Alertas e Notificações (Recepção)"
        aria-label="Abrir notificações"
      >
        <Bell className="w-4 h-4 text-white" />
        
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 px-1.5 py-0.2 min-w-[18px] text-[10px] font-black leading-tight text-white bg-rose-600 rounded-full border border-white tabular-nums shadow-sm animate-pulse">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown Panel */}
      {isOpen && (
        <div className="absolute right-0 mt-2 w-[340px] sm:w-[420px] bg-white rounded-2xl shadow-2xl border border-slate-200 z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-150 text-slate-900">
          {/* Header */}
          <div className="p-4 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-sm text-white">Central de Alertas</span>
                {unreadCount > 0 && (
                  <span className="text-[10px] font-bold bg-rose-500 text-white px-2 py-0.2 rounded-full tabular-nums">
                    {unreadCount} não {unreadCount === 1 ? 'lido' : 'lidos'}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Notificações da recepção e alterações de administradores
              </p>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleToggleSound}
                className="p-1.5 text-slate-400 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
                title={soundEnabled ? 'Silenciar alertas sonoros' : 'Ativar alertas sonoros'}
              >
                {soundEnabled ? (
                  <Volume2 className="w-4 h-4 text-[#88C874]" />
                ) : (
                  <VolumeX className="w-4 h-4 text-slate-400" />
                )}
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1.5 text-slate-400 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Quick Filter & Actions Bar */}
          <div className="px-3 py-2 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-1.5 text-xs">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setActiveFilter('all')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all ${
                  activeFilter === 'all'
                    ? 'bg-[#533082] text-white shadow-2xs'
                    : 'text-slate-600 hover:bg-slate-200'
                }`}
              >
                Todas ({notifications.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveFilter('coverage')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all ${
                  activeFilter === 'coverage'
                    ? 'bg-rose-600 text-white shadow-2xs'
                    : 'text-slate-600 hover:bg-slate-200'
                }`}
              >
                🚨 Coberturas ({notifications.filter(n => n.type === 'coverage_request').length})
              </button>
              <button
                type="button"
                onClick={() => setActiveFilter('admin')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all ${
                  activeFilter === 'admin'
                    ? 'bg-purple-700 text-white shadow-2xs'
                    : 'text-slate-600 hover:bg-slate-200'
                }`}
              >
                👑 Admins ({notifications.filter(n => n.type !== 'coverage_request').length})
              </button>
            </div>

            {unreadCount > 0 && (
              <button
                type="button"
                onClick={onMarkAllAsRead}
                className="text-[11px] text-purple-700 hover:text-purple-900 font-bold flex items-center gap-1 hover:underline"
                title="Marcar todas as notificações como lidas"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                <span>Marcar lidas</span>
              </button>
            )}
          </div>

          {/* Notifications List */}
          <div className="max-h-[360px] overflow-y-auto divide-y divide-slate-100">
            {filteredNotifications.length === 0 ? (
              <div className="p-8 text-center space-y-2">
                <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center mx-auto text-slate-400">
                  <Bell className="w-6 h-6" />
                </div>
                <h5 className="text-xs font-bold text-slate-700">Nenhum alerta recente</h5>
                <p className="text-[11px] text-slate-500 max-w-xs mx-auto">
                  Quando uma nova solicitação de cobertura for criada ou um administrador alterar a escala, os alertas aparecerão aqui em tempo real.
                </p>
              </div>
            ) : (
              filteredNotifications.map((notif) => {
                const isCoverage = notif.type === 'coverage_request';
                const isDelete = notif.type === 'admin_delete_shift';

                return (
                  <div
                    key={notif.id}
                    onClick={() => {
                      if (!notif.read) onMarkAsRead(notif.id);
                      onSelectNotification(notif);
                      setIsOpen(false);
                    }}
                    className={`p-3.5 hover:bg-slate-50 transition-colors cursor-pointer flex items-start gap-3 relative ${
                      !notif.read ? 'bg-purple-50/40' : ''
                    }`}
                  >
                    {/* Unread indicator */}
                    {!notif.read && (
                      <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0 mt-1.5 ring-2 ring-rose-200" />
                    )}

                    {/* Icon container */}
                    <div
                      className={`p-2 rounded-xl shrink-0 mt-0.5 ${
                        isCoverage
                          ? 'bg-rose-100 text-rose-700'
                          : isDelete
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-purple-100 text-[#533082]'
                      }`}
                    >
                      {isCoverage ? (
                        <AlertTriangle className="w-4 h-4" />
                      ) : isDelete ? (
                        <Trash2 className="w-4 h-4" />
                      ) : (
                        <Crown className="w-4 h-4" />
                      )}
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1 mb-0.5">
                        <span
                          className={`text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.2 rounded ${
                            isCoverage
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-purple-100 text-purple-900'
                          }`}
                        >
                          {isCoverage ? 'Cobertura Urgente' : 'Admin'}
                        </span>
                        <span className="text-[10px] text-slate-400 font-medium whitespace-nowrap flex items-center gap-0.5">
                          <Clock className="w-3 h-3" />
                          {formatRelativeTime(notif.createdAt)}
                        </span>
                      </div>

                      <h5 className="text-xs font-bold text-slate-900 leading-snug">
                        {notif.title}
                      </h5>

                      <p className="text-[11px] text-slate-600 line-clamp-2 mt-0.5">
                        {notif.message}
                      </p>

                      {/* Exact Changes diff badges */}
                      {notif.changes && notif.changes.length > 0 && (
                        <div className="mt-1.5 flex flex-wrap gap-1">
                          {notif.changes.map((diff, idx) => (
                            <span 
                              key={idx} 
                              className="inline-flex items-center gap-1 text-[10px] bg-white border border-slate-200 px-1.5 py-0.5 rounded text-slate-800 shadow-2xs"
                            >
                              <strong className="text-slate-600">{diff.label}:</strong>
                              {diff.from !== '-' && <span className="line-through text-slate-400">{diff.from}</span>}
                              {diff.from !== '-' && <span className="text-slate-400">➔</span>}
                              <span className="font-bold text-[#533082]">{diff.to}</span>
                            </span>
                          ))}
                        </div>
                      )}

                      {notif.unitName && (
                        <div className="flex items-center gap-2 mt-1.5 text-[10px] text-slate-500">
                          <span className="font-semibold text-slate-700">📍 {notif.unitName}</span>
                          {notif.date && (
                            <span>· {formatDateBR(notif.date)}</span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer with Simulation Tools for Reception & Testing */}
          <div className="p-3 bg-slate-50 border-t border-slate-200 space-y-2">
            <div className="flex items-center justify-between text-[11px] text-slate-500 font-medium">
              <span>Simulação de Alertas:</span>
              {notifications.length > 0 && (
                <button
                  type="button"
                  onClick={onClearAll}
                  className="text-slate-400 hover:text-rose-600 flex items-center gap-1 hover:underline text-[10px]"
                  title="Limpar histórico de notificações"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Limpar histórico</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  onSimulateCoverageAlert();
                }}
                className="px-2.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1 shadow-2xs transition-colors"
                title="Testar alerta visual de nova solicitação de cobertura"
              >
                <AlertTriangle className="w-3 h-3 text-rose-600" />
                <span>Testar Cobertura</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onSimulateAdminChangeAlert();
                }}
                className="px-2.5 py-1.5 bg-purple-50 hover:bg-purple-100 text-[#533082] border border-purple-200 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1 shadow-2xs transition-colors"
                title="Testar alerta visual de alteração de escala por administrador"
              >
                <Crown className="w-3 h-3 text-[#533082]" />
                <span>Testar Admin</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
