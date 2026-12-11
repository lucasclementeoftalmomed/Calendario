import React, { useState, useMemo } from 'react';
import { 
  ChevronLeft, 
  ChevronRight, 
  MapPin, 
  AlertTriangle, 
  Plus, 
  Sparkles, 
  Stethoscope, 
  Eye, 
  Building2,
  DollarSign,
  TrendingUp,
  UserCheck,
  Calculator,
  Share2,
  ChevronDown,
  Hospital,
  Lock,
  Check,
  X,
  Copy,
  ClipboardPaste,
  CheckCheck,
  FileText,
  CalendarDays
} from 'lucide-react';
import { DayShift, Professional, Unit, UserRole, ClinicHoliday, CopiedProviderData } from '../types';
import { CLINIC_UNITS } from '../data/units';
import { 
  MONTH_NAMES, 
  WEEKDAY_SHORT, 
  formatCurrency, 
  getDaysInMonth, 
  getFirstDayOfMonth,
  calculateStatsForShifts,
  calculateOftalmoBonus,
  formatDateBR
} from '../utils/formatters';
import { DayShiftModal } from './DayShiftModal';
import { HolidayManagerModal } from './HolidayManagerModal';

interface CalendarViewProps {
  units: Unit[];
  selectedUnitId: string;
  setSelectedUnitId: (id: string) => void;
  year: number;
  setYear: (y: number) => void;
  month: number;
  setMonth: (m: number) => void;
  shifts: DayShift[];
  professionals: Professional[];
  isAdminMode: boolean;
  isAuthorizedAdmin?: boolean;
  currentUserRole?: UserRole;
  currentUserEmail?: string;
  onSaveShift: (shift: DayShift) => void;
  onDeleteShift: (shiftId: string) => void;
  onAssignCoverage: (shiftId: string, professional: Professional, rate?: number) => void;
  onOpenBulkScheduler: () => void;
  onNavigateToCoverage: () => void;
  onOpenShareModal?: () => void;
  onSaveProfessional?: (prof: Professional) => void;
  holidays?: ClinicHoliday[];
  onToggleHoliday?: (date: string, name?: string, unitId?: string) => void;
  onSaveHoliday?: (holiday: ClinicHoliday) => void;
  onDeleteHoliday?: (id: string) => void;
  copiedProvider?: CopiedProviderData | null;
  onCopyProvider?: (data: CopiedProviderData) => void;
  onClearCopiedProvider?: () => void;
  onPasteProvider?: (date: string, unitId: string) => void;
  onBatchPasteProvider?: (dates: string[], unitId: string) => void;
}

