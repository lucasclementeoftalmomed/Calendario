import React, { useState } from 'react';
import { X, Calendar, Plus, Trash2, Building2, Sparkles, Check } from 'lucide-react';
import { ClinicHoliday, Unit } from '../types';
import { formatDateBR } from '../utils/formatters';

interface HolidayManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  holidays: ClinicHoliday[];
  selectedUnit: Unit;
  onSaveHoliday: (holiday: ClinicHoliday) => void;
  onDeleteHoliday: (id: string) => void;
}

export const HolidayManagerModal: React.FC<HolidayManagerModalProps> = ({
  isOpen,
  onClose,
  holidays,
  selectedUnit,
  onSaveHoliday,
  onDeleteHoliday,
}) => {
  const [newDate, setNewDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [newName, setNewName] = useState('');
  const [scope, setScope] = useState<'all' | 'unit'>('all');
  const [successMsg, setSuccessMsg] = useState(false);

  if (!isOpen) return null;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDate || !newName.trim()) return;

    const newHol: ClinicHoliday = {
      id: `hol-${Date.now()}`,
      date: newDate,
      name: newName.trim(),
      unitId: scope === 'unit' ? selectedUnit.id : undefined,
    };

    onSaveHoliday(newHol);
    setNewName('');
    setSuccessMsg(true);
    setTimeout(() => setSuccessMsg(false), 2500);
  };

  // Sort holidays by date
  const sortedHolidays = [...holidays].sort((a, b) => a.date.localeCompare(b.date));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl border border-purple-200 max-w-lg w-full max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="p-4 sm:p-5 bg-[#533082] text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center text-lg">
              🟣
            </div>
            <div>
              <h3 className="font-extrabold text-base text-white flex items-center gap-2">
                Gerenciar Feriados
                <span className="text-[10px] bg-[#88C874] text-slate-900 font-bold px-2 py-0.5 rounded-full">
                  Não Irá Abrir
                </span>
              </h3>
              <p className="text-xs text-purple-200 mt-0.5">
                Dias de feriado aparecem na cor roxa e indicam unidade fechada
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-white/70 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 sm:p-5 space-y-5 overflow-y-auto flex-1 text-slate-900">
          {/* Add Holiday Form */}
          <form onSubmit={handleAdd} className="p-4 bg-purple-50/70 rounded-2xl border border-purple-200 space-y-3">
            <span className="text-xs font-bold text-[#533082] flex items-center gap-1.5 uppercase tracking-wider">
              <Plus className="w-4 h-4" />
              Adicionar Novo Feriado
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Data do Feriado
                </label>
                <input
                  type="date"
                  value={newDate}
                  onChange={(e) => setNewDate(e.target.value)}
                  className="w-full text-xs p-2 border border-slate-300 rounded-xl bg-white font-medium focus:ring-2 focus:ring-[#533082] focus:outline-hidden"
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Nome do Feriado
                </label>
                <input
                  type="text"
                  placeholder="Ex: Feriado Municipal, Carnaval"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full text-xs p-2 border border-slate-300 rounded-xl bg-white font-medium focus:ring-2 focus:ring-[#533082] focus:outline-hidden"
                  required
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1">
              <div className="flex items-center gap-2">
                <label className="text-[11px] text-slate-600 font-medium flex items-center gap-1 cursor-pointer">
                  <input
                    type="radio"
                    name="scope"
                    checked={scope === 'all'}
                    onChange={() => setScope('all')}
                    className="text-[#533082] focus:ring-[#533082]"
                  />
                  <span>Todas as 29 Unidades</span>
                </label>

                <label className="text-[11px] text-slate-600 font-medium flex items-center gap-1 cursor-pointer">
                  <input
                    type="radio"
                    name="scope"
                    checked={scope === 'unit'}
                    onChange={() => setScope('unit')}
                    className="text-[#533082] focus:ring-[#533082]"
                  />
                  <span>Apenas {selectedUnit.name}</span>
                </label>
              </div>

              <button
                type="submit"
                className="px-3.5 py-2 bg-[#533082] hover:bg-[#43236b] text-white rounded-xl text-xs font-bold shadow-xs flex items-center justify-center gap-1.5 transition-colors shrink-0"
              >
                <Plus className="w-3.5 h-3.5 text-[#88C874]" />
                <span>Cadastrar Feriado</span>
              </button>
            </div>

            {successMsg && (
              <div className="p-2 bg-emerald-100 border border-emerald-300 rounded-lg text-xs font-bold text-emerald-900 flex items-center gap-1.5 animate-in fade-in">
                <Check className="w-3.5 h-3.5 text-emerald-700" />
                <span>Feriado cadastrado com sucesso!</span>
              </div>
            )}
          </form>

          {/* Holiday List */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Feriados Cadastrados ({sortedHolidays.length})
              </span>
              <span className="text-[11px] text-slate-400">
                Cor Roxa · Clínica Fechada
              </span>
            </div>

            <div className="space-y-1.5 max-h-[300px] overflow-y-auto pr-1">
              {sortedHolidays.map((hol) => {
                const isForCurrentUnitOnly = Boolean(hol.unitId);

                return (
                  <div
                    key={hol.id}
                    className="p-2.5 rounded-xl border border-purple-200 bg-purple-50/50 hover:bg-purple-50 transition-colors flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="text-base shrink-0">🟣</span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-xs font-bold text-slate-900 truncate">
                            {hol.name}
                          </span>
                          <span className="text-[10px] font-bold text-purple-900 bg-purple-200/80 px-1.5 py-0.2 rounded tabular-nums">
                            {formatDateBR(hol.date)}
                          </span>
                        </div>
                        <span className="text-[10px] text-slate-500 block truncate">
                          {isForCurrentUnitOnly ? `Exclusivo: ${selectedUnit.name}` : 'Aplica para todas as 29 clínicas'} · Não irá abrir
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onDeleteHoliday(hol.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors shrink-0"
                      title="Excluir este feriado"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-3 bg-slate-50 border-t border-slate-200 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-colors"
          >
            Concluir
          </button>
        </div>
      </div>
    </div>
  );
};
