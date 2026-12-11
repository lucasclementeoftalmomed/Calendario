import React, { useState, useMemo } from 'react';
import { 
  Building2, 
  Calendar as CalendarIcon, 
  ChevronLeft, 
  ChevronRight, 
  Search, 
  AlertTriangle, 
  CheckCircle, 
  Users, 
  Stethoscope, 
  Eye, 
  ArrowUpRight,
  Filter
} from 'lucide-react';
import { DayShift, Professional, Unit, ClinicHoliday } from '../types';
import { CLINIC_UNITS } from '../data/units';
import { formatCurrency, formatDateBR, getDayOfWeekName } from '../utils/formatters';
import { DayShiftModal } from './DayShiftModal';

interface MultiUnitMatrixProps {
  units: Unit[];
  shifts: DayShift[];
  professionals: Professional[];
  isAdminMode?: boolean;
  onSaveShift: (shift: DayShift) => void;
  onDeleteShift: (shiftId: string) => void;
  onAssignCoverage: (shiftId: string, professional: Professional, rate?: number) => void;
  onSelectUnitCalendar: (unitId: string) => void;
  holidays?: ClinicHoliday[];
}

export const MultiUnitMatrix: React.FC<MultiUnitMatrixProps> = ({
  units,
  shifts,
  professionals,
  isAdminMode = true,
  onSaveShift,
  onDeleteShift,
  onAssignCoverage,
  onSelectUnitCalendar,
  holidays = [],
}) => {
  const safeUnits = useMemo(() => {
    return units && units.length > 0 ? units : CLINIC_UNITS;
  }, [units]);

  // Current date selected (defaults to today)
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'alert' | 'both' | 'oft' | 'opt'>('all');
  const [selectedRegion, setSelectedRegion] = useState('all');

  // Modal state
  const [modalUnit, setModalUnit] = useState<Unit | null>(null);

  // Shifts on selected date
  const dateShifts = useMemo(() => {
    return shifts.filter(s => s.date === selectedDate);
  }, [shifts, selectedDate]);

  // Date shifting
  const handlePrevDay = () => {
    const [y, m, d] = selectedDate.split('-').map(Number);
    const dateObj = new Date(y, m - 1, d);
    dateObj.setDate(dateObj.getDate() - 1);
    const newStr = `${dateObj.getFullYear()}-${String(dateObj.getMonth() + 1).padStart(2, '0')}-${String(dateObj.getDate()).padStart(2, '0')}`;
    setSelectedDate(newStr);
  };

  const handleNextDay = () => {
    const [y, m, d] = selectedDate.split('-').map(Number);
    const dateObj = new Date(y, m - 1, d);
    dateObj.setDate(dateObj.getDate() + 1);
    const newStr = `${dateObj.getFullYear()}-${String(dateObj.getMonth() + 1).padStart(2, '0')}-${String(dateObj.getDate()).padStart(2, '0')}`;
    setSelectedDate(newStr);
  };

  // Build matrix data for each of the 29 units
  const matrixRows = useMemo(() => {
    return safeUnits.map(unit => {
      const unitShifts = dateShifts.filter(s => s.unitId === unit.id);
      const oftShift = unitShifts.find(s => s.role === 'oftalmologista');
      const optShift = unitShifts.find(s => s.role === 'optometrista');

      const hasAbsence = unitShifts.some(s => s.status === 'ausente');
      const hasVacant = unitShifts.some(s => s.status === 'sem_prestador') || unitShifts.length === 0;
      const hasBoth = !!oftShift && !!optShift;

      const totalAttendances = unitShifts.reduce((acc, s) => acc + (s.attendancesCount || 0), 0);
      const totalCost = unitShifts.reduce((acc, s) => acc + (s.dailyRate || 0), 0);

      let statusBadge: 'ok' | 'alert' | 'vacant' = 'ok';
      if (hasAbsence) statusBadge = 'alert';
      else if (hasVacant) statusBadge = 'vacant';

      return {
        unit,
        unitShifts,
        oftShift,
        optShift,
        hasAbsence,
        hasVacant,
        hasBoth,
        totalAttendances,
        totalCost,
        statusBadge,
      };
    });
  }, [units, dateShifts]);

  // Filtered rows
  const filteredRows = useMemo(() => {
    return matrixRows.filter(row => {
      const matchSearch = row.unit.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          row.unit.address.toLowerCase().includes(searchQuery.toLowerCase());
      const matchRegion = selectedRegion === 'all' || row.unit.region === selectedRegion;

      let matchFilter = true;
      if (filterType === 'alert') matchFilter = row.hasAbsence || row.hasVacant;
      else if (filterType === 'both') matchFilter = row.hasBoth;
      else if (filterType === 'oft') matchFilter = !!row.oftShift;
      else if (filterType === 'opt') matchFilter = !!row.optShift;

      return matchSearch && matchRegion && matchFilter;
    });
  }, [matrixRows, searchQuery, selectedRegion, filterType]);

  // Daily totals across all 29 units
  const totalDayAttendances = matrixRows.reduce((acc, r) => acc + r.totalAttendances, 0);
  const totalDayCost = matrixRows.reduce((acc, r) => acc + r.totalCost, 0);
  const unitsWithAbsenceOrVacant = matrixRows.filter(r => r.hasAbsence || r.hasVacant).length;
  const unitsWithBoth = matrixRows.filter(r => r.hasBoth).length;
  const unitsOperating = matrixRows.filter(r => r.unitShifts.length > 0 && !r.hasVacant).length;

  return (
    <div className="space-y-6">
      {/* Date Navigation & Matrix Header */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-[#533082] bg-purple-100 px-2 py-0.5 rounded">
                Visão Geral das 29 Clínicas
              </span>
              <span className="text-xs text-slate-500 font-medium">
                {getDayOfWeekName(selectedDate)}
              </span>
            </div>
            <h2 className="text-xl font-bold text-slate-900 mt-1">
              Matriz Diária de Cobertura · {formatDateBR(selectedDate)}
            </h2>
          </div>

          {/* Date Picker & Buttons */}
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrevDay}
              className="p-2 border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-700"
              title="Dia Anterior"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm font-semibold text-slate-900 bg-slate-50"
            />

            <button
              onClick={handleNextDay}
              className="p-2 border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-700"
              title="Próximo Dia"
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            <button
              onClick={() => setSelectedDate(new Date().toISOString().slice(0, 10))}
              className="px-3 py-2 text-xs font-semibold text-[#533082] bg-purple-50 hover:bg-purple-100 rounded-lg whitespace-nowrap"
            >
              Hoje
            </button>
          </div>
        </div>

        {/* Global Summary Bar for this Day */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-3 mt-4 pt-4 border-t border-slate-100">
          <div className="p-2.5 bg-slate-50 rounded-lg">
            <span className="text-[11px] font-semibold text-slate-500 block uppercase">Clínicas em Atendimento</span>
            <span className="text-lg font-bold text-slate-900 tabular-nums">
              {unitsOperating} <span className="text-xs font-normal text-slate-400">/ 29 unidades</span>
            </span>
          </div>

          <div className="p-2.5 bg-slate-50 rounded-lg">
            <span className="text-[11px] font-semibold text-slate-500 block uppercase">Com Ambos Prestadores</span>
            <span className="text-lg font-bold text-indigo-700 tabular-nums">
              {unitsWithBoth} <span className="text-xs font-normal text-slate-400">unidades</span>
            </span>
          </div>

          <div className={`p-2.5 rounded-lg ${unitsWithAbsenceOrVacant > 0 ? 'bg-rose-50 border border-rose-200' : 'bg-slate-50'}`}>
            <span className="text-[11px] font-semibold text-rose-800 block uppercase flex items-center gap-1">
              {unitsWithAbsenceOrVacant > 0 && <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />}
              Gaps / Falta Cobertura
            </span>
            <span className="text-lg font-bold text-rose-700 tabular-nums">
              {unitsWithAbsenceOrVacant} <span className="text-xs font-normal text-rose-600">unidades</span>
            </span>
          </div>

          <div className="p-2.5 bg-slate-50 rounded-lg">
            <span className="text-[11px] font-semibold text-slate-500 block uppercase">Atendimentos no Dia</span>
            <span className="text-lg font-bold text-emerald-700 tabular-nums">
              {totalDayAttendances} <span className="text-xs font-normal text-slate-400">pacientes</span>
            </span>
          </div>

          <div className="p-2.5 bg-slate-50 rounded-lg col-span-2 sm:col-span-1">
            <span className="text-[11px] font-semibold text-slate-500 block uppercase">Custo Total de Diárias</span>
            <span className="text-lg font-bold text-slate-900 tabular-nums">
              {formatCurrency(totalDayCost)}
            </span>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-3 rounded-xl border border-slate-200 shadow-xs">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Buscar unidade por nome ou endereço..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg"
          />
        </div>

        {/* Filter buttons */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={() => setFilterType('all')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
              filterType === 'all'
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Todas (29)
          </button>

          <button
            onClick={() => setFilterType('alert')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap flex items-center gap-1 ${
              filterType === 'alert'
                ? 'bg-rose-600 text-white'
                : 'bg-rose-50 text-rose-800 hover:bg-rose-100'
            }`}
          >
            <AlertTriangle className="w-3 h-3" />
            Com Falta / Vagas ({unitsWithAbsenceOrVacant})
          </button>

          <button
            onClick={() => setFilterType('both')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
              filterType === 'both'
                ? 'bg-indigo-600 text-white'
                : 'bg-indigo-50 text-indigo-800 hover:bg-indigo-100'
            }`}
          >
            Ambos (Oft + Opt)
          </button>

          <button
            onClick={() => setFilterType('oft')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
              filterType === 'oft'
                ? 'bg-[#533082] text-white'
                : 'bg-purple-50 text-[#533082] hover:bg-purple-100'
            }`}
          >
            Apenas Oftalmo
          </button>

          <button
            onClick={() => setFilterType('opt')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
              filterType === 'opt'
                ? 'bg-emerald-600 text-white'
                : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
            }`}
          >
            Apenas Opto
          </button>
        </div>
      </div>

      {/* 29 Units Matrix Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[11px]">
                <th className="py-3 px-4"># Unidade da Clínica</th>
                <th className="py-3 px-4">Região</th>
                <th className="py-3 px-4">Oftalmologista Escalado</th>
                <th className="py-3 px-4">Optometrista Escalado</th>
                <th className="py-3 px-4 text-center">Atendimentos</th>
                <th className="py-3 px-4 text-right">Diárias (R$)</th>
                <th className="py-3 px-4 text-center">Situação</th>
                <th className="py-3 px-4 text-right">Ação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredRows.map((row, idx) => {
                const { unit, oftShift, optShift, hasAbsence, hasVacant, totalAttendances, totalCost } = row;

                return (
                  <tr
                    key={unit.id}
                    className={`hover:bg-slate-50/80 transition-colors ${
                      hasAbsence ? 'bg-rose-50/40' : hasVacant ? 'bg-amber-50/30' : ''
                    }`}
                  >
                    {/* Unit Name */}
                    <td className="py-3 px-4 font-bold text-slate-900">
                      <div className="flex items-center gap-2">
                        <span className="text-slate-400 font-mono text-[11px]">
                          {String(idx + 1).padStart(2, '0')}.
                        </span>
                        <div>
                          <span className="font-bold text-slate-900 block">{unit.name}</span>
                          <span className="text-[11px] text-slate-400 truncate block max-w-xs">{unit.address}</span>
                        </div>
                      </div>
                    </td>

                    {/* Region */}
                    <td className="py-3 px-4 text-slate-600 font-medium">
                      <span className="text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                        {unit.region}
                      </span>
                    </td>

                    {/* Ophthalmologist */}
                    <td className="py-3 px-4">
                      {oftShift ? (
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-1.5 font-bold text-slate-900">
                            <Stethoscope className="w-3.5 h-3.5 text-[#533082]" />
                            <span className={oftShift.status === 'ausente' ? 'text-rose-700 line-through' : ''}>
                              {oftShift.professionalName}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-500 font-mono flex items-center gap-2">
                            <span>{oftShift.crmCroo}</span>
                            <span>·</span>
                            <span className="font-semibold text-slate-700 tabular-nums">{formatCurrency(oftShift.dailyRate)}</span>
                          </div>
                          {oftShift.status === 'ausente' && (
                            <span className="inline-block text-[10px] font-bold text-rose-700 bg-rose-100 px-1.5 py-0.2 rounded">
                              FALTA COMUNICADA
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-slate-400 italic text-[11px]">— Sem Oftalmo</span>
                      )}
                    </td>

                    {/* Optometrist */}
                    <td className="py-3 px-4">
                      {optShift ? (
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-1.5 font-bold text-slate-900">
                            <Eye className="w-3.5 h-3.5 text-emerald-600" />
                            <span className={optShift.status === 'ausente' ? 'text-rose-700 line-through' : ''}>
                              {optShift.professionalName}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-500 font-mono flex items-center gap-2">
                            <span>{optShift.crmCroo}</span>
                            <span>·</span>
                            <span className="font-semibold text-slate-700 tabular-nums">{formatCurrency(optShift.dailyRate)}</span>
                          </div>
                          {optShift.status === 'ausente' && (
                            <span className="inline-block text-[10px] font-bold text-rose-700 bg-rose-100 px-1.5 py-0.2 rounded">
                              FALTA COMUNICADA
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-slate-400 italic text-[11px]">— Sem Opto</span>
                      )}
                    </td>

                    {/* Total Attendances */}
                    <td className="py-3 px-4 text-center font-bold text-slate-800 tabular-nums">
                      {totalAttendances > 0 ? (
                        <span className="bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded font-bold">
                          {totalAttendances} pac.
                        </span>
                      ) : (
                        <span className="text-slate-400">-</span>
                      )}
                    </td>

                    {/* Total Daily Rate */}
                    <td className="py-3 px-4 text-right font-bold text-slate-900 tabular-nums">
                      {totalCost > 0 ? formatCurrency(totalCost) : '-'}
                    </td>

                    {/* Status Badge */}
                    <td className="py-3 px-4 text-center">
                      {hasAbsence ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-700 bg-rose-100 px-2 py-0.5 rounded-full border border-rose-200">
                          <AlertTriangle className="w-3 h-3" /> Falta
                        </span>
                      ) : hasVacant ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full border border-amber-200">
                          <AlertTriangle className="w-3 h-3" /> Vago
                        </span>
                      ) : row.hasBoth ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-full border border-indigo-200">
                          <CheckCircle className="w-3 h-3 text-indigo-600" /> Oftalmo + Opto
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                          <CheckCircle className="w-3 h-3 text-emerald-600" /> Coberto
                        </span>
                      )}
                    </td>

                    {/* Actions */}
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => setModalUnit(unit)}
                          className="px-2.5 py-1 text-xs font-semibold text-[#533082] bg-purple-50 hover:bg-purple-100 rounded-md transition-colors"
                        >
                          Gerenciar Dia
                        </button>
                        <button
                          onClick={() => onSelectUnitCalendar(unit.id)}
                          className="p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-md"
                          title="Abrir Calendário Mensal desta Clínica"
                        >
                          <ArrowUpRight className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal for Day Shifts */}
      {modalUnit && (
        <DayShiftModal
          isOpen={true}
          onClose={() => setModalUnit(null)}
          date={selectedDate}
          unit={modalUnit}
          shifts={shifts.filter(s => s.unitId === modalUnit.id && s.date === selectedDate)}
          professionals={professionals}
          isAdminMode={isAdminMode}
          isAuthorizedAdmin={isAdminMode}
          currentUserRole="admin"
          onSaveShift={onSaveShift}
          onDeleteShift={onDeleteShift}
          onAssignCoverage={onAssignCoverage}
          holidays={holidays}
        />
      )}
    </div>
  );
};