export const CalendarView: React.FC<CalendarViewProps> = ({
  units,
  selectedUnitId,
  setSelectedUnitId,
  year,
  setYear,
  month,
  setMonth,
  shifts,
  professionals,
  isAdminMode,
  isAuthorizedAdmin = false,
  currentUserRole = 'recepcao',
  currentUserEmail = '',
  onSaveShift,
  onDeleteShift,
  onAssignCoverage,
  onOpenBulkScheduler,
  onNavigateToCoverage,
  onOpenShareModal,
  onSaveProfessional,
  holidays = [],
  onToggleHoliday,
  onSaveHoliday,
  onDeleteHoliday,
  copiedProvider = null,
  onCopyProvider,
  onClearCopiedProvider,
  onPasteProvider,
  onBatchPasteProvider,
}) => {
  const [selectedDayModalDate, setSelectedDayModalDate] = useState<string | null>(null);
  const [isSimulatorOpen, setIsSimulatorOpen] = useState(false);
  const [simAttendances, setSimAttendances] = useState<number>(45);
  const [simBaseRate, setSimBaseRate] = useState<number>(1350);
  const [isMultiDayPasteMode, setIsMultiDayPasteMode] = useState(false);
  const [selectedMultiDates, setSelectedMultiDates] = useState<string[]>([]);
  const [isHolidayManagerOpen, setIsHolidayManagerOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'month' | 'all-months'>('month');

  const handleQuickToggleConfirmation = (e: React.MouseEvent, shift: DayShift) => {
    e.stopPropagation();
    const nextConfirmed = !shift.receptionConfirmed;
    const nowStr = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) + ' (' + new Date().toLocaleDateString('pt-BR') + ')';
    const updated: DayShift = {
      ...shift,
      receptionConfirmed: nextConfirmed,
      receptionConfirmedAt: nextConfirmed ? nowStr : undefined,
      receptionConfirmedBy: nextConfirmed ? (currentUserEmail || 'Recepção') : undefined,
    };
    onSaveShift(updated);
  };

  // Safe units list
  const safeUnits = useMemo(() => {
    return units && units.length > 0 ? units : CLINIC_UNITS;
  }, [units]);

  // Selected unit object (guaranteed never undefined)
  const currentUnit = useMemo(() => {
    return safeUnits.find(u => u.id === selectedUnitId) || safeUnits[0] || CLINIC_UNITS[0];
  }, [safeUnits, selectedUnitId]);

  // Shifts of this unit in the selected year and month
  const unitMonthShifts = useMemo(() => {
    const monthStr = String(month).padStart(2, '0');
    const prefix = `${year}-${monthStr}`;
    return shifts.filter(s => s.unitId === selectedUnitId && s.date.startsWith(prefix));
  }, [shifts, selectedUnitId, year, month]);

  // Map of date string to shifts
  const shiftsByDate = useMemo(() => {
    const map = new Map<string, DayShift[]>();
    unitMonthShifts.forEach(s => {
      const list = map.get(s.date) || [];
      list.push(s);
      map.set(s.date, list);
    });
    return map;
  }, [unitMonthShifts]);

  // Monthly stats for current unit
  const stats = useMemo(() => {
    return calculateStatsForShifts(unitMonthShifts);
  }, [unitMonthShifts]);

  // Navigation handlers
  const handlePrevMonth = () => {
    if (month === 1) {
      setMonth(12);
      setYear(year - 1);
    } else {
      setMonth(month - 1);
    }
  };

  const handleNextMonth = () => {
    if (month === 12) {
      setMonth(1);
      setYear(year + 1);
    } else {
      setMonth(month + 1);
    }
  };

  const handleCurrentMonth = () => {
    setYear(2026);
    setMonth(10);
  };

  // Calendar cells generation
  const totalDays = getDaysInMonth(year, month);
  const firstDayIndex = getFirstDayOfMonth(year, month); // 0 = Sunday
  const prevMonthTotalDays = getDaysInMonth(month === 1 ? year - 1 : year, month === 1 ? 12 : month - 1);

  const calendarDays = useMemo(() => {
    const days = [];

    // Previous month padding
    for (let i = firstDayIndex - 1; i >= 0; i--) {
      days.push({
        dayNumber: prevMonthTotalDays - i,
        isCurrentMonth: false,
        dateStr: '',
      });
    }

    // Current month days
    for (let day = 1; day <= totalDays; day++) {
      const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      days.push({
        dayNumber: day,
        isCurrentMonth: true,
        dateStr,
      });
    }

    // Next month padding to fill multiple of 7
    const remaining = (7 - (days.length % 7)) % 7;
    for (let day = 1; day <= remaining; day++) {
      days.push({
        dayNumber: day,
        isCurrentMonth: false,
        dateStr: '',
      });
    }

    return days;
  }, [year, month, totalDays, firstDayIndex, prevMonthTotalDays]);

  // Multi-day paste selection helpers
  const handleToggleMultiDate = (dateStr: string) => {
    setSelectedMultiDates(prev => 
      prev.includes(dateStr) ? prev.filter(d => d !== dateStr) : [...prev, dateStr]
    );
  };

  const handleSelectAllWorkdays = () => {
    const workdays = calendarDays
      .filter(cell => {
        if (!cell.isCurrentMonth || !cell.dateStr) return false;
        const [y, m, d] = cell.dateStr.split('-').map(Number);
        const dayOfWeek = new Date(y, m - 1, d).getDay();
        return dayOfWeek >= 1 && dayOfWeek <= 5;
      })
      .map(c => c.dateStr);
    setSelectedMultiDates(workdays);
  };

  const handleSelectByWeekday = (targetDay: number) => {
    const days = calendarDays
      .filter(cell => {
        if (!cell.isCurrentMonth || !cell.dateStr) return false;
        const [y, m, d] = cell.dateStr.split('-').map(Number);
        const dayOfWeek = new Date(y, m - 1, d).getDay();
        return dayOfWeek === targetDay;
      })
      .map(c => c.dateStr);
    setSelectedMultiDates(days);
  };

  const handleSelectAllMonthDays = () => {
    const all = calendarDays.filter(c => c.isCurrentMonth && c.dateStr).map(c => c.dateStr);
    setSelectedMultiDates(all);
  };

  const handleClearMultiDates = () => {
    setSelectedMultiDates([]);
  };

  const handleConfirmMultiPaste = () => {
    if (selectedMultiDates.length === 0 || !copiedProvider || !onBatchPasteProvider) return;
    onBatchPasteProvider(selectedMultiDates, selectedUnitId);
    setIsMultiDayPasteMode(false);
    setSelectedMultiDates([]);
  };

  return (
    <div className="space-y-4">
      {/* Unified Executive Controls Bar: 3 Balanced Zones (Clínica | Mês | Ações) */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-3.5 sm:p-4 shadow-xs">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3.5">
          {/* ZONA 1: Esquerda - Seletor de Clínica & Metadados */}
          <div className="xl:w-[320px] 2xl:w-[360px] shrink-0">
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <select
                  value={selectedUnitId}
                  onChange={(e) => setSelectedUnitId(e.target.value)}
                  className="w-full appearance-none pl-9 pr-9 py-2 bg-slate-50 hover:bg-slate-100/80 border border-slate-300 rounded-xl text-xs sm:text-sm font-extrabold text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-[#533082] focus:border-[#533082] transition-colors cursor-pointer shadow-2xs"
                >
                  {CLINIC_REGIONS_ORDER.map(region => {
                    const regionUnits = safeUnits.filter(u => u.region === region);
                    if (regionUnits.length === 0) return null;
                    return (
                      <optgroup key={region} label={`📍 ${region} (${regionUnits.length} unidades)`}>
                        {regionUnits.map(unit => (
                          <option key={unit.id} value={unit.id}>
                            {unit.name} · {unit.region}
                          </option>
                        ))}
                      </optgroup>
                    );
                  })}
                </select>
                <Building2 className="w-4 h-4 text-[#533082] absolute left-3 top-2.5 pointer-events-none" />
                <ChevronDown className="w-3.5 h-3.5 text-slate-500 absolute right-3 top-3 pointer-events-none" />
              </div>

              <span className="text-[11px] font-bold text-[#533082] bg-purple-50/90 px-2.5 py-1.5 rounded-xl border border-purple-200 shrink-0 whitespace-nowrap">
                {currentUnit.region}
              </span>
            </div>

            <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-1.5 truncate">
              <span className="truncate">📍 {currentUnit.address}</span>
              {currentUnit.phone && <span className="text-slate-400 shrink-0">· {currentUnit.phone}</span>}
            </div>
          </div>

          {/* ZONA 2: Centro - Navegador de Mês Centralizado e Harmônico */}
          <div className="flex flex-wrap items-center justify-center gap-1.5 self-center">
            <button
              onClick={handlePrevMonth}
              className="p-2 hover:bg-slate-100 text-slate-700 rounded-xl border border-slate-200 transition-colors shadow-2xs cursor-pointer active:scale-95"
              title="Mês Anterior"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <div className="px-5 py-1.5 text-center min-w-[150px] bg-slate-50/90 border border-slate-200/90 rounded-xl shadow-2xs flex flex-col items-center justify-center">
              <span className="text-sm sm:text-base font-black text-slate-900 tracking-tight leading-tight">
                {MONTH_NAMES[month - 1]}
              </span>
              <span className="text-[11px] text-slate-500 font-semibold tabular-nums leading-none mt-0.5">
                {year}
              </span>
            </div>

            <button
              onClick={handleNextMonth}
              className="p-2 hover:bg-slate-100 text-slate-700 rounded-xl border border-slate-200 transition-colors shadow-2xs cursor-pointer active:scale-95"
              title="Próximo Mês"
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            <button
              onClick={handleCurrentMonth}
              className="ml-1 px-3 py-2 text-xs font-bold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl transition-colors shadow-2xs cursor-pointer active:scale-95"
              title="Ir para o mês atual"
            >
              Hoje
            </button>

            {/* Opção de Ver Todos os Meses (Visão Anual) */}
            <button
              type="button"
              onClick={() => setViewMode(prev => prev === 'all-months' ? 'month' : 'all-months')}
              className={`ml-1 px-3 py-2 text-xs font-bold rounded-xl transition-all shadow-2xs flex items-center gap-1.5 cursor-pointer active:scale-95 ${
                viewMode === 'all-months'
                  ? 'bg-[#533082] text-white shadow-xs'
                  : 'bg-white hover:bg-slate-50 text-slate-700 border border-slate-200'
              }`}
              title="Alternar entre o mês atual e a visão geral de todos os 12 meses do ano"
            >
              <CalendarDays className="w-3.5 h-3.5 text-[#88C874]" />
              <span>{viewMode === 'all-months' ? 'Ver Mês' : 'Todos os Meses (12M)'}</span>
            </button>
          </div>

          {/* ZONA 3: Direita - Ações Principais Perfeitamente Alinhadas */}
          <div className="flex flex-wrap items-center justify-start xl:justify-end gap-2">
            {isAuthorizedAdmin && (
              <button
                onClick={onOpenBulkScheduler}
                className="h-9 px-3.5 bg-[#533082] hover:bg-[#43236b] text-white text-xs font-bold rounded-xl shadow-xs transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer active:scale-95"
                title="Programar escala semanal em lote para a unidade"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#88C874]" />
                <span>+ Escalar em Lote</span>
              </button>
            )}

            {/* Feriados (Não irá abrir) Button */}
            <button
              type="button"
              onClick={() => setIsHolidayManagerOpen(true)}
              className="h-9 px-3 bg-purple-50 hover:bg-purple-100/90 text-[#533082] border border-purple-200 rounded-xl text-xs font-bold transition-all shadow-2xs flex items-center gap-1.5 whitespace-nowrap cursor-pointer active:scale-95"
              title="Gerenciar dias de feriado (unidade fechada) na cor roxa"
            >
              <span className="text-sm">🟣</span>
              <span>Feriados (Não irá abrir)</span>
            </button>

            {isAuthorizedAdmin && (
              <button
                onClick={() => {
                  setSimBaseRate(currentUnit.defaultDailyRateOftalmo || 1350);
                  setIsSimulatorOpen(true);
                }}
                className="h-9 px-3 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200/90 text-xs font-bold rounded-xl transition-all whitespace-nowrap shadow-2xs flex items-center gap-1.5 cursor-pointer active:scale-95"
                title="Simulador de Acerto Médico com Plus de Atendimento"
              >
                <Calculator className="w-3.5 h-3.5 text-emerald-600" />
                <span className="hidden sm:inline">Simular Acerto</span>
                <span className="sm:hidden">Acerto</span>
              </button>
            )}

            {onOpenShareModal && (
              <button
                onClick={onOpenShareModal}
                className="h-9 px-3 bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-bold rounded-xl transition-all whitespace-nowrap shadow-2xs flex items-center gap-1.5 cursor-pointer active:scale-95"
                title="Copiar e enviar link desta unidade para a clínica"
              >
                <Share2 className="w-3.5 h-3.5 text-slate-600" />
                <span className="hidden sm:inline">Link da Clínica</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Zero Prestadores Start Banner */}
      {professionals.length === 0 && (
        <div className="bg-purple-50 border border-purple-200 rounded-xl p-3.5 sm:p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-[#533082]">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-[#533082] text-[#88C874] flex items-center justify-center font-bold text-sm shrink-0 shadow-xs">
              0
            </div>
            <div>
              <p className="font-bold text-sm text-[#533082]">
                Começando do zero: Nenhum prestador cadastrado no momento
              </p>
              <p className="text-purple-800 text-xs mt-0.5">
                Clique diretamente em qualquer dia do calendário abaixo para agendar a primeira consulta e cadastrar o nome do médico ou optometrista!
              </p>
            </div>
          </div>
          <button
            onClick={() => setSelectedDayModalDate(`${year}-${String(month).padStart(2, '0')}-01`)}
            className="px-3.5 py-2 bg-[#533082] hover:bg-[#43236b] text-white rounded-lg font-bold text-xs shadow-xs transition-colors whitespace-nowrap self-stretch sm:self-auto text-center"
          >
            + Escalar Primeiro Dia
          </button>
        </div>
      )}

      {/* Simplified, Clean Stats Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-2.5 text-xs">
        <div className="bg-white rounded-lg border border-slate-200 p-3 shadow-2xs">
          <span className="text-[11px] font-semibold text-slate-500 uppercase block">Atendimentos no Mês</span>
          <span className="text-xl font-bold text-slate-900 tabular-nums block mt-0.5">
            {stats.totalAttendances} <span className="text-xs font-normal text-slate-500">pacientes</span>
          </span>
          <span className="text-[11px] text-slate-500">
            {stats.oftalmoAttendances} Oft · {stats.optoAttendances} Opt
          </span>
        </div>

        <div className="bg-white rounded-lg border border-slate-200 p-3 shadow-2xs">
          <span className="text-[11px] font-semibold text-slate-500 uppercase block">Plantões Escalados</span>
          <span className="text-xl font-bold text-slate-900 tabular-nums block mt-0.5">
            {unitMonthShifts.filter(s => s.status !== 'ausente' && s.status !== 'sem_prestador').length}
          </span>
          <span className="text-[11px] text-emerald-700 font-semibold">
            {stats.coverageRatePercent}% de cobertura
          </span>
        </div>

        {/* Total em Diárias - Mantido visível para Recepção e Gestão */}
        <div className="bg-white rounded-lg border border-slate-200 p-3 shadow-2xs">
          <span className="text-[11px] font-semibold text-slate-500 uppercase block">Total em Diárias</span>
          <span className="text-xl font-bold text-slate-900 tabular-nums block mt-0.5">
            {formatCurrency(stats.totalDailyRates)}
          </span>
          <span className="text-[11px] text-slate-500">
            {formatCurrency(stats.costPerAttendance)} / consulta
          </span>
        </div>

        <div className="bg-white rounded-lg border border-slate-200 p-3 shadow-2xs">
          <span className="text-[11px] font-semibold text-slate-500 uppercase block">Média / Plantão</span>
          <span className="text-xl font-bold text-slate-900 tabular-nums block mt-0.5">
            {stats.avgAttendancesPerShift.toFixed(1)} <span className="text-xs font-normal text-slate-500">pac.</span>
          </span>
          <span className="text-[11px] text-slate-500">
            produtividade média
          </span>
        </div>

        {/* Absence / Vacant card */}
        <div className={`rounded-lg border p-3 shadow-2xs col-span-2 sm:col-span-1 ${
          stats.absenceCount > 0 || stats.vacantCount > 0
            ? 'bg-rose-50 border-rose-300'
            : 'bg-white border-slate-200'
        }`}>
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-700 uppercase">Gaps / Ausências</span>
            {(stats.absenceCount > 0 || stats.vacantCount > 0) && (
              <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
            )}
          </div>
          <span className={`text-xl font-bold tabular-nums block mt-0.5 ${
            stats.absenceCount > 0 || stats.vacantCount > 0 ? 'text-rose-700' : 'text-slate-900'
          }`}>
            {stats.absenceCount + stats.vacantCount}
          </span>
          {(stats.absenceCount > 0 || stats.vacantCount > 0) ? (
            <button
              onClick={onNavigateToCoverage}
              className="text-[11px] text-rose-800 font-bold underline hover:text-rose-900 block"
            >
              Resolver coberturas &rarr;
            </button>
          ) : (
            <span className="text-[11px] text-emerald-700 font-semibold">
              Escala completa
            </span>
          )}
        </div>
      </div>

      {/* Multi-Day Paste Shortcuts Toolbar */}
      {isMultiDayPasteMode && copiedProvider && (
        <div className="p-3 sm:p-4 bg-[#533082] text-white rounded-2xl shadow-lg border border-purple-400/40 animate-in fade-in space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="text-xl">📋</span>
              <div>
                <span className="font-black text-sm text-white flex items-center gap-2">
                  Modo Colar em Múltiplos Dias: {copiedProvider.professionalName}
                  <span className="text-[10px] bg-[#88C874] text-slate-900 font-bold px-2 py-0.2 rounded-full">
                    {copiedProvider.role === 'oftalmologista' ? 'Oftalmo' : 'Opto'}
                  </span>
                </span>
                <span className="text-xs text-purple-200 block">
                  Marque os dias desejados no calendário abaixo ou utilize os atalhos rápidos:
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleConfirmMultiPaste}
                disabled={selectedMultiDates.length === 0}
                className="px-4 py-2 bg-[#88C874] hover:bg-[#78b864] disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 rounded-xl text-xs font-black shadow-xs flex items-center gap-1.5 transition-all"
              >
                <CheckCheck className="w-4 h-4" />
                <span>Colar em {selectedMultiDates.length} dias selecionados</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsMultiDayPasteMode(false);
                  setSelectedMultiDates([]);
                }}
                className="px-3 py-2 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-semibold"
              >
                Cancelar
              </button>
            </div>
          </div>

          {/* Quick Selection Shortcuts */}
          <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-purple-400/30 text-[11px]">
            <span className="text-purple-200 font-bold mr-1">Atalhos Rápidos:</span>
            <button
              type="button"
              onClick={handleSelectAllWorkdays}
              className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white font-medium transition-colors"
            >
              Segunda a Sexta (Dias Úteis)
            </button>
            <button
              type="button"
              onClick={() => handleSelectByWeekday(1)}
              className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white font-medium transition-colors"
            >
              Todas as Segundas
            </button>
            <button
              type="button"
              onClick={() => handleSelectByWeekday(2)}
              className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white font-medium transition-colors"
            >
              Todas as Terças
            </button>
            <button
              type="button"
              onClick={() => handleSelectByWeekday(3)}
              className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white font-medium transition-colors"
            >
              Todas as Quartas
            </button>
            <button
              type="button"
              onClick={() => handleSelectByWeekday(4)}
              className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white font-medium transition-colors"
            >
              Todas as Quintas
            </button>
            <button
              type="button"
              onClick={() => handleSelectByWeekday(5)}
              className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white font-medium transition-colors"
            >
              Todas as Sextas
            </button>
            <button
              type="button"
              onClick={() => handleSelectByWeekday(6)}
              className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white font-medium transition-colors"
            >
              Todos os Sábados
            </button>
            <button
              type="button"
              onClick={handleSelectAllMonthDays}
              className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white font-medium transition-colors"
            >
              Mês Inteiro
            </button>
            {selectedMultiDates.length > 0 && (
              <button
                type="button"
                onClick={handleClearMultiDates}
                className="px-2.5 py-1 rounded-lg bg-rose-500/30 hover:bg-rose-500/50 text-rose-200 font-bold ml-auto"
              >
                Desmarcar ({selectedMultiDates.length})
              </button>
            )}
          </div>
        </div>
      )}

      {viewMode === 'all-months' ? (
        /* Executive Annual 12-Month Dashboard for Selected Unit */
        <div className="space-y-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-5 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-purple-100 text-[#533082] flex items-center justify-center font-bold shadow-2xs">
                  <CalendarDays className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-900 text-sm sm:text-base">
                    Visão Geral de Todos os 12 Meses · {year}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {currentUnit.name} ({currentUnit.region}) · Clique em qualquer mês para abrir a escala no calendário
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setViewMode('month')}
                  className="px-3.5 py-2 bg-[#533082] hover:bg-[#43236b] text-white text-xs font-bold rounded-xl shadow-xs transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <span>← Voltar ao Calendário Mensal</span>
                </button>
              </div>
            </div>

            {/* 12 Months Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5 pt-1">
              {MONTH_NAMES.map((mName, mIdx) => {
                const mNum = mIdx + 1;
                const mStr = String(mNum).padStart(2, '0');
                const mShifts = shifts.filter(s => s.unitId === selectedUnitId && s.date.startsWith(`${year}-${mStr}`));
                const mAttendances = mShifts.reduce((acc, s) => acc + (s.attendancesCount || 0), 0);
                const mTotalCost = mShifts.reduce((acc, s) => acc + (s.dailyRate || 0), 0);
                const isSelectedMonth = mNum === month;
                const doctorsInMonth = Array.from(new Set(mShifts.map(s => s.professionalName)));

                return (
                  <div
                    key={mName}
                    onClick={() => {
                      setMonth(mNum);
                      setViewMode('month');
                    }}
                    className={`p-4 rounded-2xl border transition-all cursor-pointer hover:shadow-md flex flex-col justify-between space-y-3 ${
                      isSelectedMonth
                        ? 'border-[#533082] bg-purple-50/50 ring-2 ring-[#533082]/20'
                        : 'border-slate-200 bg-white hover:border-[#533082]/60'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="text-sm font-black text-slate-900 block">{mName}</span>
                        <span className="text-[11px] text-slate-400 font-semibold">{year}</span>
                      </div>
                      {isSelectedMonth && (
                        <span className="text-[9px] font-black text-purple-900 bg-purple-100 border border-purple-200 px-2 py-0.5 rounded-full">
                          Mês Ativo
                        </span>
                      )}
                    </div>

                    {/* Stats for this month */}
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="p-2 rounded-xl bg-slate-50 border border-slate-100">
                        <span className="text-[10px] text-slate-400 block font-semibold">Atendimentos</span>
                        <span className="text-sm font-black text-slate-900 tabular-nums">
                          {mAttendances} <span className="text-[10px] font-normal text-slate-500">pac.</span>
                        </span>
                      </div>
                      <div className="p-2 rounded-xl bg-slate-50 border border-slate-100">
                        <span className="text-[10px] text-slate-400 block font-semibold">Plantões</span>
                        <span className="text-sm font-black text-slate-900 tabular-nums">
                          {mShifts.length} <span className="text-[10px] font-normal text-slate-500">dias</span>
                        </span>
                      </div>
                    </div>

                    {/* Value & Doctors */}
                    <div className="space-y-1 text-xs pt-1 border-t border-slate-100">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] text-slate-500 font-medium">Total Diárias:</span>
                        <span className="font-mono font-bold text-slate-900 text-xs">
                          {formatCurrency(mTotalCost)}
                        </span>
                      </div>
                      {doctorsInMonth.length > 0 ? (
                        <div className="text-[10px] text-slate-600 truncate">
                          👨‍⚕️ {doctorsInMonth.slice(0, 2).join(', ')}{doctorsInMonth.length > 2 ? ` +${doctorsInMonth.length - 2}` : ''}
                        </div>
                      ) : (
                        <div className="text-[10px] text-slate-400 italic">
                          Nenhum plantão escalado
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      className="w-full py-1.5 px-3 bg-slate-100 hover:bg-[#533082] hover:text-white text-slate-700 text-xs font-bold rounded-xl transition-colors text-center"
                    >
                      Abrir Escala deste Mês →
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        /* Regular Calendar Grid with Slim Sunday Column */
        <>
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
            {/* Weekday Labels: Sunday is narrow, Mon-Sat have full width */}
            <div className="grid grid-cols-[44px_repeat(6,1fr)] sm:grid-cols-[54px_repeat(6,1fr)] border-b border-slate-200 bg-slate-50 text-center text-xs font-bold text-slate-700">
              {WEEKDAY_SHORT.map((dayName, idx) => (
                <div 
                  key={dayName} 
                  className={`py-2.5 ${idx === 0 ? 'text-slate-400 bg-slate-100/70 text-[10px] sm:text-xs' : idx === 6 ? 'text-slate-600 bg-slate-100/30' : 'text-slate-700'}`}
                >
                  {dayName}
                </div>
              ))}
            </div>

            {/* Calendar Cells with Uniform Minimum Height and Slim Sunday Column */}
            <div className="grid grid-cols-[44px_repeat(6,1fr)] sm:grid-cols-[54px_repeat(6,1fr)] auto-rows-fr divide-x divide-y divide-slate-200">
              {calendarDays.map((cell, idx) => {
                const isSunday = idx % 7 === 0;

                if (!cell.isCurrentMonth) {
                  return (
                    <div
                      key={`empty-${idx}`}
                      className={`min-h-[145px] sm:min-h-[160px] p-1.5 ${isSunday ? 'bg-slate-100/40 text-slate-300 flex flex-col justify-between items-center text-center' : 'bg-slate-50/40 text-slate-300 text-xs flex flex-col justify-between'}`}
                    >
                      <span className="tabular-nums font-semibold text-[11px] text-slate-300">{cell.dayNumber}</span>
                      {isSunday && <span className="text-[9px] text-slate-300 font-bold">—</span>}
                    </div>
                  );
                }

                // SUNDAY: Minimized width, clean indicator (No operation on Sundays)
                if (isSunday) {
                  return (
                    <div
                      key={cell.dateStr}
                      className="min-h-[145px] sm:min-h-[160px] p-1 sm:p-1.5 bg-slate-50/80 text-slate-400 flex flex-col justify-between items-center text-center select-none"
                      title={`Domingo (${cell.dayNumber}) - Sem atendimento na clínica`}
                    >
                      <span className="text-[11px] sm:text-xs font-bold text-slate-400 tabular-nums">
                        {cell.dayNumber}
                      </span>
                      <span className="text-[9px] font-bold text-slate-400 uppercase tracking-tighter [writing-mode:vertical-lr] sm:[writing-mode:horizontal-tb] opacity-70">
                        Fechado
                      </span>
                      <span className="text-[10px] text-slate-300 font-bold">—</span>
                    </div>
                  );
                }

                // MONDAY THROUGH SATURDAY: Full-featured days
                const dayShifts = shiftsByDate.get(cell.dateStr) || [];
                const todayStr = new Date().toISOString().slice(0, 10);
                const isToday = cell.dateStr === todayStr;
                const isHoliday = holidays.some(h => h.date === cell.dateStr && (!h.unitId || h.unitId === selectedUnitId));
                const holidayObj = holidays.find(h => h.date === cell.dateStr && (!h.unitId || h.unitId === selectedUnitId));

                const hasAbsence = dayShifts.some(s => s.status === 'ausente');
                const hasConfirmed = dayShifts.some(s => s.receptionConfirmed);
                const hasAllocated = dayShifts.some(s => !s.receptionConfirmed && s.status !== 'ausente');
                const hasBoth = dayShifts.some(s => s.role === 'oftalmologista') && dayShifts.some(s => s.role === 'optometrista');

                const dayAttendances = dayShifts.reduce((acc, s) => acc + (s.attendancesCount || 0), 0);
                const dayDailyTotal = dayShifts.reduce((acc, s) => acc + (s.dailyRate || 0), 0);
                const isMultiSelected = selectedMultiDates.includes(cell.dateStr);

                return (
                  <div
                    key={cell.dateStr}
                    onClick={() => setSelectedDayModalDate(cell.dateStr)}
                    className={`group min-h-[145px] sm:min-h-[160px] p-2 sm:p-2.5 transition-all flex flex-col justify-between cursor-pointer relative ${
                      isMultiSelected
                        ? 'ring-2 ring-[#533082] bg-purple-50/70'
                        : isHoliday
                        ? 'bg-purple-100/70 border-2 border-purple-400/80 hover:bg-purple-100/90'
                        : isToday
                        ? 'bg-sky-50/70 ring-2 ring-sky-500 ring-inset'
                        : hasAbsence
                        ? 'bg-rose-50/40'
                        : hasConfirmed && !hasAllocated
                        ? 'bg-amber-50/30'
                        : hasAllocated
                        ? 'bg-blue-50/20'
                        : 'bg-white hover:bg-slate-50/60'
                    }`}
                  >
                    {/* Day Header: Day Number + Discrete Paste + Badges */}
                    <div className="flex items-center justify-between mb-1 pb-1 border-b border-slate-100">
                      <div className="flex items-center gap-1.5">
                        {/* Multi-Day Selection Checkbox */}
                        {isMultiDayPasteMode && (
                          <input
                            type="checkbox"
                            checked={isMultiSelected}
                            onChange={(e) => {
                              e.stopPropagation();
                              handleToggleMultiDate(cell.dateStr);
                            }}
                            className="w-4 h-4 text-[#533082] rounded border-slate-300 focus:ring-[#533082] cursor-pointer"
                          />
                        )}

                        <span
                          className={`text-xs sm:text-sm font-black tabular-nums rounded-lg w-6 h-6 flex items-center justify-center transition-all ${
                            isToday
                              ? 'bg-sky-600 text-white shadow-2xs'
                              : isHoliday
                              ? 'bg-[#533082] text-white shadow-2xs'
                              : 'text-slate-800 group-hover:text-[#533082]'
                          }`}
                        >
                          {cell.dayNumber}
                        </span>

                        {isToday && (
                          <span className="text-[9px] font-extrabold text-sky-800 bg-sky-100/90 px-1.5 py-0.2 rounded-md hidden sm:inline">
                            HOJE
                          </span>
                        )}

                        {/* Discrete Quick Paste 1-Day Button */}
                        {!isMultiDayPasteMode && copiedProvider && onPasteProvider && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onPasteProvider(cell.dateStr, selectedUnitId);
                            }}
                            className="text-[9px] font-bold px-1.5 py-0.5 rounded-md bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300/80 flex items-center gap-1 shadow-2xs transition-all cursor-pointer opacity-85 hover:opacity-100"
                            title={`Colar ${copiedProvider.professionalName} no dia ${cell.dayNumber}`}
                          >
                            <ClipboardPaste className="w-2.5 h-2.5 text-emerald-700" />
                            <span>Colar</span>
                          </button>
                        )}
                      </div>

                      {/* Quick indicators (Holidays, Absences, Multi-professionals) */}
                      <div className="flex items-center gap-1">
                        {isHoliday && (
                          <span className="text-[9px] font-bold text-[#533082] bg-purple-100 border border-purple-200 px-1 rounded-md" title="Feriado (Não irá abrir)">
                            🟣 Feriado
                          </span>
                        )}
                        {hasBoth && !isHoliday && (
                          <span className="text-[9px] font-bold text-indigo-800 bg-indigo-50 border border-indigo-200 px-1 rounded-md" title="Oftalmo + Opto no mesmo dia">
                            2 Prest.
                          </span>
                        )}
                        {hasAbsence && (
                          <span className="text-rose-600 font-bold" title="Ausência comunicada / Precisa de cobertura">
                            <AlertTriangle className="w-3.5 h-3.5" />
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Holiday Banner inside Day */}
                    {isHoliday ? (
                      <div className="flex-1 flex flex-col justify-center items-center p-2 text-center my-1 rounded-xl bg-purple-100/80 border border-purple-300/80">
                        <span className="text-base">🟣</span>
                        <span className="text-[11px] font-black text-[#533082] leading-tight truncate w-full mt-0.5">
                          {holidayObj?.name || 'Feriado'}
                        </span>
                        <span className="text-[9px] font-black text-purple-900 bg-white/90 px-2 py-0.5 rounded-full mt-1.5 border border-purple-200 shadow-2xs">
                          Não Irá Abrir
                        </span>
                      </div>
                    ) : (
                      /* Scheduled Professionals inside Day */
                      <div className="space-y-1.5 my-0.5 flex-1">
                        {dayShifts.map((shift) => {
                          const isOft = shift.role === 'oftalmologista';
                          const isAbs = shift.status === 'ausente';
                          const isVac = shift.status === 'sem_prestador';
                          const isConfirmed = Boolean(shift.receptionConfirmed);
                          const isAllocated = !isAbs && !isVac && !isConfirmed;

                          // Format Nome e Sobrenome
                          const nameParts = shift.professionalName.split(' ');
                          const firstName = nameParts[0] || '';
                          const lastName = nameParts.length > 1 ? nameParts[nameParts.length - 1] : '';
                          const displayName = `${firstName} ${lastName}`;

                          return (
                            <div
                              key={shift.id}
                              className={`text-[11px] p-2 rounded-xl font-medium leading-tight transition-all shadow-2xs space-y-1 border-l-4 ${
                                isAbs
                                  ? 'bg-rose-50/80 border-l-rose-600 border-y border-r border-rose-200 text-rose-950'
                                  : isConfirmed
                                  ? 'bg-amber-50/70 border-l-amber-400 border-y border-r border-amber-200 text-amber-950'
                                  : isAllocated
                                  ? 'bg-blue-50/70 border-l-blue-600 border-y border-r border-blue-200 text-blue-950'
                                  : 'bg-white border-l-slate-300 border-y border-r border-slate-200 text-slate-800'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-1">
                                <span className="flex items-center gap-1.5 font-bold truncate">
                                  {isOft ? (
                                    <Stethoscope className="w-3.5 h-3.5 text-[#533082] shrink-0" />
                                  ) : (
                                    <Eye className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                                  )}
                                  <span className="truncate text-slate-900 font-extrabold text-[11px] sm:text-xs" title={shift.professionalName}>
                                    {displayName}
                                  </span>
                                </span>

                                <div className="flex items-center gap-1.5 shrink-0">
                                  {/* Somente a cor no calendário conforme solicitado */}
                                  {isAbs ? (
                                    <span 
                                      className="w-3 h-3 rounded-full bg-rose-600 border border-rose-700 shrink-0 shadow-2xs" 
                                      title="Vermelho: prestador ausente"
                                    />
                                  ) : isConfirmed ? (
                                    <button
                                      type="button"
                                      onClick={(e) => handleQuickToggleConfirmation(e, shift)}
                                      className="w-3 h-3 rounded-full bg-amber-400 border border-amber-500 shrink-0 shadow-2xs hover:scale-115 transition-transform cursor-pointer"
                                      title="Amarelo: prestador confirmado (clique para alternar)"
                                    />
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={(e) => handleQuickToggleConfirmation(e, shift)}
                                      className="w-3 h-3 rounded-full bg-blue-600 border border-blue-700 shrink-0 shadow-2xs hover:scale-115 transition-transform cursor-pointer"
                                      title="Azul: prestador alocado (clique para confirmar)"
                                    />
                                  )}

                                  {/* Copy Provider Button - Discreto e Elegante */}
                                  {onCopyProvider && (
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        onCopyProvider({
                                          professionalId: shift.professionalId,
                                          professionalName: shift.professionalName,
                                          crmCroo: shift.crmCroo,
                                          role: shift.role,
                                          period: shift.period,
                                          dailyRate: shift.dailyRate,
                                          baseDailyRate: shift.baseDailyRate,
                                        });
                                      }}
                                      className="p-1 text-slate-400 hover:text-slate-800 hover:bg-black/5 rounded-md transition-colors cursor-pointer"
                                      title={`Copiar ${shift.professionalName}`}
                                    >
                                      <Copy className="w-3 h-3" />
                                    </button>
                                  )}
                                </div>
                              </div>

                              {/* Subline with Attendances (Destaque) and Diária (Sem horário de atendimento) */}
                              <div className="flex items-center justify-between text-[10px] text-slate-600 gap-1 pt-0.5">
                                <span className="font-extrabold text-slate-900 bg-slate-100/90 border border-slate-200/60 px-1.5 py-0.5 rounded tabular-nums">
                                  {shift.attendancesCount || 0} atend.
                                </span>

                                {/* Valor Diária */}
                                {!isAbs && (
                                  <span className="text-slate-900 font-mono font-bold text-[10px] tabular-nums shrink-0">
                                    {formatCurrency(shift.dailyRate)}
                                  </span>
                                )}
                              </div>

                              {/* Plus indicator if Oftalmologista with > 40 patients */}
                              {isOft && shift.attendancesCount > 40 && (
                                <div className="text-[9px] font-bold text-emerald-800 bg-emerald-100/90 border border-emerald-300 px-1 py-0.2 rounded-md tabular-nums flex items-center justify-between">
                                  <span>Plus Produtividade</span>
                                  <span>+{formatCurrency(calculateOftalmoBonus(shift.attendancesCount).bonusAmount)}</span>
                                </div>
                              )}
                            </div>
                          );
                        })}

                        {dayShifts.length === 0 && (
                          <div className="h-full flex flex-col items-center justify-center text-[10px] text-slate-400 py-3 group-hover:text-[#533082] transition-colors">
                            <span className="w-2.5 h-2.5 rounded-full bg-white border border-slate-300 mb-1"></span>
                            <span className="text-[9px] text-slate-400 group-hover:text-[#533082] font-medium">+ Escalar</span>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Day summary footer */}
                    {!isHoliday && dayShifts.length > 0 && (
                      <div className="pt-1 mt-1 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-500">
                        <span className="font-semibold text-slate-700 tabular-nums">
                          {dayAttendances > 0 ? `${dayAttendances} pac.` : `${dayShifts.length} plantão`}
                        </span>
                        <span className="font-bold text-slate-900 tabular-nums">
                          {formatCurrency(dayDailyTotal)}
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Observações da Escala no Final da Página */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-5 text-xs shadow-xs space-y-3">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
              <FileText className="w-4 h-4 text-[#533082]" />
              <h4 className="font-extrabold text-slate-900 tracking-tight text-xs uppercase">
                Observações da Escala
              </h4>
            </div>

            <div className="space-y-3">
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 pt-0.5">
                {/* Azul */}
                <div className="flex items-center gap-2.5 p-2 rounded-xl bg-slate-50 border border-slate-200/80">
                  <span className="w-3.5 h-3.5 rounded-full bg-blue-600 border border-blue-700 shrink-0 shadow-2xs"></span>
                  <span className="text-slate-700 font-medium text-[11px] sm:text-xs">
                    <strong className="text-blue-900">Azul:</strong> prestador alocado
                  </span>
                </div>

                {/* Amarelo */}
                <div className="flex items-center gap-2.5 p-2 rounded-xl bg-slate-50 border border-slate-200/80">
                  <span className="w-3.5 h-3.5 rounded-full bg-amber-400 border border-amber-500 shrink-0 shadow-2xs"></span>
                  <span className="text-slate-700 font-medium text-[11px] sm:text-xs">
                    <strong className="text-amber-900">Amarelo:</strong> prestador confirmado
                  </span>
                </div>

                {/* Vermelho */}
                <div className="flex items-center gap-2.5 p-2 rounded-xl bg-slate-50 border border-slate-200/80">
                  <span className="w-3.5 h-3.5 rounded-full bg-rose-600 border border-rose-700 shrink-0 shadow-2xs"></span>
                  <span className="text-slate-700 font-medium text-[11px] sm:text-xs">
                    <strong className="text-rose-900">Vermelho:</strong> prestador ausente
                  </span>
                </div>

                {/* Branco */}
                <div className="flex items-center gap-2.5 p-2 rounded-xl bg-slate-50 border border-slate-200/80">
                  <span className="w-3.5 h-3.5 rounded-full bg-white border-2 border-slate-400 shrink-0 shadow-2xs"></span>
                  <span className="text-slate-700 font-medium text-[11px] sm:text-xs">
                    <strong className="text-slate-800">Branco:</strong> sem atendimento
                  </span>
                </div>

                {/* Roxo */}
                <div className="flex items-center gap-2.5 p-2 rounded-xl bg-slate-50 border border-slate-200/80 col-span-2 sm:col-span-1">
                  <span className="w-3.5 h-3.5 rounded-full bg-[#533082] border border-purple-900 shrink-0 shadow-2xs"></span>
                  <span className="text-slate-700 font-medium text-[11px] sm:text-xs">
                    <strong className="text-purple-900">Roxo:</strong> feriado (não irá abrir)
                  </span>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between text-[11px] text-slate-500 gap-2">
                <span>
                  * Observação: As confirmações de atendimento são realizadas pela recepção da unidade. Em caso de ausência comunicada, acione imediatamente a Central de Cobertura.
                </span>
                <span className="font-semibold text-slate-400">
                  {currentUnit?.name || 'Unidade'} · Escala OftalmoMed
                </span>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Floating Clipboard Bar */}
      {copiedProvider && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 bg-slate-900/95 text-white px-4 py-3 rounded-2xl shadow-2xl border border-slate-700 backdrop-blur-md flex flex-wrap items-center justify-between gap-3 max-w-2xl w-[92%] animate-in slide-in-from-bottom-5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-purple-500/20 text-[#88C874] flex items-center justify-center font-bold text-sm shrink-0">
              📋
            </div>
            <div className="text-xs truncate">
              <div className="font-extrabold text-white flex items-center gap-1.5">
                <span>{copiedProvider.professionalName}</span>
                <span className="text-[10px] px-1.5 py-0.2 rounded bg-purple-500/30 text-purple-200">
                  {copiedProvider.role === 'oftalmologista' ? 'Oftalmo' : 'Opto'}
                </span>
              </div>
              <div className="text-[11px] text-slate-300">
                Diária: {formatCurrency(copiedProvider.dailyRate)} · {copiedProvider.period === 'integral' ? '09h às 17h30' : '1 período'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsMultiDayPasteMode(prev => !prev)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1 shadow-xs ${
                isMultiDayPasteMode 
                  ? 'bg-[#88C874] text-slate-900' 
                  : 'bg-[#533082] hover:bg-[#43236b] text-white border border-purple-400/40'
              }`}
            >
              <span>{isMultiDayPasteMode ? '✓ Modo Seleção Ativo' : '🗓️ Colar em Vários Dias'}</span>
            </button>

            {isMultiDayPasteMode && selectedMultiDates.length > 0 && (
              <button
                type="button"
                onClick={handleConfirmMultiPaste}
                className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-xs flex items-center gap-1 animate-pulse"
              >
                <span>Colar em {selectedMultiDates.length} dias</span>
              </button>
            )}

            {onClearCopiedProvider && (
              <button
                type="button"
                onClick={onClearCopiedProvider}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-white/10 transition-colors"
                title="Cancelar cópia"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Holiday Manager Modal */}
      {isHolidayManagerOpen && onSaveHoliday && onDeleteHoliday && (
        <HolidayManagerModal
          isOpen={true}
          onClose={() => setIsHolidayManagerOpen(false)}
          holidays={holidays}
          selectedUnit={currentUnit}
          onSaveHoliday={onSaveHoliday}
          onDeleteHoliday={onDeleteHoliday}
        />
      )}

      {/* Day Shift Modal */}
      {selectedDayModalDate && (
        <DayShiftModal
          isOpen={true}
          onClose={() => setSelectedDayModalDate(null)}
          date={selectedDayModalDate}
          unit={currentUnit}
          shifts={shiftsByDate.get(selectedDayModalDate) || []}
          professionals={professionals}
          isAdminMode={isAdminMode}
          isAuthorizedAdmin={isAuthorizedAdmin}
          currentUserRole={currentUserRole}
          currentUserEmail={currentUserEmail}
          onSaveShift={onSaveShift}
          onDeleteShift={onDeleteShift}
          onAssignCoverage={onAssignCoverage}
          onSaveProfessional={onSaveProfessional}
          holidays={holidays}
          onToggleHoliday={onToggleHoliday}
          copiedProvider={copiedProvider}
          onCopyProvider={onCopyProvider}
          onPasteProvider={onPasteProvider}
          onStartMultiDayPaste={() => {
            setSelectedDayModalDate(null);
            setIsMultiDayPasteMode(true);
          }}
        />
      )}

      {/* Simulador Rápido de Acerto Médico com Plus (Modal) */}
      {isSimulatorOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-emerald-100 text-emerald-800 rounded-lg">
                  <Calculator className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Simulador de Acerto Médico (Oftalmologia)
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Cálculo automático de diária com plus de produtividade
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsSimulatorOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Diária Base Contratual (R$)
                  </label>
                  <input
                    type="number"
                    step="50"
                    min="0"
                    value={simBaseRate}
                    onChange={(e) => setSimBaseRate(Number(e.target.value))}
                    className="w-full p-2 border border-slate-300 rounded-lg bg-white tabular-nums font-bold"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Atendimentos Realizados
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={simAttendances}
                    onChange={(e) => setSimAttendances(Number(e.target.value))}
                    className="w-full p-2 border border-slate-300 rounded-lg bg-white tabular-nums font-bold"
                  />
                </div>
              </div>

              {/* Quick Preset Buttons */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Atalhos Rápidos de Pacientes:
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {[35, 40, 42, 45, 47, 50, 55].map(preset => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setSimAttendances(preset)}
                      className={`px-2.5 py-1 rounded text-xs font-semibold tabular-nums border ${
                        simAttendances === preset
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {preset} pac.
                    </button>
                  ))}
                </div>
              </div>

              {/* Calculation Result Card */}
              {(() => {
                const bonus = calculateOftalmoBonus(simAttendances);
                const total = simBaseRate + bonus.bonusAmount;

                return (
                  <div className={`p-4 rounded-xl border space-y-2.5 ${
                    bonus.hasBonus
                      ? 'bg-emerald-50/80 border-emerald-300 text-emerald-950'
                      : 'bg-slate-50 border-slate-200 text-slate-700'
                  }`}>
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs uppercase tracking-wide">
                        {bonus.hasBonus ? '🎉 Plus Atingido' : 'Sem Plus (≤ 40 atendimentos)'}
                      </span>
                      <span className="text-xs font-bold tabular-nums">
                        {bonus.hasBonus ? `+${formatCurrency(bonus.bonusAmount)}` : 'R$ 0,00'}
                      </span>
                    </div>

                    <div className="space-y-1 text-[11px] pt-1 border-t border-slate-200/60">
                      <div className="flex justify-between">
                        <span className="text-slate-500">Diária Programada do Médico:</span>
                        <span className="font-semibold tabular-nums">{formatCurrency(simBaseRate)}</span>
                      </div>

                      {bonus.hasBonus && (
                        <>
                          <div className="flex justify-between text-emerald-800">
                            <span>Excedentes 41 a 46 ({bonus.count41to46} consultas x R$ 10,00):</span>
                            <span className="font-bold tabular-nums">+{formatCurrency(bonus.bonus41to46)}</span>
                          </div>

                          {bonus.count47plus > 0 && (
                            <div className="flex justify-between text-emerald-800">
                              <span>Excedentes ≥ 47 ({bonus.count47plus} consultas x R$ 11,00):</span>
                              <span className="font-bold tabular-nums">+{formatCurrency(bonus.bonus47plus)}</span>
                            </div>
                          )}
                        </>
                      )}

                      <div className="flex justify-between font-bold text-slate-900 text-sm pt-2 border-t border-slate-300">
                        <span>Valor Final do Acerto:</span>
                        <span className="text-emerald-700 tabular-nums">{formatCurrency(total)}</span>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Written Reinforcement Alert */}
              <div className="text-xs bg-amber-50 border border-amber-300 p-3 rounded-xl text-amber-950 space-y-1">
                <div className="font-extrabold flex items-center gap-1.5 text-amber-900">
                  <span>⚠️</span>
                  <span>Reforço Obrigatório da Regra OftalmoMed:</span>
                </div>
                <p className="font-bold text-amber-950">
                  No cálculo do Plus NÃO contam os retornos, somente consultas!
                </p>
                <p className="text-[11px] text-amber-800 leading-snug">
                  O valor do Plus é um acréscimo somado à diária já programada do médico e nunca altera ou reduz sua diária acordada. Exemplo: se o médico está programado em R$ 1.400 e atender 41 consultas, o valor correto é R$ 1.410, e não R$ 1.310.
                </p>
              </div>

              <div className="text-[11px] text-slate-500 bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                <strong>Regra Vigente:</strong> Acima de 40 consultas = +R$ 10,00 por consulta até 46. A partir de 47 consultas = +R$ 11,00 por consulta. Regra exclusiva para Médicos Oftalmologistas. Retornos médicos não entram na contagem.
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setIsSimulatorOpen(false)}
                  className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-bold text-xs"
                >
                  Fechar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const CLINIC_REGIONS_ORDER = [
  'Zona Sul',
  'Zona Leste',
  'Zona Oeste',
  'Centro/Sudoeste',
  'ABC',
  'Grande SP',
  'Interior'
];
