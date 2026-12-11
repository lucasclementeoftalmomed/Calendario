import React, { useMemo } from 'react';
import { 
  BarChart3, 
  Calendar, 
  CheckCircle2, 
  Clock, 
  AlertTriangle, 
  DollarSign, 
  Users, 
  Building2, 
  ShieldCheck, 
  UserX, 
  Sparkles, 
  ArrowUpRight, 
  Phone,
  Stethoscope,
  Eye,
  CheckCircle,
  HelpCircle,
  Briefcase
} from 'lucide-react';
import { DayShift, Unit, Professional, RoleType, NavigationTab } from '../types';
import { formatCurrency } from '../utils/formatters';

interface DashboardViewProps {
  shifts: DayShift[];
  units: Unit[];
  professionals: Professional[];
  selectedUnitId: string;
  isAuthorizedAdmin: boolean;
  selectedMonth: number;
  selectedYear: number;
  onNavigateTab: (tab: NavigationTab) => void;
  onSelectUnit?: (unitId: string) => void;
  onSelectDate?: (dateStr: string) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  shifts,
  units,
  professionals,
  selectedUnitId,
  isAuthorizedAdmin,
  selectedMonth,
  selectedYear,
  onNavigateTab,
  onSelectUnit,
  onSelectDate,
}) => {
  const currentUnit = units.find(u => u.id === selectedUnitId) || units[0];

  // Month filtering string prefix "YYYY-MM"
  const monthPrefix = `${selectedYear}-${String(selectedMonth).padStart(2, '0')}`;

  // Month shifts
  const monthShifts = useMemo(() => {
    return shifts.filter(s => s.date.startsWith(monthPrefix));
  }, [shifts, monthPrefix]);

  // If in Unidade mode, strictly filter to current clinic
  const unitShifts = useMemo(() => {
    return monthShifts.filter(s => s.unitId === selectedUnitId);
  }, [monthShifts, selectedUnitId]);

  // Month name
  const monthName = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' }).format(
    new Date(selectedYear, selectedMonth - 1, 1)
  );

  // =========================================================================
  // ADMIN METRICS (System-wide across all 29 units)
  // =========================================================================
  const adminMetrics = useMemo(() => {
    const total = monthShifts.length;
    const confirmedByReception = monthShifts.filter(s => s.receptionConfirmed).length;
    const pendingReception = monthShifts.filter(s => !s.receptionConfirmed && s.status !== 'ausente').length;
    const absences = monthShifts.filter(s => s.status === 'ausente').length;
    const coverages = monthShifts.filter(s => s.status === 'cobertura').length;
    
    // Financials
    const totalPredictedCost = monthShifts.reduce((acc, s) => acc + (s.dailyRate || 0), 0);
    const totalPaidCost = monthShifts.filter(s => s.paymentStatus === 'pago').reduce((acc, s) => acc + (s.dailyRate || 0), 0);
    const totalApprovedCost = monthShifts.filter(s => s.paymentStatus === 'aprovado').reduce((acc, s) => acc + (s.dailyRate || 0), 0);
    const totalAttendances = monthShifts.reduce((acc, s) => acc + (s.attendancesCount || 0), 0);

    // Units with schedules
    const unitsWithSchedules = new Set(monthShifts.map(s => s.unitId)).size;

    // By specialty
    const oftalmoShifts = monthShifts.filter(s => s.role === 'oftalmologista');
    const optoShifts = monthShifts.filter(s => s.role === 'optometrista');

    // Day of week distribution (0=Sun, 1=Mon, ..., 6=Sat)
    const dayOfWeekCounts: Record<number, number> = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };
    monthShifts.forEach(s => {
      const d = new Date(`${s.date}T12:00:00Z`).getUTCDay();
      dayOfWeekCounts[d] = (dayOfWeekCounts[d] || 0) + 1;
    });

    // Top professionals
    const profCountMap: Record<string, { name: string; role: RoleType; count: number; totalCost: number }> = {};
    monthShifts.forEach(s => {
      if (!profCountMap[s.professionalId]) {
        profCountMap[s.professionalId] = {
          name: s.professionalName,
          role: s.role,
          count: 0,
          totalCost: 0,
        };
      }
      profCountMap[s.professionalId].count += 1;
      profCountMap[s.professionalId].totalCost += s.dailyRate || 0;
    });
    const topProfessionals = Object.values(profCountMap)
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    // Top units with shifts
    const unitCountMap: Record<string, { unit: Unit; count: number; absences: number }> = {};
    units.forEach(u => {
      unitCountMap[u.id] = { unit: u, count: 0, absences: 0 };
    });
    monthShifts.forEach(s => {
      if (unitCountMap[s.unitId]) {
        unitCountMap[s.unitId].count += 1;
        if (s.status === 'ausente') {
          unitCountMap[s.unitId].absences += 1;
        }
      }
    });
    const topUnits = Object.values(unitCountMap)
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);

    return {
      total,
      confirmedByReception,
      pendingReception,
      absences,
      coverages,
      totalPredictedCost,
      totalPaidCost,
      totalApprovedCost,
      totalAttendances,
      unitsWithSchedules,
      oftalmoCount: oftalmoShifts.length,
      optoCount: optoShifts.length,
      oftalmoCost: oftalmoShifts.reduce((acc, s) => acc + (s.dailyRate || 0), 0),
      optoCost: optoShifts.reduce((acc, s) => acc + (s.dailyRate || 0), 0),
      dayOfWeekCounts,
      topProfessionals,
      topUnits,
    };
  }, [monthShifts, units]);

  // =========================================================================
  // UNIDADE METRICS (Strictly current unit, zero financials)
  // =========================================================================
  const unitMetrics = useMemo(() => {
    const total = unitShifts.length;
    const confirmed = unitShifts.filter(s => s.receptionConfirmed).length;
    const pending = unitShifts.filter(s => !s.receptionConfirmed && s.status !== 'ausente').length;
    const absences = unitShifts.filter(s => s.status === 'ausente').length;
    const coverages = unitShifts.filter(s => s.status === 'cobertura').length;
    const totalAttendances = unitShifts.reduce((acc, s) => acc + (s.attendancesCount || 0), 0);

    // Today's shift for this unit
    const todayStr = new Date().toISOString().slice(0, 10);
    const todayShifts = unitShifts.filter(s => s.date === todayStr);

    // Upcoming shifts (next 7 days)
    const upcoming = unitShifts
      .filter(s => s.date >= todayStr)
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(0, 5);

    return {
      total,
      confirmed,
      pending,
      absences,
      coverages,
      totalAttendances,
      todayShifts,
      upcoming,
    };
  }, [unitShifts]);

  // -------------------------------------------------------------------------
  // RENDER: UNIDADE DASHBOARD (RECEPCÃO)
  // -------------------------------------------------------------------------
  if (!isAuthorizedAdmin) {
    return (
      <div className="space-y-6">
        {/* Banner da Unidade */}
        <div className="bg-gradient-to-r from-[#533082] to-[#3a1f5f] rounded-2xl p-6 text-white shadow-md">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#88C874] text-slate-900">
                  Portal da Unidade
                </span>
                <span className="text-xs text-purple-200">
                  {currentUnit.region}
                </span>
              </div>
              <h2 className="text-2xl font-black mt-2 tracking-tight">
                {currentUnit.name}
              </h2>
              <p className="text-xs text-purple-200 mt-1 max-w-xl">
                {currentUnit.address} • {currentUnit.phone || '(11) 3003-0000'}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => onNavigateTab('calendar')}
                className="px-4 py-2.5 bg-[#88C874] hover:bg-[#7bc066] text-slate-900 rounded-xl text-xs font-bold transition-all shadow-xs flex items-center gap-1.5"
              >
                <Calendar className="w-4 h-4" />
                <span>Ver Calendário Completo</span>
              </button>
            </div>
          </div>
        </div>

        {/* KPIs da Unidade (Sem valores financeiros) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-semibold">Escalas no Mês</span>
              <Calendar className="w-4 h-4 text-[#533082]" />
            </div>
            <div className="text-2xl font-black text-slate-900">
              {unitMetrics.total}
            </div>
            <p className="text-[11px] text-slate-500 mt-1 capitalize">
              {monthName}
            </p>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-semibold">Atendimentos Confirmados</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="text-2xl font-black text-emerald-600">
              {unitMetrics.confirmed}
            </div>
            <p className="text-[11px] text-slate-500 mt-1">
              Confirmados pela recepção
            </p>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-semibold">Pendentes de Confirmação</span>
              <Clock className="w-4 h-4 text-amber-500" />
            </div>
            <div className="text-2xl font-black text-amber-600">
              {unitMetrics.pending}
            </div>
            <p className="text-[11px] text-slate-500 mt-1">
              Aguardando presença do médico
            </p>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-semibold">Ausências / Coberturas</span>
              <AlertTriangle className="w-4 h-4 text-rose-500" />
            </div>
            <div className="text-2xl font-black text-rose-600">
              {unitMetrics.absences}
            </div>
            <p className="text-[11px] text-slate-500 mt-1">
              {unitMetrics.coverages} coberturas alocadas
            </p>
          </div>
        </div>

        {/* Plantões de Hoje e Próximos Dias */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Plantão de Hoje */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#533082]" />
                <h3 className="text-sm font-bold text-slate-900">
                  Plantão do Dia (Hoje)
                </h3>
              </div>
              <span className="text-xs font-semibold text-slate-500 font-mono">
                {new Date().toLocaleDateString('pt-BR')}
              </span>
            </div>

            <div className="mt-4">
              {unitMetrics.todayShifts.length === 0 ? (
                <div className="text-center py-8 text-slate-400">
                  <Calendar className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p className="text-xs font-semibold">Nenhum médico escalado para hoje nesta unidade</p>
                  <p className="text-[11px] text-slate-400 mt-1">Consulte o calendário mensal para outros dias.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {unitMetrics.todayShifts.map(shift => (
                    <div
                      key={shift.id}
                      className="p-4 rounded-xl border border-purple-100 bg-purple-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="flex items-start gap-3">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                          shift.role === 'oftalmologista' ? 'bg-[#533082] text-white' : 'bg-emerald-600 text-white'
                        }`}>
                          {shift.role === 'oftalmologista' ? <Stethoscope className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-purple-900">
                              {shift.role === 'oftalmologista' ? 'Médico Oftalmologista' : 'Optometrista'}
                            </span>
                            <span className="text-[10px] font-mono bg-white px-2 py-0.5 rounded border border-purple-200 text-purple-900 font-bold">
                              {shift.crmCroo}
                            </span>
                          </div>
                          <h4 className="text-sm font-black text-slate-900 mt-0.5">
                            {shift.professionalName}
                          </h4>
                          <p className="text-xs text-slate-600 mt-1">
                            Horário: 09h às 17h30 (pausa de almoço 30 min)
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          onClick={() => {
                            if (onSelectDate) onSelectDate(shift.date);
                            onNavigateTab('calendar');
                          }}
                          className={`px-3 py-2 rounded-xl text-xs font-bold transition-all shadow-xs ${
                            shift.receptionConfirmed
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                              : 'bg-amber-500 hover:bg-amber-600 text-white'
                          }`}
                        >
                          {shift.receptionConfirmed ? 'Atendimento Confirmado ✓' : 'Confirmar Presença'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Próximas Escalas da Semana */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-[#88C874]" />
                <h3 className="text-sm font-bold text-slate-900">
                  Próximas Escalas na Unidade
                </h3>
              </div>
              <button
                onClick={() => onNavigateTab('calendar')}
                className="text-xs font-bold text-[#533082] hover:underline"
              >
                Abrir Calendário →
              </button>
            </div>

            <div className="mt-4">
              {unitMetrics.upcoming.length === 0 ? (
                <div className="text-center py-8 text-slate-400">
                  <p className="text-xs">Nenhum plantão futuro cadastrado para este mês.</p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {unitMetrics.upcoming.map(shift => {
                    const [y, m, d] = shift.date.split('-');
                    return (
                      <div key={shift.id} className="py-3 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-slate-100 border border-slate-200 flex flex-col items-center justify-center shrink-0">
                            <span className="text-[10px] uppercase font-bold text-slate-500">
                              {new Date(`${shift.date}T12:00:00Z`).toLocaleDateString('pt-BR', { weekday: 'short' }).slice(0, 3)}
                            </span>
                            <span className="text-xs font-black text-slate-900 leading-none">
                              {d}
                            </span>
                          </div>

                          <div>
                            <div className="text-xs font-bold text-slate-900">
                              {shift.professionalName}
                            </div>
                            <div className="text-[11px] text-slate-500 flex items-center gap-2">
                              <span>{shift.role === 'oftalmologista' ? 'Oftalmologista' : 'Optometrista'}</span>
                              <span>•</span>
                              <span className="font-mono">{shift.crmCroo}</span>
                            </div>
                          </div>
                        </div>

                        <div className="text-right">
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            shift.receptionConfirmed
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}>
                            {shift.receptionConfirmed ? 'Confirmado' : 'Aguardando'}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // RENDER: ADMINISTRATOR DASHBOARD (Executivo Completo das 29 Unidades)
  // -------------------------------------------------------------------------
  return (
    <div className="space-y-6">
      {/* Top Banner do Dashboard Executivo */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-[#533082] bg-purple-100 px-2.5 py-0.5 rounded-full">
              Visão Executiva Geral
            </span>
            <span className="text-xs font-semibold text-slate-500 capitalize">
              {monthName}
            </span>
          </div>
          <h2 className="text-2xl font-black text-slate-900 mt-1.5 tracking-tight">
            Dashboard Administrativo OftalmoMed
          </h2>
          <p className="text-xs text-slate-500 mt-1 max-w-2xl leading-relaxed">
            Controle centralizado de escalas, confirmações de atendimento pela recepção, solicitações de cobertura e previsão financeira das 29 unidades.
          </p>
        </div>

        {/* Quick Nav Actions */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            onClick={() => onNavigateTab('calendar')}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-[#533082] hover:bg-[#43236b] text-white rounded-xl text-xs font-bold transition-all shadow-xs"
          >
            <Calendar className="w-3.5 h-3.5 text-[#88C874]" />
            <span>Calendário Geral</span>
          </button>
          <button
            onClick={() => onNavigateTab('coverage')}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-bold transition-all shadow-xs"
          >
            <AlertTriangle className="w-3.5 h-3.5 text-white" />
            <span>Painel de Coberturas</span>
          </button>
          <button
            onClick={() => onNavigateTab('financial')}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs"
          >
            <DollarSign className="w-3.5 h-3.5 text-white" />
            <span>Gestão Financeira</span>
          </button>
        </div>
      </div>

      {/* Grid de KPIs Administrativos Principais */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
        {/* Total de Escalas */}
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-bold text-slate-600">Total de Escalas</span>
            <div className="w-8 h-8 rounded-xl bg-purple-50 text-[#533082] flex items-center justify-center">
              <Calendar className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-black text-slate-900">
            {adminMetrics.total}
          </div>
          <div className="text-[11px] text-slate-500 mt-1 flex items-center gap-1.5">
            <span>{adminMetrics.oftalmoCount} Oftalmos</span>
            <span>•</span>
            <span>{adminMetrics.optoCount} Optos</span>
          </div>
        </div>

        {/* Atendimentos Confirmados */}
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-bold text-emerald-800">Confirmados Recepção</span>
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-black text-emerald-600">
            {adminMetrics.confirmedByReception}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            {adminMetrics.total > 0 ? `${Math.round((adminMetrics.confirmedByReception / adminMetrics.total) * 100)}% das escalas` : '0%'}
          </div>
        </div>

        {/* Ausências & Faltas */}
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-bold text-rose-800">Ausências Registradas</span>
            <div className="w-8 h-8 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
              <UserX className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-black text-rose-600">
            {adminMetrics.absences}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            {adminMetrics.coverages} coberturas atribuídas
          </div>
        </div>

        {/* Previsão Financeira Total */}
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-bold text-purple-900">Previsão Diárias</span>
            <div className="w-8 h-8 rounded-xl bg-purple-50 text-[#533082] flex items-center justify-center">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-black text-[#533082] tabular-nums">
            {formatCurrency(adminMetrics.totalPredictedCost)}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Pago: {formatCurrency(adminMetrics.totalPaidCost)}
          </div>
        </div>
      </div>

      {/* Seção Analítica: Distribuição por Unidade, Prestadores e Dias da Semana */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Coluna 1: Unidades Mais Demandadas */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Building2 className="w-4 h-4 text-[#533082]" />
                <h3 className="text-sm font-bold text-slate-900">
                  Escalas por Unidade (Top Clínicas)
                </h3>
              </div>
              <span className="text-[11px] font-bold text-purple-700">
                {adminMetrics.unitsWithSchedules} / 29 Ativas
              </span>
            </div>

            <div className="mt-4 space-y-3">
              {adminMetrics.topUnits.map(({ unit, count, absences }) => (
                <div key={unit.id} className="flex items-center justify-between text-xs">
                  <div className="truncate max-w-[200px]">
                    <span className="font-bold text-slate-800 block truncate">{unit.name}</span>
                    <span className="text-[10px] text-slate-400">{unit.region}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {absences > 0 && (
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-800">
                        {absences} falta{absences > 1 ? 's' : ''}
                      </span>
                    )}
                    <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-purple-50 text-[#533082] tabular-nums">
                      {count} plantões
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100">
            <button
              onClick={() => onNavigateTab('matrix')}
              className="w-full text-center text-xs font-bold text-[#533082] hover:underline"
            >
              Ver Matriz Completa das 29 Clínicas →
            </button>
          </div>
        </div>

        {/* Coluna 2: Prestadores Mais Escalados */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-[#88C874]" />
                <h3 className="text-sm font-bold text-slate-900">
                  Profissionais Mais Escalados
                </h3>
              </div>
              <span className="text-[11px] font-bold text-slate-500">
                {professionals.length} Cadastrados
              </span>
            </div>

            <div className="mt-4 space-y-3">
              {adminMetrics.topProfessionals.length === 0 ? (
                <div className="text-center py-6 text-slate-400 text-xs">
                  Nenhum prestador escalado ainda neste mês.
                </div>
              ) : (
                adminMetrics.topProfessionals.map((prof, idx) => (
                  <div key={idx} className="flex items-center justify-between text-xs">
                    <div>
                      <span className="font-bold text-slate-800 block">{prof.name}</span>
                      <span className="text-[10px] text-slate-400 capitalize">
                        {prof.role === 'oftalmologista' ? 'Oftalmologista' : 'Optometrista'}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="font-bold text-slate-900 block tabular-nums">
                        {prof.count} plantões
                      </span>
                      <span className="text-[10px] text-slate-500 tabular-nums">
                        {formatCurrency(prof.totalCost)}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100">
            <button
              onClick={() => onNavigateTab('professionals')}
              className="w-full text-center text-xs font-bold text-[#533082] hover:underline"
            >
              Gerenciar Corpo Clínico →
            </button>
          </div>
        </div>

        {/* Coluna 3: Distribuição por Dia da Semana e Custos */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-purple-600" />
                <h3 className="text-sm font-bold text-slate-900">
                  Plantões por Dia da Semana
                </h3>
              </div>
            </div>

            <div className="mt-4 space-y-2">
              {[
                { day: 'Segunda-feira', count: adminMetrics.dayOfWeekCounts[1] || 0, hours: '09h às 17h30' },
                { day: 'Terça-feira', count: adminMetrics.dayOfWeekCounts[2] || 0, hours: '09h às 17h30' },
                { day: 'Quarta-feira', count: adminMetrics.dayOfWeekCounts[3] || 0, hours: '09h às 17h30' },
                { day: 'Quinta-feira', count: adminMetrics.dayOfWeekCounts[4] || 0, hours: '09h às 17h30' },
                { day: 'Sexta-feira', count: adminMetrics.dayOfWeekCounts[5] || 0, hours: '09h às 17h30' },
                { day: 'Sábado', count: adminMetrics.dayOfWeekCounts[6] || 0, hours: '09h às 16h00' },
                { day: 'Domingo', count: adminMetrics.dayOfWeekCounts[0] || 0, hours: 'Fechado' },
              ].map((row, idx) => (
                <div key={idx} className="flex items-center justify-between text-xs py-1">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-700 w-28">{row.day}:</span>
                    <span className="text-[10px] text-slate-400 font-mono">{row.hours}</span>
                  </div>
                  <span className="font-bold text-[#533082] px-2 py-0.5 rounded bg-purple-50 text-[11px] tabular-nums">
                    {row.count}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-500 font-medium">Custo Oftalmo vs Opto:</span>
            <span className="font-bold text-slate-900 text-[11px] tabular-nums">
              {formatCurrency(adminMetrics.oftalmoCost)} / {formatCurrency(adminMetrics.optoCost)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
