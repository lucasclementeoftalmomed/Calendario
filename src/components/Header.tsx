import React, { useState, useRef, useEffect } from 'react';
import { 
  Calendar, 
  Building2, 
  AlertTriangle, 
  BarChart3, 
  Users, 
  ShieldCheck, 
  Trash2,
  Share2,
  RefreshCw,
  ChevronDown,
  Hospital,
  Crown,
  LayoutGrid,
  DollarSign,
  History,
  Settings,
  X
} from 'lucide-react';
import { UserRole, AppNotification, NavigationTab } from '../types';
import { NotificationCenterDropdown } from './NotificationCenterDropdown';

interface HeaderProps {
  activeTab: NavigationTab;
  setActiveTab: (tab: NavigationTab) => void;
  urgentAlertsCount: number;
  currentUserEmail: string;
  currentUserRole: UserRole;
  isAuthorizedAdmin: boolean;
  onSelectUser: (email: string) => void;
  onAdminAuthenticated?: (email: string) => void;
  onLogoutAdmin?: () => void;
  onRequestAdminLogin?: (targetEmail?: string) => void;
  onResetData: () => void;
  onOpenShareModal: () => void;
  professionalsCount: number;
  notifications?: AppNotification[];
  onMarkNotificationAsRead?: (id: string) => void;
  onMarkAllNotificationsAsRead?: () => void;
  onClearNotifications?: () => void;
  onSelectNotification?: (notification: AppNotification) => void;
  onSimulateCoverageAlert?: () => void;
  onSimulateAdminChangeAlert?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  urgentAlertsCount,
  currentUserEmail,
  currentUserRole,
  isAuthorizedAdmin,
  onSelectUser,
  onAdminAuthenticated,
  onLogoutAdmin,
  onRequestAdminLogin,
  onResetData,
  onOpenShareModal,
  professionalsCount,
  notifications = [],
  onMarkNotificationAsRead = () => {},
  onMarkAllNotificationsAsRead = () => {},
  onClearNotifications = () => {},
  onSelectNotification = () => {},
  onSimulateCoverageAlert = () => {},
  onSimulateAdminChangeAlert = () => {},
}) => {
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isHubModalOpen, setIsHubModalOpen] = useState(false);
  const [customEmailInput, setCustomEmailInput] = useState('');
  const menuRef = useRef<HTMLDivElement>(null);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleRequestAdminAccess = (adminEmail: string) => {
    if (onAdminAuthenticated) {
      onAdminAuthenticated(adminEmail);
    } else {
      onSelectUser(adminEmail);
    }
    setIsUserMenuOpen(false);
  };

  const handleCustomEmailSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = customEmailInput.trim().toLowerCase();
    if (clean) {
      handleRequestAdminAccess(clean);
      setCustomEmailInput('');
    }
  };

  const getUserDisplayName = () => {
    if (currentUserEmail === 'lucas.clemente@clinicaoftalmomed.com.br') {
      return 'Lucas Clemente';
    }
    if (currentUserEmail === 'stefanie.jardim@clinicaoftalmomed.com.br') {
      return 'Stefanie Jardim';
    }
    if (currentUserRole === 'recepcao') {
      return 'Unidade (Recepção)';
    }
    if (currentUserEmail === 'admin@clinicaoftalmomed.com.br') {
      return 'Edição Livre';
    }
    return currentUserEmail.split('@')[0];
  };

  const handleSelectNav = (tab: NavigationTab) => {
    setActiveTab(tab);
    setIsHubModalOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#533082] text-white border-b border-[#43236b] shadow-md w-full">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-2 sm:gap-4 h-16">
          {/* Logo OftalmoMed & Menu Inicial Button */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <div className="flex items-center gap-2">
              <img 
                src="/oftalmomed-logo.png" 
                alt="Clínica OftalmoMed" 
                className="h-8 sm:h-9 w-auto max-w-[140px] sm:max-w-[180px] object-contain drop-shadow-xs"
                onError={(e) => {
                  (e.target as HTMLElement).style.display = 'none';
                }}
              />
              <div className="hidden xl:flex flex-col">
                <span className="text-[10px] font-bold text-[#88C874] bg-white/10 px-2 py-0.5 rounded-full border border-white/10 tracking-wide">
                  29 Clínicas OftalmoMed
                </span>
                <span className="text-[10px] text-purple-200 mt-0.5">
                  Escala & Prestadores
                </span>
              </div>
            </div>

            {/* Menu Inicial Button (Executive Hub) */}
            <button
              onClick={() => setIsHubModalOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#88C874] text-slate-900 font-extrabold text-xs hover:bg-[#7bc066] transition-all shadow-xs"
              title="Abrir Central de Módulos e Menu Inicial"
            >
              <LayoutGrid className="w-3.5 h-3.5 text-slate-900" />
              <span>Menu Inicial</span>
            </button>
          </div>

          {/* Quick Tabs - Desktop */}
          <nav className="hidden lg:flex items-center gap-1 bg-black/20 p-1 rounded-xl border border-white/10">
            {/* Dashboard */}
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg transition-all whitespace-nowrap ${
                activeTab === 'dashboard'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-purple-100 hover:text-white hover:bg-white/10'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>Dashboard</span>
            </button>

            {/* Calendário */}
            <button
              onClick={() => setActiveTab('calendar')}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg transition-all whitespace-nowrap ${
                activeTab === 'calendar'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-purple-100 hover:text-white hover:bg-white/10'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Calendário</span>
            </button>

            {/* Coberturas */}
            <button
              onClick={() => setActiveTab('coverage')}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg transition-all whitespace-nowrap ${
                activeTab === 'coverage'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-purple-100 hover:text-white hover:bg-white/10'
              }`}
            >
              <AlertTriangle className={`w-3.5 h-3.5 ${activeTab === 'coverage' ? 'text-amber-600' : 'text-amber-300'}`} />
              <span>Coberturas</span>
              {urgentAlertsCount > 0 && (
                <span className="ml-1 px-1.5 py-0.2 text-[10px] font-bold rounded-full bg-rose-500 text-white tabular-nums animate-pulse">
                  {urgentAlertsCount}
                </span>
              )}
            </button>

            {/* Admin only direct tabs */}
            {isAuthorizedAdmin && (
              <>
                <button
                  onClick={() => setActiveTab('financial')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg transition-all whitespace-nowrap ${
                    activeTab === 'financial'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-purple-100 hover:text-white hover:bg-white/10'
                  }`}
                >
                  <DollarSign className="w-3.5 h-3.5" />
                  <span>Financeiro</span>
                </button>

                <button
                  onClick={() => setActiveTab('professionals')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg transition-all whitespace-nowrap ${
                    activeTab === 'professionals'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-purple-100 hover:text-white hover:bg-white/10'
                  }`}
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>Prestadores ({professionalsCount})</span>
                </button>

                <button
                  onClick={() => setActiveTab('matrix')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg transition-all whitespace-nowrap ${
                    activeTab === 'matrix'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-purple-100 hover:text-white hover:bg-white/10'
                  }`}
                >
                  <Building2 className="w-3.5 h-3.5" />
                  <span>29 Clínicas</span>
                </button>
              </>
            )}
          </nav>

          {/* Right Action Buttons & User Menu Suspenso */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Notification Center */}
            <NotificationCenterDropdown
              notifications={notifications}
              onMarkAsRead={onMarkNotificationAsRead}
              onMarkAllAsRead={onMarkAllNotificationsAsRead}
              onClearAll={onClearNotifications}
              onSelectNotification={onSelectNotification}
              onSimulateCoverageAlert={onSimulateCoverageAlert}
              onSimulateAdminChangeAlert={onSimulateAdminChangeAlert}
            />

            {/* Share Clinic Link Button */}
            <button
              onClick={onOpenShareModal}
              className="flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-bold bg-white/10 hover:bg-white/20 text-white border border-white/20 transition-all shadow-xs"
              title="Gerar e copiar link direto da agenda para enviar às clínicas"
            >
              <Share2 className="w-3.5 h-3.5 text-[#88C874]" />
              <span className="hidden sm:inline">Link Clínicas</span>
            </button>

            {/* Menu Suspenso: Seletor de Perfil / Usuário */}
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setIsUserMenuOpen(prev => !prev)}
                className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-bold transition-all border shadow-xs ${
                  isAuthorizedAdmin
                    ? 'bg-[#88C874] text-slate-900 border-[#88C874] hover:bg-[#7bc066]'
                    : 'bg-white/15 text-white border-white/25 hover:bg-white/25'
                }`}
                title="Abrir menu suspenso de perfil e permissões"
              >
                {isAuthorizedAdmin ? (
                  <Crown className="w-3.5 h-3.5 text-slate-900 shrink-0" />
                ) : (
                  <Hospital className="w-3.5 h-3.5 text-[#88C874] shrink-0" />
                )}
                <span className="max-w-[100px] sm:max-w-[130px] truncate">
                  {getUserDisplayName()}
                </span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${isUserMenuOpen ? 'rotate-180' : ''}`} />
              </button>

              {/* Menu Suspenso (Dropdown Box) */}
              {isUserMenuOpen && (
                <div className="absolute right-0 top-full mt-2 w-76 sm:w-84 bg-white text-slate-900 rounded-xl shadow-2xl border border-slate-200 z-50 p-2 animate-in fade-in slide-in-from-top-2 duration-150">
                  <div className="px-3 py-2 border-b border-slate-100">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-600 block">
                      Modo de Uso · OftalmoMed
                    </span>
                    <p className="text-xs text-slate-700 font-medium mt-0.5">
                      Edição liberada para todos sem necessidade de login
                    </p>
                  </div>

                  <div className="py-1.5 space-y-1">
                    {/* Opção Padrão: Edição Livre */}
                    <button
                      type="button"
                      onClick={() => handleRequestAdminAccess('admin@clinicaoftalmomed.com.br')}
                      className={`w-full text-left p-2.5 rounded-lg transition-colors flex items-start gap-2.5 ${
                        isAuthorizedAdmin && currentUserEmail === 'admin@clinicaoftalmomed.com.br'
                          ? 'bg-emerald-50 border border-emerald-200'
                          : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0 mt-0.5">
                        <Crown className="w-4 h-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-900 flex items-center gap-1">
                            Edição Completa (Sem Login)
                            {isAuthorizedAdmin && currentUserEmail === 'admin@clinicaoftalmomed.com.br' && (
                              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 inline" />
                            )}
                          </span>
                          {isAuthorizedAdmin && currentUserEmail === 'admin@clinicaoftalmomed.com.br' && (
                            <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100 px-1.5 py-0.2 rounded">
                              Ativo
                            </span>
                          )}
                        </div>
                        <span className="inline-block mt-1 text-[10px] text-emerald-800 bg-emerald-50 px-1.5 py-0.5 rounded font-medium">
                          ✅ Edição total: Escalas, Prestadores, Diárias e Financeiro
                        </span>
                      </div>
                    </button>

                    {/* Opção 2: Lucas Clemente */}
                    <button
                      type="button"
                      onClick={() => handleRequestAdminAccess('lucas.clemente@clinicaoftalmomed.com.br')}
                      className={`w-full text-left p-2.5 rounded-lg transition-colors flex items-start gap-2.5 ${
                        currentUserEmail === 'lucas.clemente@clinicaoftalmomed.com.br' && isAuthorizedAdmin
                          ? 'bg-emerald-50 border border-emerald-200'
                          : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0 mt-0.5">
                        <Crown className="w-4 h-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-900 flex items-center gap-1">
                            Lucas Clemente
                            {isAuthorizedAdmin && currentUserEmail === 'lucas.clemente@clinicaoftalmomed.com.br' && (
                              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 inline" />
                            )}
                          </span>
                          {currentUserEmail === 'lucas.clemente@clinicaoftalmomed.com.br' && isAuthorizedAdmin && (
                            <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100 px-1.5 py-0.2 rounded">
                              Ativo
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500 truncate">
                          lucas.clemente@clinicaoftalmomed.com.br
                        </p>
                      </div>
                    </button>

                    {/* Opção 3: Stefanie Jardim */}
                    <button
                      type="button"
                      onClick={() => handleRequestAdminAccess('stefanie.jardim@clinicaoftalmomed.com.br')}
                      className={`w-full text-left p-2.5 rounded-lg transition-colors flex items-start gap-2.5 ${
                        currentUserEmail === 'stefanie.jardim@clinicaoftalmomed.com.br' && isAuthorizedAdmin
                          ? 'bg-emerald-50 border border-emerald-200'
                          : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0 mt-0.5">
                        <Crown className="w-4 h-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-900 flex items-center gap-1">
                            Stefanie Jardim
                            {isAuthorizedAdmin && currentUserEmail === 'stefanie.jardim@clinicaoftalmomed.com.br' && (
                              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 inline" />
                            )}
                          </span>
                          {currentUserEmail === 'stefanie.jardim@clinicaoftalmomed.com.br' && isAuthorizedAdmin && (
                            <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100 px-1.5 py-0.2 rounded">
                              Ativo
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500 truncate">
                          stefanie.jardim@clinicaoftalmomed.com.br
                        </p>
                      </div>
                    </button>

                    {/* Opção 4: Visualização Unidade (Recepção) */}
                    <button
                      type="button"
                      onClick={() => {
                        if (onLogoutAdmin) {
                          onLogoutAdmin();
                        } else {
                          onSelectUser('recepcao@clinicaoftalmomed.com.br');
                        }
                        setIsUserMenuOpen(false);
                      }}
                      className={`w-full text-left p-2.5 rounded-lg transition-colors flex items-start gap-2.5 ${
                        currentUserRole === 'recepcao'
                          ? 'bg-purple-50 border border-purple-200'
                          : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="w-7 h-7 rounded-lg bg-purple-100 text-[#533082] flex items-center justify-center shrink-0 mt-0.5">
                        <Hospital className="w-4 h-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-900">
                            Visualização Unidade (Recepção)
                          </span>
                          {currentUserRole === 'recepcao' && (
                            <span className="text-[10px] font-bold text-[#533082] bg-purple-100 px-1.5 py-0.2 rounded">
                              Ativo
                            </span>
                          )}
                        </div>
                        <span className="inline-block mt-1 text-[10px] text-slate-700 bg-slate-100 px-1.5 py-0.5 rounded font-medium">
                          👁️ Oculta financeiro: Confirmar presença & Cobertura
                        </span>
                      </div>
                    </button>
                  </div>

                  {/* Identificar com qualquer e-mail */}
                  <form onSubmit={handleCustomEmailSubmit} className="pt-2 mt-1 border-t border-slate-100 px-1">
                    <label className="text-[10px] font-bold text-slate-500 block mb-1">
                      Entrar com qualquer e-mail (opcional):
                    </label>
                    <div className="flex gap-1">
                      <input
                        type="email"
                        placeholder="qualquer@email.com"
                        value={customEmailInput}
                        onChange={(e) => setCustomEmailInput(e.target.value)}
                        className="flex-1 text-xs px-2.5 py-1.5 border border-slate-300 rounded-lg bg-slate-50 focus:bg-white focus:outline-hidden focus:ring-1 focus:ring-[#533082]"
                      />
                      <button
                        type="submit"
                        className="px-2.5 py-1.5 bg-[#533082] text-white text-xs font-bold rounded-lg hover:bg-[#43236b]"
                      >
                        Usar
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </div>

            {/* Sample demo data restore (Only admins) */}
            {isAuthorizedAdmin && (
              <button
                onClick={onResetData}
                title="Carregar dados de demonstração da OftalmoMed"
                className="p-1.5 text-purple-200 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Mobile Navigation bar */}
        <div className="lg:hidden flex items-center border-t border-white/10 py-1.5 overflow-x-auto gap-1 text-xs scrollbar-none">
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`px-2.5 py-1 rounded-lg font-bold whitespace-nowrap ${
              activeTab === 'dashboard' ? 'bg-[#88C874] text-slate-900' : 'text-purple-100 hover:text-white'
            }`}
          >
            Dashboard
          </button>
          <button
            onClick={() => setActiveTab('calendar')}
            className={`px-2.5 py-1 rounded-lg font-bold whitespace-nowrap ${
              activeTab === 'calendar' ? 'bg-[#88C874] text-slate-900' : 'text-purple-100 hover:text-white'
            }`}
          >
            Calendário
          </button>
          <button
            onClick={() => setActiveTab('coverage')}
            className={`px-2.5 py-1 rounded-lg font-bold whitespace-nowrap flex items-center gap-1 ${
              activeTab === 'coverage' ? 'bg-[#88C874] text-slate-900' : 'text-purple-100 hover:text-white'
            }`}
          >
            Coberturas
            {urgentAlertsCount > 0 && (
              <span className="px-1 text-[10px] bg-rose-500 text-white rounded-full">
                {urgentAlertsCount}
              </span>
            )}
          </button>
          {isAuthorizedAdmin && (
            <>
              <button
                onClick={() => setActiveTab('financial')}
                className={`px-2.5 py-1 rounded-lg font-bold whitespace-nowrap ${
                  activeTab === 'financial' ? 'bg-[#88C874] text-slate-900' : 'text-purple-100 hover:text-white'
                }`}
              >
                Financeiro
              </button>
              <button
                onClick={() => setActiveTab('professionals')}
                className={`px-2.5 py-1 rounded-lg font-bold whitespace-nowrap ${
                  activeTab === 'professionals' ? 'bg-[#88C874] text-slate-900' : 'text-purple-100 hover:text-white'
                }`}
              >
                Prestadores
              </button>
            </>
          )}
        </div>
      </div>

      {/* MODAL: MENU INICIAL ORGANIZADO (CENTRAL DE MÓDULOS) */}
      {isHubModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl border border-slate-200 overflow-hidden text-slate-900">
            <div className="px-6 py-4 bg-[#533082] text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <LayoutGrid className="w-5 h-5 text-[#88C874]" />
                <div>
                  <h3 className="text-base font-extrabold text-white">Menu Inicial · Sistema OftalmoMed</h3>
                  <p className="text-[11px] text-purple-200">
                    {isAuthorizedAdmin ? 'Painel Administrativo Completo' : 'Painel de Acesso da Unidade'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsHubModalOpen(false)}
                className="p-1 text-purple-200 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 max-h-[80vh] overflow-y-auto space-y-6">
              {/* Seção 1: Operação e Escalas */}
              <div>
                <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-3">
                  Operação Diária & Escalas
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    onClick={() => handleSelectNav('dashboard')}
                    className={`p-3.5 rounded-xl border text-left flex items-start gap-3 transition-all ${
                      activeTab === 'dashboard'
                        ? 'border-[#533082] bg-purple-50 ring-2 ring-[#533082]/20'
                        : 'border-slate-200 hover:border-purple-300 hover:bg-slate-50'
                    }`}
                  >
                    <div className="w-9 h-9 rounded-xl bg-purple-100 text-[#533082] flex items-center justify-center shrink-0">
                      <BarChart3 className="w-5 h-5" />
                    </div>
                    <div>
                      <h5 className="text-xs font-extrabold text-slate-900">Dashboard</h5>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {isAuthorizedAdmin ? 'Indicadores gerais e custos das 29 unidades' : 'Plantões do dia e métricas da unidade'}
                      </p>
                    </div>
                  </button>

                  <button
                    onClick={() => handleSelectNav('calendar')}
                    className={`p-3.5 rounded-xl border text-left flex items-start gap-3 transition-all ${
                      activeTab === 'calendar'
                        ? 'border-[#533082] bg-purple-50 ring-2 ring-[#533082]/20'
                        : 'border-slate-200 hover:border-purple-300 hover:bg-slate-50'
                    }`}
                  >
                    <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
                      <Calendar className="w-5 h-5" />
                    </div>
                    <div>
                      <h5 className="text-xs font-extrabold text-slate-900">Calendário de Escalas</h5>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Grade mensal, confirmação por WhatsApp e cópia de prestador
                      </p>
                    </div>
                  </button>

                  <button
                    onClick={() => handleSelectNav('coverage')}
                    className={`p-3.5 rounded-xl border text-left flex items-start gap-3 transition-all ${
                      activeTab === 'coverage'
                        ? 'border-[#533082] bg-purple-50 ring-2 ring-[#533082]/20'
                        : 'border-slate-200 hover:border-purple-300 hover:bg-slate-50'
                    }`}
                  >
                    <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0 relative">
                      <AlertTriangle className="w-5 h-5" />
                      {urgentAlertsCount > 0 && (
                        <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-500 text-white text-[9px] font-bold flex items-center justify-center">
                          {urgentAlertsCount}
                        </span>
                      )}
                    </div>
                    <div>
                      <h5 className="text-xs font-extrabold text-slate-900">Central de Coberturas</h5>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Registro de ausências e alocação urgente de substitutos
                      </p>
                    </div>
                  </button>

                  <button
                    onClick={() => handleSelectNav('history')}
                    className={`p-3.5 rounded-xl border text-left flex items-start gap-3 transition-all ${
                      activeTab === 'history'
                        ? 'border-[#533082] bg-purple-50 ring-2 ring-[#533082]/20'
                        : 'border-slate-200 hover:border-purple-300 hover:bg-slate-50'
                    }`}
                  >
                    <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                      <History className="w-5 h-5" />
                    </div>
                    <div>
                      <h5 className="text-xs font-extrabold text-slate-900">Histórico de Alterações</h5>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Registro de auditoria com data, autor e alterações realizadas
                      </p>
                    </div>
                  </button>
                </div>
              </div>

              {/* Seção 2: Gestão Administrativa & Finanças (Exclusivo Administrador) */}
              {isAuthorizedAdmin && (
                <div>
                  <h4 className="text-[11px] font-bold uppercase tracking-wider text-[#533082] mb-3 flex items-center gap-1.5">
                    <Crown className="w-3.5 h-3.5 text-[#88C874]" />
                    <span>Módulos Administrativos & Financeiros</span>
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      onClick={() => handleSelectNav('financial')}
                      className={`p-3.5 rounded-xl border text-left flex items-start gap-3 transition-all ${
                        activeTab === 'financial'
                          ? 'border-[#533082] bg-purple-50 ring-2 ring-[#533082]/20'
                          : 'border-slate-200 hover:border-purple-300 hover:bg-slate-50'
                      }`}
                    >
                      <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
                        <DollarSign className="w-5 h-5" />
                      </div>
                      <div>
                        <h5 className="text-xs font-extrabold text-slate-900">Gestão Financeira</h5>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          Conferência de diárias, aprovação de pagamentos e exportação CSV
                        </p>
                      </div>
                    </button>

                    <button
                      onClick={() => handleSelectNav('professionals')}
                      className={`p-3.5 rounded-xl border text-left flex items-start gap-3 transition-all ${
                        activeTab === 'professionals'
                          ? 'border-[#533082] bg-purple-50 ring-2 ring-[#533082]/20'
                          : 'border-slate-200 hover:border-purple-300 hover:bg-slate-50'
                      }`}
                    >
                      <div className="w-9 h-9 rounded-xl bg-purple-100 text-[#533082] flex items-center justify-center shrink-0">
                        <Users className="w-5 h-5" />
                      </div>
                      <div>
                        <h5 className="text-xs font-extrabold text-slate-900">Prestadores & Diárias</h5>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          Oftalmo (R$ 1.300) e Opto (R$ 450) com ajustes manuais
                        </p>
                      </div>
                    </button>

                    <button
                      onClick={() => handleSelectNav('matrix')}
                      className={`p-3.5 rounded-xl border text-left flex items-start gap-3 transition-all ${
                        activeTab === 'matrix'
                          ? 'border-[#533082] bg-purple-50 ring-2 ring-[#533082]/20'
                          : 'border-slate-200 hover:border-purple-300 hover:bg-slate-50'
                      }`}
                    >
                      <div className="w-9 h-9 rounded-xl bg-blue-100 text-blue-800 flex items-center justify-center shrink-0">
                        <Building2 className="w-5 h-5" />
                      </div>
                      <div>
                        <h5 className="text-xs font-extrabold text-slate-900">Matriz das 29 Clínicas</h5>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          Tabela de todas as unidades simultâneas dia a dia no mês
                        </p>
                      </div>
                    </button>

                    <button
                      onClick={() => handleSelectNav('reports')}
                      className={`p-3.5 rounded-xl border text-left flex items-start gap-3 transition-all ${
                        activeTab === 'reports'
                          ? 'border-[#533082] bg-purple-50 ring-2 ring-[#533082]/20'
                          : 'border-slate-200 hover:border-purple-300 hover:bg-slate-50'
                      }`}
                    >
                      <div className="w-9 h-9 rounded-xl bg-indigo-100 text-indigo-800 flex items-center justify-center shrink-0">
                        <BarChart3 className="w-5 h-5" />
                      </div>
                      <div>
                        <h5 className="text-xs font-extrabold text-slate-900">Relatório Mensal</h5>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          Produtividade, total de atendimentos e custos operacionais
                        </p>
                      </div>
                    </button>

                    <button
                      onClick={() => handleSelectNav('units')}
                      className={`p-3.5 rounded-xl border text-left flex items-start gap-3 transition-all ${
                        activeTab === 'units'
                          ? 'border-[#533082] bg-purple-50 ring-2 ring-[#533082]/20'
                          : 'border-slate-200 hover:border-purple-300 hover:bg-slate-50'
                      }`}
                    >
                      <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
                        <Hospital className="w-5 h-5" />
                      </div>
                      <div>
                        <h5 className="text-xs font-extrabold text-slate-900">Diretório de Unidades</h5>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          Endereços e telefones das 29 unidades OftalmoMed
                        </p>
                      </div>
                    </button>

                    <button
                      onClick={() => handleSelectNav('settings')}
                      className={`p-3.5 rounded-xl border text-left flex items-start gap-3 transition-all ${
                        activeTab === 'settings'
                          ? 'border-[#533082] bg-purple-50 ring-2 ring-[#533082]/20'
                          : 'border-slate-200 hover:border-purple-300 hover:bg-slate-50'
                      }`}
                    >
                      <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-800 flex items-center justify-center shrink-0">
                        <Settings className="w-5 h-5" />
                      </div>
                      <div>
                        <h5 className="text-xs font-extrabold text-slate-900">Configurações & Feriados</h5>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          Parâmetros de diárias, horários de atendimento e feriados
                        </p>
                      </div>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal de Senha removido: edição livre sem necessidade de login */}
    </header>
  );
};
