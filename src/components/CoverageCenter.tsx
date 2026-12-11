import React, { useState, useMemo } from 'react';
import { 
  AlertTriangle, 
  Send, 
  Copy, 
  Check, 
  UserPlus, 
  MapPin, 
  Calendar, 
  Clock, 
  Stethoscope, 
  Eye, 
  PhoneCall, 
  MessageSquare,
  ShieldAlert,
  ArrowRight,
  X,
  Plus
} from 'lucide-react';
import { DayShift, Professional, Unit } from '../types';
import { formatCurrency, formatDateBR, getDayOfWeekName } from '../utils/formatters';

interface CoverageCenterProps {
  shifts: DayShift[];
  units: Unit[];
  professionals: Professional[];
  onAssignCoverage: (shiftId: string, professional: Professional, rate?: number) => void;
  onSaveShift: (shift: DayShift) => void;
  onOpenUnitCalendar: (unitId: string, date: string) => void;
}

export const CoverageCenter: React.FC<CoverageCenterProps> = ({
  shifts,
  units,
  professionals,
  onAssignCoverage,
  onSaveShift,
  onOpenUnitCalendar,
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [filterTime, setFilterTime] = useState<'all' | 'urgent' | 'week'>('all');
  const [filterRole, setFilterRole] = useState<'all' | 'oftalmologista' | 'optometrista'>('all');
  
  // Assignment modal / state
  const [assigningShiftId, setAssigningShiftId] = useState<string | null>(null);
  const [selectedProfId, setSelectedProfId] = useState('');
  const [overrideRate, setOverrideRate] = useState<number>(0);

  // New Coverage Request Modal state
  const [isNewRequestModalOpen, setIsNewRequestModalOpen] = useState(false);
  const [reqUnitId, setReqUnitId] = useState(units[0]?.id || 'campo-limpo');
  const [reqDate, setReqDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [reqRole, setReqRole] = useState<'oftalmologista' | 'optometrista'>('oftalmologista');
  const [reqProfId, setReqProfId] = useState('');
  const [reqReason, setReqReason] = useState('Médico comunicou ausência urgente');

  // All shifts with absence or vacant status
  const alertShifts = useMemo(() => {
    return shifts.filter(s => s.status === 'ausente' || s.status === 'sem_prestador');
  }, [shifts]);

  // Enriched shifts with unit info
  const enrichedAlertShifts = useMemo(() => {
    return alertShifts.map(s => {
      const unit = units.find(u => u.id === s.unitId) || ({
        id: s.unitId,
        name: s.unitId,
        address: 'Endereço da Unidade',
        region: 'Zona Sul',
        defaultDailyRateOftalmo: 1300,
        defaultDailyRateOpto: 450,
        active: true,
      } as Unit);
      return { shift: s, unit };
    }).sort((a, b) => a.shift.date.localeCompare(b.shift.date));
  }, [alertShifts, units]);

  // Filtered alert list
  const filteredAlerts = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    const tomorrowDate = new Date();
    tomorrowDate.setDate(tomorrowDate.getDate() + 1);
    const tomorrow = tomorrowDate.toISOString().slice(0, 10);

    const nextWeekDate = new Date();
    nextWeekDate.setDate(nextWeekDate.getDate() + 7);
    const nextWeek = nextWeekDate.toISOString().slice(0, 10);

    return enrichedAlertShifts.filter(({ shift }) => {
      if (filterRole !== 'all' && shift.role !== filterRole) return false;

      if (filterTime === 'urgent') {
        // Today or tomorrow
        return shift.date === today || shift.date === tomorrow;
      }
      if (filterTime === 'week') {
        return shift.date >= today && shift.date <= nextWeek;
      }
      return true;
    });
  }, [enrichedAlertShifts, filterTime, filterRole]);

  // Find available professionals who are NOT already scheduled anywhere on the same date
  const getAvailableProfessionals = (date: string, role: string) => {
    const scheduledOnDate = new Set(
      shifts
        .filter(s => s.date === date && s.status !== 'ausente' && s.professionalId)
        .map(s => s.professionalId)
    );

    return professionals.filter(p => p.role === role && !scheduledOnDate.has(p.id));
  };

  const handleCopyBroadcast = (shift: DayShift, unit: Unit) => {
    const roleTitle = shift.role === 'oftalmologista' ? 'OFTALMOLOGISTA' : 'OPTOMETRISTA';
    const msg = `🚨 *URGENTE - VAGA DE COBERTURA CLÍNICA OFTALMOMED*\n\n` +
      `📍 *Unidade:* ${unit.name} (${unit.region})\n` +
      `📅 *Data:* ${formatDateBR(shift.date)} - ${getDayOfWeekName(shift.date)}\n` +
      `🩺 *Especialidade:* ${roleTitle}\n` +
      `⏰ *Horário:* ${shift.period === 'integral' ? 'Integral: 09h às 17h30 (2 períodos c/ pausa de 30 min de almoço: 13h às 13h30)' : shift.period === 'manha' ? '1º Período: 09h às 13h' : '2º Período: 13h30 às 17h30'}\n` +
      `💰 *Valor da Diária:* ${formatCurrency(shift.dailyRate)}\n` +
      `🏥 *Endereço:* ${unit.address}\n\n` +
      `👉 Por favor confirmar disponibilidade com a Coordenação Médica imediatamente!`;

    navigator.clipboard.writeText(msg);
    setCopiedId(shift.id);
    setTimeout(() => setCopiedId(null), 2500);
  };

  const handleWhatsAppWebLink = (shift: DayShift, unit: Unit) => {
    const roleTitle = shift.role === 'oftalmologista' ? 'OFTALMOLOGISTA' : 'OPTOMETRISTA';
    const msg = `🚨 *URGENTE - VAGA DE COBERTURA OFTALMOMED*\n\n` +
      `📍 *Unidade:* ${unit.name}\n` +
      `📅 *Data:* ${formatDateBR(shift.date)} (${getDayOfWeekName(shift.date)})\n` +
      `🩺 *Especialidade:* ${roleTitle}\n` +
      `💰 *Diária:* ${formatCurrency(shift.dailyRate)}\n` +
      `Interessados enviar CRM/CROO.`;
    
    const url = `https://api.whatsapp.com/send?text=${encodeURIComponent(msg)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleConfirmAssignment = (shiftId: string) => {
    const prof = professionals.find(p => p.id === selectedProfId);
    if (prof) {
      onAssignCoverage(shiftId, prof, overrideRate > 0 ? overrideRate : undefined);
      setAssigningShiftId(null);
      setSelectedProfId('');
    }
  };

  const handleCreateCoverageRequest = (e: React.FormEvent) => {
    e.preventDefault();
    const unit = units.find(u => u.id === reqUnitId) || units[0];
    const prof = professionals.find(p => p.id === reqProfId);
    const profName = prof ? prof.name : 'Médico Não Informado';
    const crmCroo = prof ? prof.crmCroo : (reqRole === 'oftalmologista' ? 'CRM a confirmar' : 'CROO a confirmar');
    const rate = reqRole === 'oftalmologista' ? unit.defaultDailyRateOftalmo : unit.defaultDailyRateOpto;

    const newShift: DayShift = {
      id: `cov-req-${Date.now()}`,
      unitId: reqUnitId,
      date: reqDate,
      role: reqRole,
      professionalId: prof ? prof.id : '',
      professionalName: profName,
      crmCroo,
      period: 'integral',
      status: 'ausente',
      dailyRate: rate,
      baseDailyRate: rate,
      productivityBonus: 0,
      attendancesCount: 0,
      paymentStatus: 'pendente',
      receptionConfirmed: false,
      absenceReason: reqReason.trim() || 'Falta comunicada pelo prestador',
      coverageRequestedAt: new Date().toISOString(),
    };

    onSaveShift(newShift);
    setIsNewRequestModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Alert Header Banner */}
      <div className="bg-rose-50 border border-rose-200 rounded-xl p-5 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="p-3 bg-rose-600 text-white rounded-xl shadow-xs shrink-0">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-rose-700 bg-rose-100 px-2 py-0.5 rounded">
                  Central de Escala & Substituições
                </span>
                <span className="text-xs font-semibold text-rose-800 tabular-nums">
                  {enrichedAlertShifts.length} Ausências / Vagas Registradas
                </span>
              </div>
              <h2 className="text-xl font-bold text-slate-900 mt-1">
                Quadro de Ausências & Notificação para Cobertura
              </h2>
              <p className="text-xs text-slate-600 mt-0.5 max-w-2xl">
                Monitore em tempo real as unidades com falta médica comunicada ou sem prestadores escalados.
                Dispare mensagens padronizadas nos grupos de WhatsApp e escale substitutos imediatamente.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start md:self-center">
            <button
              type="button"
              onClick={() => setIsNewRequestModalOpen(true)}
              className="px-3.5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold shadow-xs flex items-center gap-1.5 transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>Nova Solicitação</span>
            </button>
            <div className="px-4 py-2 bg-white border border-rose-200 rounded-lg text-center shadow-xs">
              <span className="text-[11px] font-semibold text-slate-500 uppercase block">Gaps Ativos</span>
              <span className="text-2xl font-bold text-rose-700 tabular-nums">
                {enrichedAlertShifts.length}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-3 rounded-xl border border-slate-200 shadow-xs">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-slate-700">Período:</span>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setFilterTime('all')}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                filterTime === 'all'
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Todos ({enrichedAlertShifts.length})
            </button>
            <button
              onClick={() => setFilterTime('urgent')}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                filterTime === 'urgent'
                  ? 'bg-rose-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Hoje & Amanhã (Urgente)
            </button>
            <button
              onClick={() => setFilterTime('week')}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                filterTime === 'week'
                  ? 'bg-amber-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Próximos 7 Dias
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-slate-700">Especialidade:</span>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setFilterRole('all')}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg ${
                filterRole === 'all' ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-700'
              }`}
            >
              Todas
            </button>
            <button
              onClick={() => setFilterRole('oftalmologista')}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg ${
                filterRole === 'oftalmologista' ? 'bg-sky-600 text-white' : 'bg-sky-50 text-sky-800'
              }`}
            >
              Oftalmologia
            </button>
            <button
              onClick={() => setFilterRole('optometrista')}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg ${
                filterRole === 'optometrista' ? 'bg-emerald-600 text-white' : 'bg-emerald-50 text-emerald-800'
              }`}
            >
              Optometria
            </button>
          </div>
        </div>
      </div>

      {/* List of Alert Cards */}
      <div className="space-y-4">
        {filteredAlerts.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
            <Check className="w-12 h-12 text-emerald-500 mx-auto mb-3" />
            <h3 className="text-base font-bold text-slate-800">
              Nenhuma ausência pendente de cobertura
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Todas as 29 unidades estão com a escala devidamente coberta para o filtro selecionado.
            </p>
          </div>
        ) : (
          filteredAlerts.map(({ shift, unit }) => {
            const isOft = shift.role === 'oftalmologista';
            const isToday = shift.date === new Date().toISOString().slice(0, 10);
            const isAssigning = assigningShiftId === shift.id;
            const availableProfs = getAvailableProfessionals(shift.date, shift.role);

            return (
              <div
                key={shift.id}
                className="bg-white rounded-xl border border-rose-200 p-5 shadow-xs transition-all hover:border-rose-300"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  {/* Left Column: Clinic & Date Info */}
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-1 text-xs font-bold rounded-md bg-rose-600 text-white flex items-center gap-1 shadow-2xs">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        {shift.status === 'ausente' ? 'Falta Informada' : 'Sem Prestador (Vago)'}
                      </span>

                      {isToday && (
                        <span className="px-2 py-0.5 text-xs font-bold rounded-md bg-amber-500 text-white animate-pulse">
                          ATENDIMENTO HOJE!
                        </span>
                      )}

                      <span className="text-xs font-semibold text-slate-600">
                        Região: <strong>{unit.region}</strong>
                      </span>
                    </div>

                    <div>
                      <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                        <span>{unit.name}</span>
                        <span className="text-xs font-normal text-slate-500">
                          ({unit.address})
                        </span>
                      </h3>

                      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 mt-1">
                        <span className="flex items-center gap-1 font-semibold text-slate-800">
                          <Calendar className="w-3.5 h-3.5 text-slate-400" />
                          {formatDateBR(shift.date)} ({getDayOfWeekName(shift.date)})
                        </span>

                        <span>·</span>

                        <span className="flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-slate-400" />
                          Turno: {shift.period === 'integral' ? 'Integral (09h às 17h30 · almoço 30m)' : shift.period === 'manha' ? '1º Período (09h às 13h)' : '2º Período (13h30 às 17h30)'}
                        </span>

                        <span>·</span>

                        <span className="flex items-center gap-1 font-bold text-slate-900">
                          Diária: {formatCurrency(shift.dailyRate)}
                        </span>
                      </div>
                    </div>

                    {/* Specialty required */}
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-semibold text-slate-500">Especialidade Necessária:</span>
                      <span className={`inline-flex items-center gap-1 font-bold px-2 py-0.5 rounded text-xs ${
                        isOft ? 'bg-sky-100 text-sky-800' : 'bg-emerald-100 text-emerald-800'
                      }`}>
                        {isOft ? <Stethoscope className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        {isOft ? 'Médico Oftalmologista' : 'Optometrista'}
                      </span>
                    </div>

                    {/* Stated absence reason */}
                    <div className="p-2.5 bg-rose-50/80 rounded-lg text-xs text-rose-900 border border-rose-100">
                      <strong>Motivo da Ausência:</strong> {shift.absenceReason || 'Prestador informou indisponibilidade. Vaga aberta para cobertura de plantão.'}
                    </div>
                  </div>

                  {/* Right Column: Fast Dispatch and Actions */}
                  <div className="flex flex-col sm:flex-row lg:flex-col gap-2 shrink-0 lg:min-w-[220px]">
                    <button
                      onClick={() => handleCopyBroadcast(shift, unit)}
                      className="w-full flex items-center justify-center gap-2 px-3.5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors"
                      title="Copiar mensagem pronta para colar no WhatsApp"
                    >
                      {copiedId === shift.id ? (
                        <>
                          <Check className="w-4 h-4 text-white" />
                          <span>Mensagem Copiada!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-4 h-4" />
                          <span>Copiar Texto WhatsApp</span>
                        </>
                      )}
                    </button>

                    <button
                      onClick={() => handleWhatsAppWebLink(shift, unit)}
                      className="w-full flex items-center justify-center gap-2 px-3.5 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 rounded-lg text-xs font-semibold transition-colors"
                    >
                      <MessageSquare className="w-4 h-4" />
                      <span>Abrir no WhatsApp Web</span>
                    </button>

                    <button
                      onClick={() => {
                        setAssigningShiftId(shift.id);
                        setOverrideRate(shift.dailyRate);
                      }}
                      className="w-full flex items-center justify-center gap-2 px-3.5 py-2.5 bg-sky-600 hover:bg-sky-700 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors"
                    >
                      <UserPlus className="w-4 h-4" />
                      <span>Escale Substituto Agora</span>
                    </button>

                    <button
                      onClick={() => onOpenUnitCalendar(unit.id, shift.date)}
                      className="w-full text-center text-xs text-slate-500 hover:text-slate-800 py-1"
                    >
                      Ver no Calendário da Unidade &rarr;
                    </button>
                  </div>
                </div>

                {/* Substituto Assignment Panel */}
                {isAssigning && (
                  <div className="mt-4 pt-4 border-t border-slate-200 bg-slate-50 p-4 rounded-xl space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                        <UserPlus className="w-4 h-4 text-sky-600" />
                        Designar Prestador para Cobertura em {unit.name} ({formatDateBR(shift.date)}):
                      </h4>
                      <button
                        onClick={() => setAssigningShiftId(null)}
                        className="text-xs text-slate-400 hover:text-slate-600"
                      >
                        Fechar
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="text-[11px] font-semibold text-slate-700 block mb-1">
                          Prestadores Disponíveis nesta Data (Sem choque de agenda):
                        </label>
                        <select
                          value={selectedProfId}
                          onChange={(e) => {
                            setSelectedProfId(e.target.value);
                            const p = professionals.find(x => x.id === e.target.value);
                            if (p && p.defaultRate) setOverrideRate(p.defaultRate);
                          }}
                          className="w-full text-xs p-2.5 border border-slate-300 rounded-lg bg-white"
                        >
                          <option value="">Selecione o prestador...</option>
                          {availableProfs.map(p => (
                            <option key={p.id} value={p.id}>
                              {p.name} ({p.crmCroo}) - Diária: {formatCurrency(p.defaultRate)}
                            </option>
                          ))}
                          {availableProfs.length === 0 && (
                            <option disabled>Nenhum prestador cadastrado livre nesta data</option>
                          )}
                        </select>
                      </div>

                      <div>
                        <label className="text-[11px] font-semibold text-slate-700 block mb-1">
                          Valor da Diária de Cobertura (R$):
                        </label>
                        <input
                          type="number"
                          step="50"
                          value={overrideRate || ''}
                          onChange={(e) => setOverrideRate(Number(e.target.value))}
                          placeholder="Valor acordado"
                          className="w-full text-xs p-2 border border-slate-300 rounded-lg bg-white tabular-nums"
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => setAssigningShiftId(null)}
                        className="px-3 py-1.5 text-xs text-slate-500 hover:text-slate-700"
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        disabled={!selectedProfId}
                        onClick={() => handleConfirmAssignment(shift.id)}
                        className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-lg text-xs font-semibold shadow-xs"
                      >
                        Confirmar Cobertura
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* New Coverage Request Modal */}
      {isNewRequestModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="px-5 py-4 bg-rose-600 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-white" />
                <h3 className="text-sm font-bold">Nova Solicitação de Cobertura</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsNewRequestModalOpen(false)}
                className="text-white/80 hover:text-white p-1 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateCoverageRequest} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Unidade Clínica (Total 29 Unidades):
                </label>
                <select
                  value={reqUnitId}
                  onChange={(e) => setReqUnitId(e.target.value)}
                  className="w-full text-xs p-2.5 border border-slate-300 rounded-lg bg-white"
                >
                  {units.map(u => (
                    <option key={u.id} value={u.id}>
                      {u.name} ({u.region}) - {u.address}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Data do Plantão:
                  </label>
                  <input
                    type="date"
                    value={reqDate}
                    onChange={(e) => setReqDate(e.target.value)}
                    className="w-full text-xs p-2 border border-slate-300 rounded-lg bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Especialidade:
                  </label>
                  <select
                    value={reqRole}
                    onChange={(e) => setReqRole(e.target.value as 'oftalmologista' | 'optometrista')}
                    className="w-full text-xs p-2 border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="oftalmologista">Oftalmologista</option>
                    <option value="optometrista">Optometrista</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Prestador Ausente (ou Selecione Não Informado/Vaga):
                </label>
                <select
                  value={reqProfId}
                  onChange={(e) => setReqProfId(e.target.value)}
                  className="w-full text-xs p-2.5 border border-slate-300 rounded-lg bg-white"
                >
                  <option value="">Vaga Aberta / Sem Prestador Definido</option>
                  {professionals
                    .filter(p => p.role === reqRole)
                    .map(p => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.crmCroo})
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Motivo da Ausência / Observação:
                </label>
                <input
                  type="text"
                  value={reqReason}
                  onChange={(e) => setReqReason(e.target.value)}
                  placeholder="Ex: Médico comunicou atestado de saúde urgente"
                  className="w-full text-xs p-2.5 border border-slate-300 rounded-lg bg-white"
                />
              </div>

              <div className="pt-2 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsNewRequestModalOpen(false)}
                  className="px-3.5 py-2 text-xs text-slate-500 hover:text-slate-700"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-lg shadow-xs flex items-center gap-1.5"
                >
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>Emitir Alerta & Notificar</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
