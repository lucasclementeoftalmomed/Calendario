import React, { useState } from 'react';
import { X, Calendar, Sparkles, Check, Stethoscope, Eye, ChevronDown } from 'lucide-react';
import { DayShift, Professional, RoleType, ShiftPeriod, Unit } from '../types';
import { CLINIC_UNITS } from '../data/units';
import { MONTH_NAMES, WEEKDAY_SHORT, formatCurrency } from '../utils/formatters';

interface BulkSchedulerModalProps {
  isOpen: boolean;
  onClose: () => void;
  units: Unit[];
  professionals: Professional[];
  defaultUnitId: string;
  onBulkSchedule: (shifts: DayShift[]) => void;
}

export const BulkSchedulerModal: React.FC<BulkSchedulerModalProps> = ({
  isOpen,
  onClose,
  units,
  professionals,
  defaultUnitId,
  onBulkSchedule,
}) => {
  const safeUnits = units && units.length > 0 ? units : CLINIC_UNITS;
  const [targetUnitId, setTargetUnitId] = useState(defaultUnitId);
  const [role, setRole] = useState<RoleType>('oftalmologista');
  const [selectedProfId, setSelectedProfId] = useState('');
  const [period, setPeriod] = useState<ShiftPeriod>('integral');
  const [dailyRate, setDailyRate] = useState<number>(1350);
  const [targetMonth, setTargetMonth] = useState<number>(10); // Outubro
  const [targetYear, setTargetYear] = useState<number>(2026);
  // Weekday selection: 1 (Seg) to 6 (Sáb)
  const [selectedWeekdays, setSelectedWeekdays] = useState<number[]>([1, 3, 5]); // Seg, Qua, Sex default

  if (!isOpen) return null;

  const currentUnit = safeUnits.find(u => u.id === targetUnitId) || safeUnits[0] || CLINIC_UNITS[0];

  const handleRoleChange = (newRole: RoleType) => {
    setRole(newRole);
    const matching = professionals.filter(p => p.role === newRole);
    if (matching.length > 0) {
      setSelectedProfId(matching[0].id);
      setDailyRate(matching[0].defaultRate || (newRole === 'oftalmologista' ? currentUnit.defaultDailyRateOftalmo : currentUnit.defaultDailyRateOpto));
    } else {
      setSelectedProfId('');
      setDailyRate(newRole === 'oftalmologista' ? currentUnit.defaultDailyRateOftalmo : currentUnit.defaultDailyRateOpto);
    }
  };

  const toggleWeekday = (dayIdx: number) => {
    if (selectedWeekdays.includes(dayIdx)) {
      setSelectedWeekdays(selectedWeekdays.filter(d => d !== dayIdx));
    } else {
      setSelectedWeekdays([...selectedWeekdays, dayIdx]);
    }
  };

  const handleGenerate = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedWeekdays.length === 0) {
      alert('Selecione ao menos um dia da semana para a recorrência.');
      return;
    }

    const prof = professionals.find(p => p.id === selectedProfId);
    if (!prof) {
      alert('Selecione um prestador cadastrado.');
      return;
    }

    // Generate dates for the selected month and weekdays
    const daysInMonth = new Date(targetYear, targetMonth, 0).getDate();
    const newShifts: DayShift[] = [];

    for (let day = 1; day <= daysInMonth; day++) {
      const dateObj = new Date(targetYear, targetMonth - 1, day);
      const dayOfWeek = dateObj.getDay();

      if (selectedWeekdays.includes(dayOfWeek)) {
        const dateStr = `${targetYear}-${String(targetMonth).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        newShifts.push({
          id: `bulk-${Date.now()}-${day}`,
          unitId: targetUnitId,
          date: dateStr,
          role,
          professionalId: prof.id,
          professionalName: prof.name,
          crmCroo: prof.crmCroo,
          period,
          status: 'escalado',
          dailyRate: Number(dailyRate) || 0,
          baseDailyRate: Number(dailyRate) || 0,
          productivityBonus: 0,
          hasProductivityBonus: true,
          attendancesCount: 0,
          paymentStatus: 'pendente',
          notes: 'Escala em lote programada automaticamente',
        });
      }
    }

    if (newShifts.length === 0) {
      alert('Nenhum dia correspondeu aos critérios selecionados.');
      return;
    }

    onBulkSchedule(newShifts);
    alert(`Sucesso! ${newShifts.length} plantões foram gerados na escala de ${currentUnit.name} para ${MONTH_NAMES[targetMonth - 1]}/${targetYear}.`);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-lg border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-amber-100 text-amber-800 rounded-lg">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Gerador de Escala em Lote (Recorrência)
              </h3>
              <p className="text-xs text-slate-500">
                Defina uma escala fixa semanal para o mês inteiro em 1 clique
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleGenerate} className="p-6 space-y-4 text-xs">
          {/* Target Unit */}
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Unidade da Clínica
            </label>
            <div className="relative">
              <select
                value={targetUnitId}
                onChange={(e) => {
                  setTargetUnitId(e.target.value);
                  const u = units.find(x => x.id === e.target.value);
                  if (u) {
                    setDailyRate(role === 'oftalmologista' ? u.defaultDailyRateOftalmo : u.defaultDailyRateOpto);
                  }
                }}
                className="w-full appearance-none p-2.5 pr-10 border border-slate-300 rounded-lg bg-white font-medium cursor-pointer"
              >
                {units.map(u => (
                  <option key={u.id} value={u.id}>{u.name} ({u.region})</option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-3 pointer-events-none" />
            </div>
          </div>

          {/* Month and Year */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Mês Alvo
              </label>
              <div className="relative">
                <select
                  value={targetMonth}
                  onChange={(e) => setTargetMonth(Number(e.target.value))}
                  className="w-full appearance-none p-2.5 pr-8 border border-slate-300 rounded-lg bg-white cursor-pointer"
                >
                  {MONTH_NAMES.map((name, idx) => (
                    <option key={name} value={idx + 1}>{name}</option>
                  ))}
                </select>
                <ChevronDown className="w-4 h-4 text-slate-400 absolute right-2.5 top-3 pointer-events-none" />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Ano
              </label>
              <div className="relative">
                <select
                  value={targetYear}
                  onChange={(e) => setTargetYear(Number(e.target.value))}
                  className="w-full appearance-none p-2.5 pr-8 border border-slate-300 rounded-lg bg-white cursor-pointer"
                >
                  <option value={2026}>2026</option>
                  <option value={2027}>2027</option>
                </select>
                <ChevronDown className="w-4 h-4 text-slate-400 absolute right-2.5 top-3 pointer-events-none" />
              </div>
            </div>
          </div>

          {/* Specialty Selector */}
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Especialidade
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleRoleChange('oftalmologista')}
                className={`py-2 px-3 rounded-lg font-semibold flex items-center justify-center gap-2 border transition-all ${
                  role === 'oftalmologista'
                    ? 'bg-sky-600 text-white border-sky-600'
                    : 'bg-white text-slate-700 border-slate-200'
                }`}
              >
                <Stethoscope className="w-3.5 h-3.5" />
                Oftalmologista
              </button>

              <button
                type="button"
                onClick={() => handleRoleChange('optometrista')}
                className={`py-2 px-3 rounded-lg font-semibold flex items-center justify-center gap-2 border transition-all ${
                  role === 'optometrista'
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-white text-slate-700 border-slate-200'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                Optometrista
              </button>
            </div>
          </div>

          {/* Professional and Daily Rate */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Prestador Titular
              </label>
              <select
                required
                value={selectedProfId}
                onChange={(e) => {
                  setSelectedProfId(e.target.value);
                  const p = professionals.find(x => x.id === e.target.value);
                  if (p) setDailyRate(p.defaultRate);
                }}
                className="w-full p-2.5 border border-slate-300 rounded-lg bg-white font-medium"
              >
                <option value="">Selecione o prestador...</option>
                {professionals
                  .filter(p => p.role === role)
                  .map(p => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.crmCroo})
                    </option>
                  ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Valor da Diária (R$)
              </label>
              <input
                type="number"
                step="50"
                min="0"
                required
                value={dailyRate}
                onChange={(e) => setDailyRate(Number(e.target.value))}
                className="w-full p-2.5 border border-slate-300 rounded-lg bg-white tabular-nums"
              />
            </div>
          </div>

          {/* Weekdays Selector */}
          <div>
            <label className="block font-semibold text-slate-700 mb-1.5">
              Dias da Semana de Recorrência
            </label>
            <div className="grid grid-cols-6 gap-1.5">
              {[
                { idx: 1, label: 'Segunda' },
                { idx: 2, label: 'Terça' },
                { idx: 3, label: 'Quarta' },
                { idx: 4, label: 'Quinta' },
                { idx: 5, label: 'Sexta' },
                { idx: 6, label: 'Sábado' },
              ].map(day => {
                const isSelected = selectedWeekdays.includes(day.idx);
                return (
                  <button
                    key={day.idx}
                    type="button"
                    onClick={() => toggleWeekday(day.idx)}
                    className={`py-2 px-1 text-center font-bold rounded-lg border transition-all ${
                      isSelected
                        ? 'bg-slate-900 text-white border-slate-900 shadow-2xs'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {day.label.slice(0, 3)}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Shift period */}
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Período do Plantão
            </label>
            <select
              value={period}
              onChange={(e) => setPeriod(e.target.value as ShiftPeriod)}
              className="w-full p-2.5 border border-slate-300 rounded-lg bg-white text-xs sm:text-sm font-medium"
            >
              <option value="integral">Integral: 09h às 17h30 (2 períodos com 30 min de pausa de almoço)</option>
              <option value="manha">1º Período: 09h às 13h (Manhã)</option>
              <option value="tarde">2º Período: 13h30 às 17h30 (Tarde)</option>
            </select>
            <div className="mt-1.5 p-2 bg-slate-50 border border-slate-200 rounded-lg text-[11px] text-slate-600 flex items-center gap-1.5">
              <span>⏰</span>
              <span><strong>Horário Oficial:</strong> 09h00 às 17h30 (dois períodos de atendimento com 30 min de pausa para almoço das 13h00 às 13h30).</span>
            </div>
          </div>

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-slate-600 hover:text-slate-800"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 bg-sky-600 hover:bg-sky-700 text-white rounded-lg font-bold shadow-xs transition-colors"
            >
              Gerar Escala do Mês
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
