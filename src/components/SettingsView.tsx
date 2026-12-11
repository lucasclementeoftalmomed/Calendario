import React, { useState } from 'react';
import { 
  Settings, 
  DollarSign, 
  Clock, 
  Calendar, 
  Plus, 
  Trash2, 
  Check, 
  ShieldCheck, 
  AlertCircle,
  Stethoscope,
  Eye,
  Info
} from 'lucide-react';
import { ClinicHoliday, SystemConfig } from '../types';
import { StorageService } from '../services/storage';

interface SettingsViewProps {
  currentUserEmail: string;
  isAuthorizedAdmin: boolean;
  holidays: ClinicHoliday[];
  onAddHoliday: (date: string, name: string) => void;
  onRemoveHoliday: (id: string) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  currentUserEmail,
  isAuthorizedAdmin,
  holidays,
  onAddHoliday,
  onRemoveHoliday,
}) => {
  const [config, setConfig] = useState<SystemConfig>(() => StorageService.getConfig());
  const [oftalmoRate, setOftalmoRate] = useState<number>(config.defaultDailyRateOftalmo);
  const [optoRate, setOptoRate] = useState<number>(config.defaultDailyRateOpto);
  const [workdayHours, setWorkdayHours] = useState<string>(config.operatingHoursWorkdays);
  const [satHours, setSatHours] = useState<string>(config.operatingHoursSaturday);
  const [savedSuccess, setSavedSuccess] = useState(false);

  // New holiday form
  const [newHolidayDate, setNewHolidayDate] = useState('');
  const [newHolidayName, setNewHolidayName] = useState('');

  const handleSaveConfig = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthorizedAdmin) return;

    const updated = StorageService.saveConfig({
      defaultDailyRateOftalmo: Number(oftalmoRate) || 1300,
      defaultDailyRateOpto: Number(optoRate) || 450,
      operatingHoursWorkdays: workdayHours,
      operatingHoursSaturday: satHours,
    });
    setConfig(updated);

    StorageService.addAuditLog({
      authorEmail: currentUserEmail,
      authorName: currentUserEmail === 'lucas.clemente@clinicaoftalmomed.com.br' ? 'Lucas Clemente' : 'Administrador',
      operationType: 'update_config',
      description: `Atualizou configurações gerais do sistema: Oftalmo R$ ${oftalmoRate}, Opto R$ ${optoRate}, Horários: ${workdayHours} (Seg-Sex) e ${satHours} (Sáb)`
    });

    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  const handleCreateHoliday = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newHolidayDate || !newHolidayName.trim()) return;

    onAddHoliday(newHolidayDate, newHolidayName.trim());
    setNewHolidayDate('');
    setNewHolidayName('');
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-[#533082] bg-purple-100 px-2.5 py-0.5 rounded-full">
              Parâmetros Operacionais
            </span>
            <span className="text-xs font-semibold text-slate-500">
              Sistema OftalmoMed
            </span>
          </div>
          <h2 className="text-2xl font-black text-slate-900 mt-1.5 tracking-tight">
            Configurações do Sistema e Feriados
          </h2>
          <p className="text-xs text-slate-500 mt-1 max-w-2xl leading-relaxed">
            Definições gerais de valores padrão de diárias (Optometristas R$ 450,00 e Oftalmologistas R$ 1.300,00), horários de funcionamento oficial e cadastro de feriados sem atendimento.
          </p>
        </div>
      </div>

      {savedSuccess && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl text-emerald-900 flex items-center gap-3 text-xs font-bold animate-in fade-in">
          <Check className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>Configurações salvas com sucesso no banco de dados do sistema!</span>
        </div>
      )}

      {/* Grid: Diárias Padrão & Horários de Funcionamento */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Card 1: Valores Padrão das Diárias */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs flex flex-col justify-between">
          <form onSubmit={handleSaveConfig} className="space-y-5">
            <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
              <DollarSign className="w-5 h-5 text-[#533082]" />
              <h3 className="text-sm font-bold text-slate-900">
                Valores Padrão de Diárias (Administrador)
              </h3>
            </div>

            <div className="p-3 bg-purple-50 rounded-xl border border-purple-100 text-purple-900 text-xs flex items-start gap-2">
              <Info className="w-4 h-4 text-[#533082] shrink-0 mt-0.5" />
              <p>
                Estes valores são pré-carregados ao cadastrar novos prestadores ou ao escalá-los no calendário. Você pode ajustar manualmente qualquer plantão individual quando necessário.
              </p>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1 flex items-center gap-1.5">
                  <Stethoscope className="w-4 h-4 text-[#533082]" />
                  <span>Diária Padrão do Médico Oftalmologista (R$)</span>
                </label>
                <input
                  type="number"
                  step="50"
                  min="0"
                  value={oftalmoRate}
                  onChange={(e) => setOftalmoRate(Number(e.target.value))}
                  className="w-full p-2.5 text-base font-bold border border-slate-300 rounded-xl bg-slate-50 focus:bg-white focus:ring-2 focus:ring-[#533082]"
                />
                <p className="text-[10px] text-slate-400 mt-1">Valor oficial: R$ 1.300,00</p>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1 flex items-center gap-1.5">
                  <Eye className="w-4 h-4 text-emerald-600" />
                  <span>Diária Padrão do Optometrista (R$)</span>
                </label>
                <input
                  type="number"
                  step="50"
                  min="0"
                  value={optoRate}
                  onChange={(e) => setOptoRate(Number(e.target.value))}
                  className="w-full p-2.5 text-base font-bold border border-slate-300 rounded-xl bg-slate-50 focus:bg-white focus:ring-2 focus:ring-[#533082]"
                />
                <p className="text-[10px] text-slate-400 mt-1">Valor oficial: R$ 450,00</p>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100">
              <button
                type="submit"
                className="w-full py-2.5 bg-[#533082] hover:bg-[#43236b] text-white rounded-xl text-xs font-bold transition-colors shadow-xs flex items-center justify-center gap-1.5"
              >
                <Check className="w-4 h-4 text-[#88C874]" />
                <span>Salvar Valores de Diária</span>
              </button>
            </div>
          </form>
        </div>

        {/* Card 2: Horários de Atendimento Oficial */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs flex flex-col justify-between">
          <form onSubmit={handleSaveConfig} className="space-y-5">
            <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
              <Clock className="w-5 h-5 text-emerald-700" />
              <h3 className="text-sm font-bold text-slate-900">
                Horários de Atendimento das Unidades
              </h3>
            </div>

            <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-100 text-emerald-950 text-xs flex items-start gap-2">
              <Info className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
              <p>
                Estes horários são automaticamente anexados à mensagem de confirmação via WhatsApp enviada ao médico pela recepção.
              </p>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Segunda a Sexta-feira:
                </label>
                <input
                  type="text"
                  value={workdayHours}
                  onChange={(e) => setWorkdayHours(e.target.value)}
                  placeholder="09h às 17h30"
                  className="w-full p-2.5 font-bold border border-slate-300 rounded-xl bg-slate-50 focus:bg-white focus:ring-2 focus:ring-[#533082]"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Sábado:
                </label>
                <input
                  type="text"
                  value={satHours}
                  onChange={(e) => setSatHours(e.target.value)}
                  placeholder="09h às 16h00"
                  className="w-full p-2.5 font-bold border border-slate-300 rounded-xl bg-slate-50 focus:bg-white focus:ring-2 focus:ring-[#533082]"
                />
              </div>

              <div className="p-2.5 bg-slate-100 rounded-xl text-slate-600 text-[11px]">
                <strong>Domingos:</strong> Unidades fechadas (exibição reduzida no calendário oficial).
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100">
              <button
                type="submit"
                className="w-full py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold transition-colors shadow-xs flex items-center justify-center gap-1.5"
              >
                <Check className="w-4 h-4" />
                <span>Salvar Horários Oficiais</span>
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Seção de Feriados Oficiais (Não irá abrir - Cor Roxa) */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2">
              <Calendar className="w-5 h-5 text-purple-700" />
              <h3 className="text-base font-bold text-slate-900">
                Feriados Cadastrados (Não Haverá Atendimento)
              </h3>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Dias marcados como feriado aparecem com badge e destaque em roxo no calendário, impedindo conflitos de escala.
            </p>
          </div>
        </div>

        {/* Form para adicionar novo feriado */}
        {isAuthorizedAdmin && (
          <form onSubmit={handleCreateHoliday} className="mt-4 p-4 bg-purple-50/60 rounded-xl border border-purple-100 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="sm:w-44">
              <label className="block text-[10px] font-bold text-purple-900 uppercase mb-1">Data:</label>
              <input
                type="date"
                required
                value={newHolidayDate}
                onChange={(e) => setNewHolidayDate(e.target.value)}
                className="w-full p-2 text-xs border border-purple-200 rounded-lg bg-white font-mono"
              />
            </div>

            <div className="flex-1">
              <label className="block text-[10px] font-bold text-purple-900 uppercase mb-1">Nome do Feriado / Ocasião:</label>
              <input
                type="text"
                required
                placeholder="Ex: Aniversário de São Paulo, Finados, etc."
                value={newHolidayName}
                onChange={(e) => setNewHolidayName(e.target.value)}
                className="w-full p-2 text-xs border border-purple-200 rounded-lg bg-white"
              />
            </div>

            <div className="sm:self-end">
              <button
                type="submit"
                className="w-full sm:w-auto px-4 py-2 bg-[#533082] hover:bg-[#43236b] text-white rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 shadow-2xs"
              >
                <Plus className="w-4 h-4 text-[#88C874]" />
                <span>Adicionar Feriado</span>
              </button>
            </div>
          </form>
        )}

        {/* Lista de Feriados */}
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {holidays.map(hol => {
            const [y, m, d] = hol.date.split('-');
            return (
              <div
                key={hol.id}
                className="p-3 rounded-xl border border-purple-200 bg-purple-50/40 flex items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-xs font-black bg-[#533082] text-white px-2 py-1 rounded">
                    {d}/{m}
                  </span>
                  <div>
                    <span className="text-xs font-bold text-purple-950 block">
                      {hol.name}
                    </span>
                    <span className="text-[10px] text-purple-600">Não irá abrir</span>
                  </div>
                </div>

                {isAuthorizedAdmin && (
                  <button
                    onClick={() => onRemoveHoliday(hol.id)}
                    className="p-1.5 text-purple-300 hover:text-rose-600 rounded-lg transition-colors"
                    title="Remover feriado"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
