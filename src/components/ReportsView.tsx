import React, { useState, useMemo } from 'react';
import { 
  BarChart3, 
  Download, 
  Printer, 
  Building2, 
  DollarSign, 
  Users, 
  TrendingUp, 
  Calendar, 
  ArrowUpDown, 
  Filter,
  CheckCircle2,
  AlertTriangle,
  Stethoscope,
  Eye,
  Sparkles
} from 'lucide-react';
import { DayShift, Unit } from '../types';
import { CLINIC_UNITS } from '../data/units';
import { MONTH_NAMES, formatCurrency, calculateOftalmoBonus } from '../utils/formatters';

interface ReportsViewProps {
  shifts: DayShift[];
  units: Unit[];
  year: number;
  setYear: (y: number) => void;
  month: number;
  setMonth: (m: number) => void;
}

export const ReportsView: React.FC<ReportsViewProps> = ({
  shifts,
  units,
  year,
  setYear,
  month,
  setMonth,
}) => {
  const safeUnits = useMemo(() => {
    return units && units.length > 0 ? units : CLINIC_UNITS;
  }, [units]);

  const [selectedUnitFilter, setSelectedUnitFilter] = useState<string>('all');
  const [selectedRoleFilter, setSelectedRoleFilter] = useState<'all' | 'oftalmologista' | 'optometrista'>('all');
  const [isAnnualMode, setIsAnnualMode] = useState(false);
  const [sortField, setSortField] = useState<'attendances' | 'cost' | 'avg' | 'name'>('attendances');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');

  // Filtered shifts based on Year, Month, Unit, Role
  const filteredShifts = useMemo(() => {
    return shifts.filter(s => {
      // Year match
      const [sYear, sMonth] = s.date.split('-').map(Number);
      if (sYear !== year) return false;

      // Month match (if not in full annual mode)
      if (!isAnnualMode && sMonth !== month) return false;

      // Unit filter
      if (selectedUnitFilter !== 'all' && s.unitId !== selectedUnitFilter) return false;

      // Role filter
      if (selectedRoleFilter !== 'all' && s.role !== selectedRoleFilter) return false;

      return true;
    });
  }, [shifts, year, month, isAnnualMode, selectedUnitFilter, selectedRoleFilter]);

  // Global KPIs for the filtered selection
  const kpis = useMemo(() => {
    let totalCost = 0;
    let totalAttendances = 0;
    let oftalmoCost = 0;
    let optoCost = 0;
    let oftalmoAttendances = 0;
    let optoAttendances = 0;
    let oftalmoShiftsCount = 0;
    let optoShiftsCount = 0;
    let oftalmoPlusTotal = 0;
    let oftalmoShiftsWithPlus = 0;
    let absenceCount = 0;
    let completedShifts = 0;

    filteredShifts.forEach(s => {
      if (s.status === 'ausente') {
        absenceCount++;
      } else if (s.status !== 'sem_prestador') {
        completedShifts++;
        totalCost += (s.dailyRate || 0);
        totalAttendances += (s.attendancesCount || 0);

        if (s.role === 'oftalmologista') {
          oftalmoCost += (s.dailyRate || 0);
          oftalmoAttendances += (s.attendancesCount || 0);
          oftalmoShiftsCount++;

          if (s.attendancesCount > 40) {
            const bonusCalc = calculateOftalmoBonus(s.attendancesCount);
            oftalmoPlusTotal += bonusCalc.bonusAmount;
            oftalmoShiftsWithPlus++;
          }
        } else {
          optoCost += (s.dailyRate || 0);
          optoAttendances += (s.attendancesCount || 0);
          optoShiftsCount++;
        }
      }
    });

    const costPerAttendance = totalAttendances > 0 ? (totalCost / totalAttendances) : 0;
    const avgAttendancesPerShift = completedShifts > 0 ? (totalAttendances / completedShifts) : 0;
    const totalPossible = filteredShifts.length || 1;
    const coverageRate = Math.round((completedShifts / totalPossible) * 100);

    return {
      totalCost,
      totalAttendances,
      oftalmoCost,
      optoCost,
      oftalmoAttendances,
      optoAttendances,
      oftalmoShiftsCount,
      optoShiftsCount,
      oftalmoPlusTotal,
      oftalmoShiftsWithPlus,
      completedShifts,
      absenceCount,
      costPerAttendance,
      avgAttendancesPerShift,
      coverageRate,
    };
  }, [filteredShifts]);

  // Unit breakdown for the 29 units
  const unitBreakdown = useMemo(() => {
    return safeUnits.map(unit => {
      const unitShifts = filteredShifts.filter(s => s.unitId === unit.id);
      let oftCost = 0;
      let optCost = 0;
      let oftCount = 0;
      let optCount = 0;
      let oftPlusTotal = 0;
      let totalAtt = 0;
      let absences = 0;

      unitShifts.forEach(s => {
        if (s.status === 'ausente') {
          absences++;
        } else if (s.status !== 'sem_prestador') {
          totalAtt += (s.attendancesCount || 0);
          if (s.role === 'oftalmologista') {
            oftCost += (s.dailyRate || 0);
            oftCount++;
            if (s.attendancesCount > 40) {
              const b = calculateOftalmoBonus(s.attendancesCount);
              oftPlusTotal += b.bonusAmount;
            }
          } else {
            optCost += (s.dailyRate || 0);
            optCount++;
          }
        }
      });

      const totalCost = oftCost + optCost;
      const totalDays = oftCount + optCount;
      const avgPerShift = totalDays > 0 ? (totalAtt / totalDays) : 0;
      const costPerAtt = totalAtt > 0 ? (totalCost / totalAtt) : 0;

      return {
        unit,
        oftCost,
        optCost,
        oftCount,
        optCount,
        oftPlusTotal,
        totalCost,
        totalAtt,
        totalDays,
        avgPerShift,
        costPerAtt,
        absences,
      };
    });
  }, [safeUnits, filteredShifts]);

  // Sorted unit breakdown
  const sortedUnitBreakdown = useMemo(() => {
    const list = [...unitBreakdown];
    list.sort((a, b) => {
      let valA = 0;
      let valB = 0;

      if (sortField === 'attendances') {
        valA = a.totalAtt;
        valB = b.totalAtt;
      } else if (sortField === 'cost') {
        valA = a.totalCost;
        valB = b.totalCost;
      } else if (sortField === 'avg') {
        valA = a.avgPerShift;
        valB = b.avgPerShift;
      } else if (sortField === 'name') {
        return sortDirection === 'asc' 
          ? a.unit.name.localeCompare(b.unit.name)
          : b.unit.name.localeCompare(a.unit.name);
      }

      return sortDirection === 'asc' ? valA - valB : valB - valA;
    });
    return list;
  }, [unitBreakdown, sortField, sortDirection]);

  // Top 10 Units for Bar Chart
  const topUnitsChart = useMemo(() => {
    const sorted = [...unitBreakdown].sort((a, b) => b.totalAtt - a.totalAtt).slice(0, 8);
    const maxAtt = Math.max(...sorted.map(s => s.totalAtt), 1);
    return sorted.map(item => ({
      ...item,
      percentage: Math.round((item.totalAtt / maxAtt) * 100),
    }));
  }, [unitBreakdown]);

  // CSV Export handler
  const handleExportCSV = () => {
    const headers = [
      'Unidade',
      'Regiao',
      'Plantões Oftalmo',
      'Diárias Oftalmo (R$)',
      'Plus Produtividade Oftalmo (R$)',
      'Plantões Opto',
      'Diárias Opto (R$)',
      'Total Diárias (R$)',
      'Total Atendimentos',
      'Média Atend/Plantão',
      'Custo por Consulta (R$)',
      'Ausências Registradas'
    ];

    const rows = sortedUnitBreakdown.map(row => [
      `"${row.unit.name}"`,
      `"${row.unit.region}"`,
      row.oftCount,
      row.oftCost.toFixed(2),
      row.oftPlusTotal.toFixed(2),
      row.optCount,
      row.optCost.toFixed(2),
      row.totalCost.toFixed(2),
      row.totalAtt,
      row.avgPerShift.toFixed(1),
      row.costPerAtt.toFixed(2),
      row.absences
    ]);

    const csvContent = '\uFEFF' + [headers.join(';'), ...rows.map(r => r.join(';'))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `relatorio_oftalmomed_${isAnnualMode ? 'anual_' + year : MONTH_NAMES[month - 1] + '_' + year}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrint = () => {
    window.print();
  };

  const handleSort = (field: 'attendances' | 'cost' | 'avg' | 'name') => {
    if (sortField === field) {
      setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('desc');
    }
  };

  return (
    <div className="space-y-6">
      {/* Report Controls Bar */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded">
                Fechamento Financeiro & Produtividade
              </span>
              <span className="text-xs text-slate-500 font-medium">
                {isAnnualMode ? `Consolidado Anual ${year}` : `${MONTH_NAMES[month - 1]} de ${year}`}
              </span>
            </div>
            <h2 className="text-xl font-bold text-slate-900 mt-1">
              Relatório de Diárias e Atendimentos por Unidade
            </h2>
          </div>

          {/* Action buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setIsAnnualMode(!isAnnualMode)}
              className={`px-3 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                isAnnualMode
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
              }`}
            >
              {isAnnualMode ? 'Modo: Ano Inteiro' : 'Alternar p/ Ano Inteiro'}
            </button>

            <button
              onClick={handleExportCSV}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg shadow-xs transition-colors whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              <span>Exportar Excel / CSV</span>
            </button>

            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap"
            >
              <Printer className="w-4 h-4" />
              <span>Imprimir Relatório</span>
            </button>
          </div>
        </div>

        {/* Filters Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-4 pt-4 border-t border-slate-100 text-xs">
          <div>
            <label className="block text-slate-500 font-semibold mb-1">Mês de Referência:</label>
            <select
              disabled={isAnnualMode}
              value={month}
              onChange={(e) => setMonth(Number(e.target.value))}
              className="w-full p-2 border border-slate-300 rounded-lg bg-white disabled:bg-slate-100"
            >
              {MONTH_NAMES.map((name, idx) => (
                <option key={name} value={idx + 1}>{name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-slate-500 font-semibold mb-1">Ano:</label>
            <select
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              className="w-full p-2 border border-slate-300 rounded-lg bg-white"
            >
              <option value={2026}>2026</option>
              <option value={2027}>2027</option>
            </select>
          </div>

          <div>
            <label className="block text-slate-500 font-semibold mb-1">Filtrar Unidade (29 Clínicas):</label>
            <select
              value={selectedUnitFilter}
              onChange={(e) => setSelectedUnitFilter(e.target.value)}
              className="w-full p-2 border border-slate-300 rounded-lg bg-white"
            >
              <option value="all">Todas as 29 Unidades (Consolidado)</option>
              {safeUnits.map(u => (
                <option key={u.id} value={u.id}>{u.name} ({u.region})</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-slate-500 font-semibold mb-1">Especialidade:</label>
            <select
              value={selectedRoleFilter}
              onChange={(e) => setSelectedRoleFilter(e.target.value as any)}
              className="w-full p-2 border border-slate-300 rounded-lg bg-white"
            >
              <option value="all">Todas (Oftalmologia + Optometria)</option>
              <option value="oftalmologista">Apenas Oftalmologia</option>
              <option value="optometrista">Apenas Optometria</option>
            </select>
          </div>
        </div>
      </div>

      {/* Written Policy Box on Plus Calculation & Returns Exclusion */}
      <div className="bg-amber-50 border border-amber-300 rounded-xl p-3.5 text-xs text-amber-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
        <div className="flex items-start gap-2.5">
          <span className="text-base">⚠️</span>
          <div>
            <p className="font-extrabold text-amber-950 text-sm">
              Diretriz Médica OftalmoMed: No cálculo do Plus NÃO contam os retornos, somente consultas!
            </p>
            <p className="text-xs text-amber-900 mt-0.5">
              O Plus é somado à diária já programada do médico sem diminuir seu valor acordado (ex: médico programado em R$ 1.400 que atender 41 consultas fica com R$ 1.410, e não R$ 1.310). Somente consultas efetivas são computadas.
            </p>
          </div>
        </div>
        <div className="shrink-0 bg-amber-100/90 border border-amber-300 px-3 py-1.5 rounded-lg text-center font-bold text-amber-950 text-xs">
          Regra: 41 a 46 (+R$ 10/cons) · ≥47 (+R$ 11/cons)
        </div>
      </div>

      {/* KPI Cards Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <span className="text-[11px] font-semibold text-slate-500 uppercase block">Total em Diárias</span>
          <span className="text-xl sm:text-2xl font-bold text-slate-900 tabular-nums block mt-1">
            {formatCurrency(kpis.totalCost)}
          </span>
          <span className="text-[11px] text-slate-500 mt-0.5 block">
            {kpis.completedShifts} plantões realizados
          </span>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <span className="text-[11px] font-semibold text-slate-500 uppercase block">Total Atendimentos</span>
          <span className="text-xl sm:text-2xl font-bold text-emerald-700 tabular-nums block mt-1">
            {kpis.totalAttendances}
          </span>
          <span className="text-[11px] text-slate-500 mt-0.5 block">
            pacientes consultados
          </span>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <span className="text-[11px] font-semibold text-slate-500 uppercase block">Custo por Consulta</span>
          <span className="text-xl sm:text-2xl font-bold text-sky-700 tabular-nums block mt-1">
            {formatCurrency(kpis.costPerAttendance)}
          </span>
          <span className="text-[11px] text-slate-500 mt-0.5 block">
            R$ diária / atendimentos
          </span>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <span className="text-[11px] font-semibold text-slate-500 uppercase block">Média / Plantão</span>
          <span className="text-xl sm:text-2xl font-bold text-slate-900 tabular-nums block mt-1">
            {kpis.avgAttendancesPerShift.toFixed(1)}
          </span>
          <span className="text-[11px] text-slate-500 mt-0.5 block">
            pacientes por escala
          </span>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <span className="text-[11px] font-semibold text-emerald-700 uppercase block">Plus Oftalmologia</span>
          <span className="text-xl sm:text-2xl font-bold text-emerald-700 tabular-nums block mt-1">
            {formatCurrency(kpis.oftalmoPlusTotal)}
          </span>
          <span className="text-[11px] text-slate-500 mt-0.5 block">
            {kpis.oftalmoShiftsWithPlus} plantões com plus (acima de 40 pac.)
          </span>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <span className="text-[11px] font-semibold text-slate-500 uppercase block">Oftalmo vs Opto (R$)</span>
          <div className="mt-1">
            <span className="text-xs font-bold text-sky-800 block tabular-nums">
              {formatCurrency(kpis.oftalmoCost)} (Oft)
            </span>
            <span className="text-xs font-bold text-emerald-800 block tabular-nums">
              {formatCurrency(kpis.optoCost)} (Opt)
            </span>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <span className="text-[11px] font-semibold text-slate-500 uppercase block">Taxa de Cobertura</span>
          <span className="text-xl sm:text-2xl font-bold text-indigo-700 tabular-nums block mt-1">
            {kpis.coverageRate}%
          </span>
          <span className="text-[11px] text-slate-500 mt-0.5 block">
            {kpis.absenceCount} ausências registradas
          </span>
        </div>
      </div>

      {/* Visual Analytics Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Top Productive Units Chart */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Top Clínicas por Volume de Atendimentos Realizados
              </h3>
              <p className="text-xs text-slate-500">
                Comparativo das unidades com maior produtividade de consultas no período
              </p>
            </div>
            <span className="text-xs font-semibold text-slate-400">Total Pacientes</span>
          </div>

          <div className="space-y-3">
            {topUnitsChart.map(item => (
              <div key={item.unit.id} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-800 flex items-center gap-1.5">
                    <span>{item.unit.name}</span>
                    <span className="text-[10px] text-slate-400 font-normal">({item.unit.region})</span>
                  </span>
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-slate-500 tabular-nums text-[11px]">
                      {formatCurrency(item.totalCost)}
                    </span>
                    <span className="font-bold text-slate-900 tabular-nums">
                      {item.totalAtt} pac.
                    </span>
                  </div>
                </div>

                <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden flex">
                  <div
                    className="bg-sky-600 h-full rounded-full transition-all duration-500"
                    style={{ width: `${item.percentage}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Specialty Financial & Volume Breakdown */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Distribuição Oftalmo vs Opto
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Comparativo de investimento em diárias e atendimento
            </p>

            <div className="space-y-4">
              {/* Oftalmo card */}
              <div className="p-3 bg-sky-50 rounded-xl border border-sky-200">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-sky-900 flex items-center gap-1.5">
                    <Stethoscope className="w-4 h-4 text-sky-700" />
                    Oftalmologia
                  </span>
                  <span className="text-xs font-bold text-sky-900 tabular-nums">
                    {kpis.totalCost > 0 ? Math.round((kpis.oftalmoCost / kpis.totalCost) * 100) : 0}% do valor
                  </span>
                </div>
                <div className="mt-2 flex items-baseline justify-between text-xs">
                  <span className="font-bold text-slate-900 text-sm tabular-nums">
                    {formatCurrency(kpis.oftalmoCost)}
                  </span>
                  <span className="text-slate-600 tabular-nums">
                    {kpis.oftalmoAttendances} atendimentos ({kpis.oftalmoShiftsCount} plantões)
                  </span>
                </div>
              </div>

              {/* Optometria card */}
              <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-emerald-900 flex items-center gap-1.5">
                    <Eye className="w-4 h-4 text-emerald-700" />
                    Optometria
                  </span>
                  <span className="text-xs font-bold text-emerald-900 tabular-nums">
                    {kpis.totalCost > 0 ? Math.round((kpis.optoCost / kpis.totalCost) * 100) : 0}% do valor
                  </span>
                </div>
                <div className="mt-2 flex items-baseline justify-between text-xs">
                  <span className="font-bold text-slate-900 text-sm tabular-nums">
                    {formatCurrency(kpis.optoCost)}
                  </span>
                  <span className="text-slate-600 tabular-nums">
                    {kpis.optoAttendances} atendimentos ({kpis.optoShiftsCount} plantões)
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 text-[11px] text-slate-500">
            📊 Dados consolidados calculados a partir dos registros diários de prestadores das 29 unidades.
          </div>
        </div>
      </div>

      {/* Analytical Table for All 29 Units */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Demonstrativo Financeiro & Operacional Detalhado por Unidade (29 Clínicas)
            </h3>
            <p className="text-xs text-slate-500">
              Clique nos títulos de coluna para ordenar por Atendimentos, Diárias Totais ou Média
            </p>
          </div>
          <span className="text-xs text-slate-500 font-mono">
            {sortedUnitBreakdown.length} unidades listadas
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[11px]">
                <th 
                  className="py-3 px-4 cursor-pointer hover:text-slate-900"
                  onClick={() => handleSort('name')}
                >
                  <div className="flex items-center gap-1">
                    <span>Unidade da Clínica</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </div>
                </th>
                <th className="py-3 px-4">Região</th>
                <th className="py-3 px-4 text-center">Plantões Oft</th>
                <th className="py-3 px-4 text-right">Diárias Oft (R$)</th>
                <th className="py-3 px-4 text-right text-emerald-800">Plus Oft (R$)</th>
                <th className="py-3 px-4 text-center">Plantões Opt</th>
                <th className="py-3 px-4 text-right">Diárias Opt (R$)</th>
                <th 
                  className="py-3 px-4 text-right cursor-pointer hover:text-slate-900"
                  onClick={() => handleSort('cost')}
                >
                  <div className="flex items-center justify-end gap-1">
                    <span>Total Diárias</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </div>
                </th>
                <th 
                  className="py-3 px-4 text-center cursor-pointer hover:text-slate-900"
                  onClick={() => handleSort('attendances')}
                >
                  <div className="flex items-center justify-center gap-1">
                    <span>Atendimentos</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </div>
                </th>
                <th 
                  className="py-3 px-4 text-center cursor-pointer hover:text-slate-900"
                  onClick={() => handleSort('avg')}
                >
                  <div className="flex items-center justify-center gap-1">
                    <span>Média / Dia</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </div>
                </th>
                <th className="py-3 px-4 text-right">Custo / Paciente</th>
                <th className="py-3 px-4 text-center">Faltas</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sortedUnitBreakdown.map((row, idx) => (
                <tr key={row.unit.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3 px-4 font-bold text-slate-900">
                    <div className="flex items-center gap-2">
                      <span className="text-slate-400 font-mono text-[11px]">{String(idx + 1).padStart(2, '0')}.</span>
                      <span>{row.unit.name}</span>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-slate-600">
                    <span className="text-[11px] px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                      {row.unit.region}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-center tabular-nums font-semibold text-sky-800">
                    {row.oftCount}
                  </td>
                  <td className="py-3 px-4 text-right tabular-nums text-slate-700 font-medium">
                    {row.oftCost > 0 ? formatCurrency(row.oftCost) : '-'}
                  </td>
                  <td className="py-3 px-4 text-right tabular-nums font-semibold text-emerald-700">
                    {row.oftPlusTotal > 0 ? `+${formatCurrency(row.oftPlusTotal)}` : '-'}
                  </td>
                  <td className="py-3 px-4 text-center tabular-nums font-semibold text-emerald-800">
                    {row.optCount}
                  </td>
                  <td className="py-3 px-4 text-right tabular-nums text-slate-700 font-medium">
                    {row.optCost > 0 ? formatCurrency(row.optCost) : '-'}
                  </td>
                  <td className="py-3 px-4 text-right tabular-nums font-bold text-slate-900">
                    {formatCurrency(row.totalCost)}
                  </td>
                  <td className="py-3 px-4 text-center tabular-nums font-bold text-emerald-700">
                    {row.totalAtt > 0 ? `${row.totalAtt} pac.` : '-'}
                  </td>
                  <td className="py-3 px-4 text-center tabular-nums font-semibold text-slate-700">
                    {row.avgPerShift > 0 ? row.avgPerShift.toFixed(1) : '-'}
                  </td>
                  <td className="py-3 px-4 text-right tabular-nums text-slate-800 font-semibold">
                    {row.costPerAtt > 0 ? formatCurrency(row.costPerAtt) : '-'}
                  </td>
                  <td className="py-3 px-4 text-center">
                    {row.absences > 0 ? (
                      <span className="text-rose-700 font-bold bg-rose-100 px-1.5 py-0.5 rounded text-[11px]">
                        {row.absences}
                      </span>
                    ) : (
                      <span className="text-slate-300">0</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
            {/* Totals Footer */}
            <tfoot className="bg-slate-100/80 font-bold text-slate-900 border-t-2 border-slate-300">
              <tr>
                <td className="py-3 px-4">TOTAIS CONSOLIDADOS (29 Clínicas)</td>
                <td className="py-3 px-4">-</td>
                <td className="py-3 px-4 text-center tabular-nums">{kpis.oftalmoShiftsCount}</td>
                <td className="py-3 px-4 text-right tabular-nums">{formatCurrency(kpis.oftalmoCost)}</td>
                <td className="py-3 px-4 text-right tabular-nums text-emerald-700">+{formatCurrency(kpis.oftalmoPlusTotal)}</td>
                <td className="py-3 px-4 text-center tabular-nums">{kpis.optoShiftsCount}</td>
                <td className="py-3 px-4 text-right tabular-nums">{formatCurrency(kpis.optoCost)}</td>
                <td className="py-3 px-4 text-right tabular-nums text-slate-900">{formatCurrency(kpis.totalCost)}</td>
                <td className="py-3 px-4 text-center tabular-nums text-emerald-800">{kpis.totalAttendances} pac.</td>
                <td className="py-3 px-4 text-center tabular-nums">{kpis.avgAttendancesPerShift.toFixed(1)}</td>
                <td className="py-3 px-4 text-right tabular-nums">{formatCurrency(kpis.costPerAttendance)}</td>
                <td className="py-3 px-4 text-center tabular-nums text-rose-700">{kpis.absenceCount}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
};
