import React, { useState } from 'react';
import { 
  X, 
  Plus, 
  Trash2, 
  AlertTriangle, 
  CheckCircle, 
  Clock, 
  Copy, 
  Check, 
  Stethoscope, 
  Eye, 
  Calculator, 
  Sparkles,
  ChevronRight,
  ShieldCheck,
  Lock,
  Hospital,
  UserCheck,
  Save,
  AlertCircle,
  ClipboardPaste,
  CalendarOff,
  MessageSquare,
  DollarSign,
  Edit3
} from 'lucide-react';
import { DayShift, Professional, RoleType, ScheduleStatus, ShiftPeriod, Unit, UserRole, ClinicHoliday, CopiedProviderData } from '../types';
import { formatCurrency, formatDateBR, getDayOfWeekName, calculateOftalmoBonus } from '../utils/formatters';

interface DayShiftModalProps {
  isOpen: boolean;
  onClose: () => void;
  date: string;
  unit: Unit;
  shifts: DayShift[];
  professionals: Professional[];
  isAdminMode?: boolean;
  isAuthorizedAdmin?: boolean;
  currentUserRole?: UserRole;
  currentUserEmail?: string;
  onSaveShift: (shift: DayShift) => void;
  onDeleteShift: (shiftId: string) => void;
  onAssignCoverage: (shiftId: string, professional: Professional, rate?: number) => void;
  onSaveProfessional?: (prof: Professional) => void;
  holidays?: ClinicHoliday[];
  onToggleHoliday?: (date: string, name?: string, unitId?: string) => void;
  copiedProvider?: CopiedProviderData | null;
  onCopyProvider?: (data: CopiedProviderData) => void;
  onPasteProvider?: (date: string, unitId: string) => void;
  onStartMultiDayPaste?: () => void;
}

export const DayShiftModal: React.FC<DayShiftModalProps> = ({
  isOpen,
  onClose,
  date,
  unit,
  shifts,
  professionals,
  isAdminMode = true,
  isAuthorizedAdmin = false,
  currentUserRole = 'recepcao',
  currentUserEmail = '',
  onSaveShift,
  onDeleteShift,
  onAssignCoverage,
  onSaveProfessional,
  holidays = [],
  onToggleHoliday,
  copiedProvider = null,
  onCopyProvider,
  onPasteProvider,
  onStartMultiDayPaste,
}) => {
  const [editingShiftId, setEditingShiftId] = useState<string | null>(null);
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copyFeedbackMsg, setCopyFeedbackMsg] = useState<string | null>(null);

  // Reception notes editing buffer per shift
  const [receptionNotesMap, setReceptionNotesMap] = useState<Record<string, string>>({});

  // Manual Daily Rate adjustment by Administrator
  const [editingRateShiftId, setEditingRateShiftId] = useState<string | null>(null);
  const [tempRateValue, setTempRateValue] = useState<number>(0);

  // New Shift form state
  const [newRole, setNewRole] = useState<RoleType>('oftalmologista');
  const [newProfId, setNewProfId] = useState<string>('');
  const [newCustomName, setNewCustomName] = useState('');
  const [newCrmCroo, setNewCrmCroo] = useState('');
  const [newPeriod, setNewPeriod] = useState<ShiftPeriod>('integral');
  const [newBaseRate, setNewBaseRate] = useState<number>(unit.defaultDailyRateOftalmo);
  const [newDailyRate, setNewDailyRate] = useState<number>(unit.defaultDailyRateOftalmo);
  const [newAttendances, setNewAttendances] = useState<number>(0);
  const [newApplyPlus, setNewApplyPlus] = useState<boolean>(true);
  const [newStatus, setNewStatus] = useState<ScheduleStatus>('escalado');
  const [newNotes, setNewNotes] = useState('');

  // Coverage assignment state
  const [coveringShiftId, setCoveringShiftId] = useState<string | null>(null);
  const [selectedCoverProfId, setSelectedCoverProfId] = useState('');
  const [coverRate, setCoverRate] = useState<number>(0);

  // Absence & Coverage Request state
  const [reportingAbsenceShiftId, setReportingAbsenceShiftId] = useState<string | null>(null);
  const [absenceReasonText, setAbsenceReasonText] = useState<string>('Médico comunicou ausência / imprevisto');

  if (!isOpen) return null;

  const handleRoleChange = (role: RoleType) => {
    setNewRole(role);
    const base = role === 'oftalmologista' ? unit.defaultDailyRateOftalmo : unit.defaultDailyRateOpto;
    setNewBaseRate(base);
    setNewDailyRate(base);
    const matching = professionals.filter(p => p.role === role);
    if (matching.length > 0) {
      setNewProfId(matching[0].id);
      setNewCrmCroo(matching[0].crmCroo);
    } else {
      setNewProfId('');
      setNewCrmCroo('');
    }
  };

  const handleProfSelect = (profId: string) => {
    setNewProfId(profId);
    const prof = professionals.find(p => p.id === profId);
    if (prof) {
      setNewCrmCroo(prof.crmCroo);
      const base = prof.defaultRate || (newRole === 'oftalmologista' ? unit.defaultDailyRateOftalmo : unit.defaultDailyRateOpto);
      setNewBaseRate(base);
      setNewDailyRate(base);
    }
  };

  const handleCreateNewShift = (e: React.FormEvent) => {
    e.preventDefault();

    const prof = professionals.find(p => p.id === newProfId);
    const finalName = prof ? prof.name : (newCustomName || 'Prestador Não Identificado');
    const finalCrm = prof ? prof.crmCroo : newCrmCroo;

    // Calculate plus if oftalmologista
    let finalDailyRate = Number(newDailyRate) || Number(newBaseRate) || 0;
    let bonusAmount = 0;

    if (newRole === 'oftalmologista' && newAttendances > 40 && newApplyPlus) {
      const bonusCalc = calculateOftalmoBonus(newAttendances);
      bonusAmount = bonusCalc.bonusAmount;
      finalDailyRate = Number(newBaseRate) + bonusAmount;
    }

    let assignedProfId = newProfId;
    if (!prof && newCustomName.trim()) {
      assignedProfId = `prof-${Date.now()}`;
      if (onSaveProfessional) {
        onSaveProfessional({
          id: assignedProfId,
          name: newCustomName.trim(),
          role: newRole,
          crmCroo: newCrmCroo.trim() || (newRole === 'oftalmologista' ? 'CRM a confirmar' : 'CROO a confirmar'),
          phone: '(11) 99999-0000',
          defaultRate: Number(newBaseRate) || (newRole === 'oftalmologista' ? unit.defaultDailyRateOftalmo : unit.defaultDailyRateOpto),
          color: newRole === 'oftalmologista' ? '#533082' : '#88C874',
          active: true,
        });
      }
    }

    const newShift: DayShift = {
      id: `shift-${Date.now()}`,
      unitId: unit.id,
      date,
      role: newRole,
      professionalId: assignedProfId,
      professionalName: finalName,
      crmCroo: finalCrm,
      period: newPeriod,
      status: newStatus,
      dailyRate: finalDailyRate,
      baseDailyRate: Number(newBaseRate),
      productivityBonus: bonusAmount,
      hasProductivityBonus: bonusAmount > 0 && newApplyPlus,
      attendancesCount: Number(newAttendances) || 0,
      paymentStatus: 'pendente',
      receptionConfirmed: false,
      notes: newNotes,
      absenceReason: newStatus === 'ausente' ? 'Ausência comunicada pelo prestador' : undefined,
      coverageRequestedAt: newStatus === 'ausente' ? new Date().toISOString() : undefined,
    };

    onSaveShift(newShift);
    setIsAddingNew(false);
    resetNewForm();
  };

  const resetNewForm = () => {
    setNewRole('oftalmologista');
    setNewProfId('');
    setNewCustomName('');
    setNewCrmCroo('');
    setNewPeriod('integral');
    setNewBaseRate(unit.defaultDailyRateOftalmo);
    setNewDailyRate(unit.defaultDailyRateOftalmo);
    setNewAttendances(0);
    setNewApplyPlus(true);
    setNewStatus('escalado');
    setNewNotes('');
  };

  const handleCopyWhatsApp = (shift: DayShift) => {
    const roleTitle = shift.role === 'oftalmologista' ? 'OFTALMOLOGISTA' : 'OPTOMETRISTA';
    const text = `🚨 *URGENTE - VAGA DE COBERTURA OFTALMOMED*\n\n` +
      `📍 *Unidade:* ${unit.name}\n` +
      `📅 *Data:* ${formatDateBR(shift.date)} (${getDayOfWeekName(shift.date)})\n` +
      `🩺 *Especialidade:* ${roleTitle}\n` +
      `⏰ *Turno:* ${shift.period === 'integral' ? 'Integral: 09h às 17h30 (2 períodos c/ pausa de 30 min de almoço: 13h às 13h30)' : shift.period === 'manha' ? '1º Período: 09h às 13h' : '2º Período: 13h30 às 17h30'}\n` +
      `💰 *Valor da Diária Base:* ${formatCurrency(shift.dailyRate)}\n` +
      (shift.role === 'oftalmologista' ? `📈 *Plus de Produtividade:* Acima de 40 pac (+R$ 10/pac) | A partir de 47 pac (+R$ 11/pac)\n` : '') +
      `📍 *Endereço:* ${unit.address}${unit.phone ? ` (Tel: ${unit.phone})` : ''}\n\n` +
      `Interessados por favor responder imediatamente com nome e CRM/CROO!`;

    navigator.clipboard.writeText(text);
    setCopiedId(shift.id);
    setTimeout(() => setCopiedId(null), 2500);
  };

  const handleConfirmCoverage = (shiftId: string) => {
    const prof = professionals.find(p => p.id === selectedCoverProfId);
    if (prof) {
      onAssignCoverage(shiftId, prof, coverRate > 0 ? coverRate : undefined);
      setCoveringShiftId(null);
      setSelectedCoverProfId('');
    }
  };

  // Toggle reception confirmation
  const handleToggleReceptionConfirmation = (shift: DayShift) => {
    const nextConfirmed = !shift.receptionConfirmed;
    const nowStr = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) + ' (' + new Date().toLocaleDateString('pt-BR') + ')';
    
    const updated: DayShift = {
      ...shift,
      receptionConfirmed: nextConfirmed,
      receptionConfirmedAt: nextConfirmed ? nowStr : undefined,
      receptionConfirmedBy: nextConfirmed ? (currentUserEmail || 'Recepção ' + unit.name) : undefined,
    };
    onSaveShift(updated);
  };

  // Report doctor absence & request coverage (triggers visual toast alert for everyone)
  const handleConfirmAbsence = (shift: DayShift) => {
    const reason = absenceReasonText.trim() || 'Médico informou ausência / solicitação de cobertura';
    const updated: DayShift = {
      ...shift,
      status: 'ausente',
      absenceReason: reason,
      coverageRequestedAt: new Date().toISOString(),
      receptionConfirmed: false,
    };
    onSaveShift(updated);
    setReportingAbsenceShiftId(null);
    setAbsenceReasonText('Médico comunicou ausência / imprevisto');
  };

  // Restore doctor to scheduled
  const handleRestorePresence = (shift: DayShift) => {
    const updated: DayShift = {
      ...shift,
      status: 'escalado',
      absenceReason: undefined,
      coverageRequestedAt: undefined,
    };
    onSaveShift(updated);
  };

  // Helper to obtain the doctor's programmed base rate without altering or downgrading it
  const getDoctorProgrammedBaseRate = (shift: DayShift): number => {
    // 1. If baseDailyRate is already set (> 0), that is the doctor's programmed base rate
    if (shift.baseDailyRate && shift.baseDailyRate > 0) {
      return shift.baseDailyRate;
    }
    // 2. If dailyRate is set, subtract any currently applied productivity bonus
    if (shift.dailyRate && shift.dailyRate > 0) {
      const existingBonus = shift.productivityBonus || 0;
      const base = shift.dailyRate - existingBonus;
      if (base > 0) return base;
      return shift.dailyRate;
    }
    // 3. Check if registered professional has custom rate
    const prof = professionals.find(p => p.id === shift.professionalId);
    if (prof && prof.defaultRate && prof.defaultRate > 0) {
      return prof.defaultRate;
    }
    // 4. Fallback to clinic standard default
    return shift.role === 'oftalmologista' ? unit.defaultDailyRateOftalmo : unit.defaultDailyRateOpto;
  };

  // Update attendances count directly (Reception & Admin allowed)
  // Preserves programmed doctor rate (e.g. 1400 atendeu 41 fica 1410, e não 1310!)
  const handleUpdateAttendances = (shift: DayShift, newCount: number) => {
    const validCount = Math.max(0, Number(newCount) || 0);
    const baseRate = getDoctorProgrammedBaseRate(shift);

    if (shift.role === 'oftalmologista' && validCount > 40 && (shift.hasProductivityBonus ?? true)) {
      const bonusCalc = calculateOftalmoBonus(validCount);
      const updated: DayShift = {
        ...shift,
        attendancesCount: validCount,
        baseDailyRate: baseRate,
        productivityBonus: bonusCalc.bonusAmount,
        hasProductivityBonus: true,
        dailyRate: baseRate + bonusCalc.bonusAmount, // Preserves programmed rate! Ex: 1400 + 10 = 1410
      };
      onSaveShift(updated);
    } else {
      const updated: DayShift = {
        ...shift,
        attendancesCount: validCount,
        baseDailyRate: baseRate,
        productivityBonus: 0,
        hasProductivityBonus: false,
        dailyRate: baseRate, // Retains base programmed rate! Ex: 1400
      };
      onSaveShift(updated);
    }
  };

  // Build official WhatsApp confirmation link for the doctor (SEM valor da diária, COM horário de funcionamento do dia)
  const getWhatsAppUrl = (shift: DayShift) => {
    const prof = professionals.find(p => p.id === shift.professionalId || p.name.toLowerCase() === shift.professionalName.toLowerCase());
    const phone = prof?.phone || '';
    const cleanPhone = phone.replace(/\D/g, '');
    const finalPhone = cleanPhone.startsWith('55') ? cleanPhone : cleanPhone.length >= 10 ? `55${cleanPhone}` : cleanPhone;
    
    // Operating hours calculation: Seg a Sex: 09h às 17h30 | Sáb: 09h às 16h00 | Dom: Fechado
    const [y, m, d] = date.split('-').map(Number);
    const dayOfWeek = new Date(y, m - 1, d).getDay(); // 0 = Dom, 1-5 = Seg a Sex, 6 = Sáb
    const horarioDoDia = dayOfWeek === 6 ? '09h às 16h00' : dayOfWeek === 0 ? 'Fechado aos Domingos' : '09h às 17h30';
    
    const text = `*Confirmação de Plantão - Clínica OftalmoMed*\n\n` +
      `Olá Dr(a). *${shift.professionalName}*, tudo bem?\n` +
      `Aqui é da recepção da Clínica OftalmoMed - *Unidade ${unit.name}*.\n\n` +
      `Gostaríamos de confirmar o seu plantão médico agendado:\n` +
      `📅 *Data:* ${formatDateBR(date)} (${getDayOfWeekName(date)})\n` +
      `🏥 *Unidade:* ${unit.name}\n` +
      `📍 *Endereço:* ${unit.address}\n` +
      `🩺 *Especialidade:* ${shift.role === 'oftalmologista' ? 'Oftalmologia' : 'Optometria'}\n` +
      `⏰ *Horário de Funcionamento:* ${horarioDoDia} (Seg a Sex: 09h às 17h30 | Sáb: 09h às 16h00)\n\n` +
      `Podemos confirmar a sua presença? Muito obrigado!`;
      
    if (finalPhone) {
      return `https://api.whatsapp.com/send?phone=${finalPhone}&text=${encodeURIComponent(text)}`;
    }
    return `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
  };

  // Save reception note
  const handleSaveReceptionNote = (shift: DayShift) => {
    const noteText = receptionNotesMap[shift.id];
    if (noteText !== undefined) {
      const updated: DayShift = {
        ...shift,
        receptionNotes: noteText,
      };
      onSaveShift(updated);
      setCopyFeedbackMsg('Observação da recepção salva com sucesso!');
      setTimeout(() => setCopyFeedbackMsg(null), 3000);
    }
  };

  // Save custom daily rate adjusted manually by Administrator
  const handleSaveCustomDailyRate = (shift: DayShift) => {
    if (tempRateValue <= 0) return;
    const updated: DayShift = {
      ...shift,
      dailyRate: tempRateValue,
      baseDailyRate: tempRateValue,
    };
    onSaveShift(updated);
    setEditingRateShiftId(null);
    setCopyFeedbackMsg(`Valor da diária de ${shift.professionalName} atualizado para ${formatCurrency(tempRateValue)}!`);
    setTimeout(() => setCopyFeedbackMsg(null), 3000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-2 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl border border-slate-200 overflow-hidden my-6">
        {/* Header with OftalmoMed brand */}
        <div className="px-5 sm:px-6 py-4 bg-[#533082] text-white flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold text-slate-900 bg-[#88C874] px-2.5 py-0.5 rounded-full shadow-xs">
                {unit.name}
              </span>
              <span className="text-xs text-purple-200 font-medium">
                {getDayOfWeekName(date)}
              </span>
              {!isAuthorizedAdmin && (
                <span className="text-[10px] bg-white/15 text-purple-100 px-2 py-0.5 rounded-full border border-white/20">
                  Modo Recepção
                </span>
              )}
            </div>
            <h2 className="text-base sm:text-lg font-bold text-white mt-1">
              Atendimento do Dia · {formatDateBR(date)}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-purple-200 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 sm:p-5 space-y-4 max-h-[75vh] overflow-y-auto">
          {/* Feedback banner after copy / paste */}
          {copyFeedbackMsg && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-xl text-xs font-semibold flex items-center justify-between gap-2 animate-in fade-in">
              <div className="flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{copyFeedbackMsg}</span>
              </div>
              <button
                type="button"
                onClick={() => setCopyFeedbackMsg(null)}
                className="text-emerald-700 hover:text-emerald-950 p-1"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Feriado (Não irá abrir) - Cor Roxa */}
          {holidays.some(h => h.date === date && (!h.unitId || h.unitId === unit.id)) && (
            <div className="p-4 bg-purple-100/90 border-2 border-purple-500 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-purple-950 shadow-sm animate-in fade-in">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#533082] text-white flex items-center justify-center font-bold text-lg shrink-0 shadow-xs">
                  🟣
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-black text-sm text-[#533082] uppercase tracking-wide">
                      {holidays.find(h => h.date === date && (!h.unitId || h.unitId === unit.id))?.name || 'Feriado'}
                    </span>
                    <span className="text-[10px] bg-[#533082] text-white font-black px-2 py-0.5 rounded-full shadow-2xs">
                      Cor Roxa · Não Irá Abrir
                    </span>
                  </div>
                  <p className="text-xs text-purple-800 font-medium mt-0.5">
                    A clínica/unidade não abrirá neste dia. Nenhum atendimento ou escala será realizado.
                  </p>
                </div>
              </div>
              {onToggleHoliday && (
                <button
                  type="button"
                  onClick={() => {
                    onToggleHoliday(date);
                    setCopyFeedbackMsg('Feriado removido! O dia volta a operar normalmente.');
                    setTimeout(() => setCopyFeedbackMsg(null), 3000);
                  }}
                  className="px-3 py-1.5 bg-white hover:bg-rose-50 text-rose-700 hover:text-rose-800 border border-purple-300 hover:border-rose-300 rounded-xl text-xs font-bold transition-all shadow-2xs shrink-0 self-start sm:self-auto"
                >
                  Remover Feriado
                </button>
              )}
            </div>
          )}

          {/* Copied Provider Floating Bar / Action inside Day Modal */}
          {copiedProvider && onPasteProvider && (
            <div className="p-3.5 bg-slate-900 text-white rounded-2xl border border-purple-400/50 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-in fade-in">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#533082] text-[#88C874] flex items-center justify-center font-bold text-base shrink-0 border border-purple-400/40">
                  📋
                </div>
                <div className="text-xs truncate">
                  <div className="font-extrabold text-white flex items-center gap-2">
                    <span>Prestador Copiado: {copiedProvider.professionalName}</span>
                    <span className="text-[10px] px-2 py-0.2 rounded-full bg-purple-500/30 text-purple-200 border border-purple-400/40 font-bold">
                      {copiedProvider.role === 'oftalmologista' ? 'Oftalmologista' : 'Optometrista'}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-300 mt-0.5">
                    Diária: <strong className="text-white">{formatCurrency(copiedProvider.dailyRate)}</strong> · {copiedProvider.period === 'integral' ? 'Integral (09h às 17h30 · almoço 30m)' : '1 período'}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    onPasteProvider(date, unit.id);
                    setCopyFeedbackMsg(`Prestador ${copiedProvider.professionalName} colado com sucesso no dia ${formatDateBR(date)}!`);
                    setTimeout(() => setCopyFeedbackMsg(null), 3000);
                  }}
                  className="px-3.5 py-2 bg-[#88C874] hover:bg-[#78b864] text-slate-950 rounded-xl text-xs font-black shadow-xs flex items-center gap-1.5 transition-all cursor-pointer"
                >
                  <ClipboardPaste className="w-3.5 h-3.5" />
                  <span>Colar Neste Dia</span>
                </button>

                {onStartMultiDayPaste && (
                  <button
                    type="button"
                    onClick={onStartMultiDayPaste}
                    className="px-3 py-2 bg-[#533082] hover:bg-[#43236b] text-white border border-purple-400/50 rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer"
                    title="Selecionar vários dias no calendário para colar em lote"
                  >
                    <span>🗓️ Colar em Vários Dias</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Header Action: Add Provider & Add Holiday */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Prestadores Escalados ({shifts.length})
            </h3>

            <div className="flex items-center gap-2">
              {/* Option to Add Holiday (Não irá abrir) - Cor Roxa */}
              {!holidays.some(h => h.date === date && (!h.unitId || h.unitId === unit.id)) && onToggleHoliday && (
                <button
                  type="button"
                  onClick={() => {
                    const name = prompt('Nome do feriado (a unidade não irá abrir neste dia):', 'Feriado Municipal');
                    if (name && name.trim()) {
                      onToggleHoliday(date, name.trim(), unit.id);
                      setCopyFeedbackMsg(`Dia ${formatDateBR(date)} definido como Feriado (Não irá abrir) na cor roxa!`);
                      setTimeout(() => setCopyFeedbackMsg(null), 3000);
                    }
                  }}
                  className="flex items-center gap-1 text-xs font-bold text-[#533082] hover:text-[#43236b] bg-purple-50 hover:bg-purple-100 px-3 py-1.5 rounded-lg transition-colors border border-purple-300 shadow-2xs"
                  title="Marcar este dia como feriado (unidade fechada) na cor roxa"
                >
                  <span>🟣</span>
                  <span>+ Feriado (Não irá abrir)</span>
                </button>
              )}

              {isAuthorizedAdmin ? (
                !isAddingNew && shifts.length < 3 && !holidays.some(h => h.date === date && (!h.unitId || h.unitId === unit.id)) && (
                  <button
                    onClick={() => {
                      setIsAddingNew(true);
                      const hasOft = shifts.some(s => s.role === 'oftalmologista');
                      handleRoleChange(hasOft ? 'optometrista' : 'oftalmologista');
                    }}
                    className="flex items-center gap-1 text-xs font-bold text-[#533082] hover:text-[#43236b] bg-purple-50 hover:bg-purple-100 px-3 py-1.5 rounded-lg transition-colors border border-purple-200 shadow-2xs"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>+ Escalar Prestador</span>
                  </button>
                )
              ) : (
                <div className="text-[11px] text-slate-400 flex items-center gap-1 font-medium">
                  <Lock className="w-3 h-3 text-slate-400" />
                  <span>Cadastro exclusivo para Administradores</span>
                </div>
              )}
            </div>
          </div>

          {/* Zero Shifts alert (Branco: Sem Atendimento) */}
          {shifts.length === 0 && !isAddingNew && !holidays.some(h => h.date === date && (!h.unitId || h.unitId === unit.id)) && (
            <div className="p-6 text-center bg-white rounded-2xl border-2 border-slate-200 shadow-2xs">
              <div className="w-10 h-10 rounded-full bg-slate-100 border-2 border-slate-300 flex items-center justify-center text-slate-400 mx-auto mb-2 text-lg">
                ⚪
              </div>
              <p className="text-sm font-bold text-slate-800">Sem Atendimento Programado</p>
              <p className="text-xs text-slate-500 mt-1">
                Conforme a legenda (Branco: Sem Atendimento), não há nenhum prestador alocado neste dia.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2 mt-4">
                {isAuthorizedAdmin && (
                  <button
                    onClick={() => setIsAddingNew(true)}
                    className="px-4 py-2 bg-[#533082] hover:bg-[#43236b] text-white text-xs font-bold rounded-xl shadow-xs"
                  >
                    + Escalar Prestador
                  </button>
                )}
                {copiedProvider && onPasteProvider && (
                  <button
                    type="button"
                    onClick={() => {
                      onPasteProvider(date, unit.id);
                      setCopyFeedbackMsg(`Prestador ${copiedProvider.professionalName} colado com sucesso!`);
                      setTimeout(() => setCopyFeedbackMsg(null), 3000);
                    }}
                    className="px-4 py-2 bg-[#88C874] hover:bg-[#78b864] text-slate-950 text-xs font-black rounded-xl shadow-xs flex items-center gap-1.5"
                  >
                    <ClipboardPaste className="w-3.5 h-3.5" />
                    <span>Colar {copiedProvider.professionalName}</span>
                  </button>
                )}
                {onToggleHoliday && (
                  <button
                    type="button"
                    onClick={() => {
                      const name = prompt('Nome do feriado (a unidade não irá abrir):', 'Feriado Municipal');
                      if (name && name.trim()) {
                        onToggleHoliday(date, name.trim(), unit.id);
                      }
                    }}
                    className="px-3.5 py-2 bg-purple-50 hover:bg-purple-100 text-[#533082] border border-purple-300 text-xs font-bold rounded-xl shadow-2xs flex items-center gap-1"
                  >
                    <span>🟣</span>
                    <span>Definir como Feriado (Não irá abrir)</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* List of Shift Cards */}
          {shifts.map(shift => {
            const isOft = shift.role === 'oftalmologista';
            const isAbsent = shift.status === 'ausente';
            const isVacant = shift.status === 'sem_prestador';
            const isConfirmed = Boolean(shift.receptionConfirmed);
            const isAllocated = !isAbsent && !isVacant && !isConfirmed;
            const isAssigningCover = coveringShiftId === shift.id;

            const baseRate = getDoctorProgrammedBaseRate(shift);
            const bonusCalc = isOft ? calculateOftalmoBonus(shift.attendancesCount) : null;

            return (
              <div
                key={shift.id}
                className={`border rounded-2xl p-4 sm:p-5 transition-all space-y-3.5 ${
                  isAbsent
                    ? 'border-rose-400 bg-rose-50/50 ring-1 ring-rose-400/20'
                    : isConfirmed
                    ? 'border-amber-400 bg-amber-50/40 ring-1 ring-amber-400/20'
                    : isAllocated
                    ? 'border-blue-400 bg-blue-50/30 ring-1 ring-blue-400/20'
                    : 'border-slate-200 bg-white shadow-2xs'
                }`}
              >
                {/* 1. Resumo Executivo e Limpo do Prestador */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200/80">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 shadow-2xs ${
                        isOft ? 'bg-purple-100 text-[#533082]' : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {isOft ? <Stethoscope className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="text-sm sm:text-base font-extrabold text-slate-900 truncate">
                          {shift.professionalName}
                        </h4>
                        <span className="text-[10px] font-bold font-mono px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 border border-slate-200">
                          {shift.crmCroo || (isOft ? 'CRM' : 'CROO')}
                        </span>
                        <span
                          className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md ${
                            isOft ? 'bg-purple-100 text-[#533082]' : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {isOft ? 'Oftalmologista' : 'Optometrista'}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 text-xs text-slate-500 mt-0.5">
                        <span className="font-semibold text-slate-700">
                          {shift.period === 'integral' ? 'Integral (09h às 17h30)' : shift.period === 'manha' ? '1º Período (09h às 13h)' : '2º Período (13h30 às 17h30)'}
                        </span>
                        <span>·</span>
                        <span className="font-medium text-slate-600">
                          {shift.attendancesCount || 0} consultas
                        </span>
                        {isAuthorizedAdmin && (
                          <>
                            <span>·</span>
                            <select
                              value={shift.period}
                              onChange={(e) => onSaveShift({ ...shift, period: e.target.value as ShiftPeriod })}
                              className="text-[10px] font-semibold bg-white border border-slate-300 rounded px-1.5 py-0.5 text-slate-700 cursor-pointer"
                            >
                              <option value="integral">Integral</option>
                              <option value="manha">Manhã</option>
                              <option value="tarde">Tarde</option>
                            </select>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Diária (Apenas Administrador) & Status Conforme Legenda Oficial */}
                  <div className="flex flex-col sm:flex-row items-end sm:items-center gap-2 self-start sm:self-center shrink-0">
                    {/* Diária com botão de ajuste manual exclusivo para Administradores */}
                    {isAuthorizedAdmin && (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            if (editingRateShiftId === shift.id) {
                              setEditingRateShiftId(null);
                            } else {
                              setEditingRateShiftId(shift.id);
                              setTempRateValue(shift.dailyRate);
                            }
                          }}
                          className="text-xs font-black text-[#533082] hover:text-white bg-purple-50 hover:bg-[#533082] border border-purple-200/90 px-2.5 py-1.5 rounded-xl shadow-2xs tabular-nums transition-colors flex items-center gap-1 cursor-pointer"
                          title="Clique para ajustar manualmente o valor da diária deste plantão"
                        >
                          <Edit3 className="w-3 h-3 text-[#88C874]" />
                          <span>{formatCurrency(shift.dailyRate)}</span>
                        </button>
                      </div>
                    )}

                    <span
                      className={`text-xs px-3 py-1.5 rounded-xl font-bold flex items-center gap-1.5 shadow-2xs ${
                        isAbsent
                          ? 'bg-rose-600 text-white'
                          : isConfirmed
                          ? 'bg-amber-400 text-amber-950'
                          : 'bg-blue-600 text-white'
                      }`}
                    >
                      {isAbsent
                        ? '🔴 Ausente'
                        : isConfirmed
                        ? '🟡 Confirmado'
                        : '🔵 Alocado'}
                    </span>
                  </div>
                </div>

                {/* Painel de Ajuste Manual de Diária para o Administrador */}
                {isAuthorizedAdmin && editingRateShiftId === shift.id && (
                  <div className="p-3 bg-purple-50/80 border border-purple-200 rounded-xl space-y-2 animate-in fade-in duration-150">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#533082] flex items-center gap-1.5">
                        <DollarSign className="w-4 h-4 text-[#88C874]" />
                        Ajuste Manual do Valor da Diária (Administrador)
                      </span>
                      <button
                        type="button"
                        onClick={() => setEditingRateShiftId(null)}
                        className="text-slate-400 hover:text-slate-700 text-xs font-bold p-0.5"
                      >
                        ✕
                      </button>
                    </div>

                    <p className="text-[11px] text-slate-600">
                      Valores padrão: Optometrista <strong>R$ 450,00</strong> | Oftalmologista <strong>R$ 1.300,00</strong>. Selecione um atalho ou digite o valor personalizado:
                    </p>

                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                      {/* Presets */}
                      {[
                        { label: 'R$ 450 (Opto Padrão)', val: 450 },
                        { label: 'R$ 500', val: 500 },
                        { label: 'R$ 1.300 (Oftalmo Padrão)', val: 1300 },
                        { label: 'R$ 1.350', val: 1350 },
                        { label: 'R$ 1.400', val: 1400 },
                        { label: 'R$ 1.500', val: 1500 },
                      ].map(preset => (
                        <button
                          key={preset.val}
                          type="button"
                          onClick={() => setTempRateValue(preset.val)}
                          className={`px-2.5 py-1 text-xs font-bold rounded-lg border transition-colors ${
                            tempRateValue === preset.val
                              ? 'bg-[#533082] text-white border-[#533082]'
                              : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                          }`}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-2 pt-1.5">
                      <div className="relative flex-1 max-w-[200px]">
                        <span className="absolute left-3 top-2 text-xs font-bold text-slate-500">R$</span>
                        <input
                          type="number"
                          step="10"
                          min="0"
                          value={tempRateValue}
                          onChange={(e) => setTempRateValue(Number(e.target.value))}
                          className="w-full pl-9 pr-3 py-1.5 text-xs font-bold text-slate-900 border border-slate-300 rounded-lg bg-white focus:outline-hidden focus:ring-1 focus:ring-[#533082]"
                          placeholder="Valor em R$"
                        />
                      </div>

                      <button
                        type="button"
                        onClick={() => handleSaveCustomDailyRate(shift)}
                        className="px-3 py-1.5 bg-[#533082] hover:bg-[#43236b] text-white text-xs font-bold rounded-lg shadow-2xs flex items-center gap-1 cursor-pointer"
                      >
                        <Save className="w-3.5 h-3.5 text-[#88C874]" />
                        <span>Salvar Valor</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* 2. Barra de Ações Rápidas da Recepção (WhatsApp + Confirmação + Copiar + Falta) */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {/* Botão de Confirmação via WhatsApp Solicitado */}
                    <a
                      href={getWhatsAppUrl(shift)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs transition-all hover:scale-[1.02] cursor-pointer"
                      title="Abrir WhatsApp para enviar mensagem automática de confirmação para o médico"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>Confirmar via WhatsApp</span>
                    </a>

                    {/* Botão de Registro de Presença na Recepção */}
                    <button
                      type="button"
                      onClick={() => handleToggleReceptionConfirmation(shift)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer ${
                        shift.receptionConfirmed
                          ? 'bg-amber-100 hover:bg-amber-200 text-amber-950 border border-amber-300'
                          : 'bg-amber-500 hover:bg-amber-600 text-white animate-pulse'
                      }`}
                      title={shift.receptionConfirmed ? 'Atendimento confirmado pela recepção. Clique para alternar.' : 'Clique para marcar atendimento confirmado'}
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>{shift.receptionConfirmed ? 'Confirmado na Recepção ✓' : 'Confirmar Atendimento'}</span>
                    </button>

                    {/* Copiar Prestador */}
                    {onCopyProvider && (
                      <button
                        type="button"
                        onClick={() => {
                          onCopyProvider({
                            professionalId: shift.professionalId,
                            professionalName: shift.professionalName,
                            crmCroo: shift.crmCroo,
                            role: shift.role,
                            period: shift.period,
                            dailyRate: shift.dailyRate,
                            baseDailyRate: shift.baseDailyRate,
                          });
                          setCopyFeedbackMsg(`Prestador ${shift.professionalName} copiado! Você pode colar neste ou em outros dias.`);
                          setTimeout(() => setCopyFeedbackMsg(null), 3500);
                        }}
                        className="px-3 py-2 text-slate-700 hover:text-slate-950 bg-white hover:bg-slate-50 border border-slate-300 rounded-xl transition-colors flex items-center gap-1 text-xs font-semibold shadow-2xs cursor-pointer"
                        title="Copiar dados deste prestador para colar em outro dia"
                      >
                        <Copy className="w-3.5 h-3.5 text-[#533082]" />
                        <span>Copiar</span>
                      </button>
                    )}
                  </div>

                  {/* Informar Falta ou Excluir */}
                  <div className="flex items-center gap-2">
                    {!isAbsent && (
                      <button
                        type="button"
                        onClick={() => setReportingAbsenceShiftId(shift.id)}
                        className="text-xs text-rose-600 hover:text-rose-800 font-bold hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        <AlertTriangle className="w-3.5 h-3.5" />
                        <span>Informar Falta</span>
                      </button>
                    )}
                    {isAuthorizedAdmin && (
                      <button
                        type="button"
                        onClick={() => onDeleteShift(shift.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                        title="Excluir este plantão"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Status Confirmação Texto / Horário se já confirmado */}
                {shift.receptionConfirmed && shift.receptionConfirmedAt && (
                  <p className="text-[11px] text-emerald-800 font-medium bg-emerald-50/80 border border-emerald-200/80 px-2.5 py-1 rounded-lg flex items-center gap-1.5">
                    <CheckCircle className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>Confirmado pela recepção às {shift.receptionConfirmedAt}</span>
                  </p>
                )}

                {/* Form de Informar Falta (Inline, apenas quando acionado) */}
                {reportingAbsenceShiftId === shift.id && (
                  <div className="p-3 bg-rose-50 border border-rose-300 rounded-xl space-y-2 animate-in fade-in duration-150">
                    <label className="text-[11px] font-bold text-rose-900 block">
                      Motivo da Ausência / Solicitação de Cobertura:
                    </label>
                    <input
                      type="text"
                      value={absenceReasonText}
                      onChange={(e) => setAbsenceReasonText(e.target.value)}
                      placeholder="Ex: Médico comunicou imprevisto de saúde"
                      className="w-full text-xs px-3 py-1.5 border border-rose-300 rounded-lg bg-white text-slate-900 focus:outline-rose-500"
                    />
                    <div className="flex items-center justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setReportingAbsenceShiftId(null)}
                        className="px-2.5 py-1 text-xs text-slate-500 hover:text-slate-800 cursor-pointer"
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        onClick={() => handleConfirmAbsence(shift)}
                        className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-lg shadow-xs flex items-center gap-1.5 cursor-pointer"
                      >
                        <AlertTriangle className="w-3.5 h-3.5" />
                        <span>Confirmar Ausência & Solicitar Cobertura</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* 3. Observação da Recepção (Inline compacta) */}
                <div className="pt-1 flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="Observação da recepção (opcional)..."
                    value={receptionNotesMap[shift.id] ?? (shift.receptionNotes || '')}
                    onChange={(e) => setReceptionNotesMap({ ...receptionNotesMap, [shift.id]: e.target.value })}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleSaveReceptionNote(shift);
                    }}
                    className="flex-1 text-xs px-3 py-1.5 border border-slate-300 rounded-xl bg-white focus:outline-hidden focus:ring-1 focus:ring-[#533082]"
                  />
                  <button
                    type="button"
                    onClick={() => handleSaveReceptionNote(shift)}
                    className="px-3 py-1.5 bg-[#533082] hover:bg-[#43236b] text-white text-xs font-bold rounded-xl flex items-center gap-1 shrink-0 shadow-2xs cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5 text-[#88C874]" />
                    <span>Salvar</span>
                  </button>
                </div>

                {isAbsent && (
                  <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
                      <div>
                        <span className="font-bold text-amber-950">Solicitação de Cobertura Aberta</span>
                        <p className="text-[11px] text-slate-600">
                          {shift.absenceReason || 'Aguardando alocação de médico substituto.'}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRestorePresence(shift)}
                      className="px-2.5 py-1 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded-lg text-xs font-semibold shrink-0"
                      title="Desfazer falta e manter prestador original"
                    >
                      Restaurar Presença
                    </button>
                  </div>
                )}

                {/* ============================================================== */}
                {/* 2. QUANTIDADE DE ATENDIMENTOS & CÁLCULO DE PLUS DE PRODUTIVIDADE */}
                {/* ============================================================== */}
                <div className="p-3.5 bg-white border border-slate-200 rounded-xl space-y-3">
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                        <Calculator className="w-4 h-4 text-[#533082]" />
                        Quantidade de Consultas Realizadas (Nº de Pacientes)
                      </label>
                      <span className="text-xs font-extrabold text-[#533082] bg-purple-50 border border-purple-200 px-2.5 py-0.5 rounded-lg tabular-nums">
                        {shift.attendancesCount} consultas realizadas
                      </span>
                    </div>

                    {/* Stepper + Quick Presets */}
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="flex items-center border-2 border-slate-300 rounded-xl overflow-hidden bg-white shadow-2xs">
                        <button
                          type="button"
                          onClick={() => handleUpdateAttendances(shift, Math.max(0, shift.attendancesCount - 1))}
                          className="px-3 py-1.5 text-slate-700 hover:bg-slate-100 font-bold text-sm"
                        >
                          -
                        </button>
                        <input
                          type="number"
                          min="0"
                          value={shift.attendancesCount}
                          onChange={(e) => handleUpdateAttendances(shift, Number(e.target.value))}
                          className="w-16 text-center text-sm font-extrabold text-slate-900 py-1 tabular-nums focus:outline-hidden"
                        />
                        <button
                          type="button"
                          onClick={() => handleUpdateAttendances(shift, shift.attendancesCount + 1)}
                          className="px-3 py-1.5 text-slate-700 hover:bg-slate-100 font-bold text-sm"
                        >
                          +
                        </button>
                      </div>

                      {/* Quick Presets */}
                      <div className="flex flex-wrap items-center gap-1">
                        {[0, 30, 35, 40, 41, 42, 45, 47, 50].map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => handleUpdateAttendances(shift, preset)}
                            className={`px-2.5 py-1 rounded-lg text-xs font-bold tabular-nums border transition-colors ${
                              shift.attendancesCount === preset
                                ? 'bg-[#533082] text-white border-[#533082] shadow-2xs'
                                : preset > 40 && isOft
                                ? 'bg-emerald-50 text-emerald-900 border-emerald-200 hover:bg-emerald-100'
                                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            {preset} cons.
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Written Reinforcement Disclaimer */}
                  <div className="p-3 bg-amber-50 border border-amber-300 rounded-xl text-xs text-amber-950 flex items-start gap-2 shadow-2xs">
                    <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <div className="space-y-0.5">
                      <p className="font-extrabold text-amber-950">
                        ⚠️ Atenção: No cálculo do Plus NÃO contam os retornos, somente consultas!
                      </p>
                      <p className="text-[11px] text-amber-900 leading-snug">
                        O Plus é somado à diária já programada do médico sem rebaixar seu valor (ex: médico programado em R$ 1.400 que atender 41 consultas fica em R$ 1.410,00, e não R$ 1.310).
                      </p>
                    </div>
                  </div>

                  {/* SPECIAL RULE: Oftalmologista Plus Breakdown Banner */}
                  {isOft && (
                    <div className={`p-3 rounded-xl border text-xs transition-all ${
                      bonusCalc && bonusCalc.hasBonus
                        ? 'bg-emerald-50/90 border-emerald-300 text-emerald-950'
                        : 'bg-purple-50/60 border-purple-200 text-purple-950'
                    }`}>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-1.5 font-bold">
                            <Sparkles className={`w-4 h-4 ${bonusCalc && bonusCalc.hasBonus ? 'text-emerald-600' : 'text-[#533082]'}`} />
                            <span>Regra de Plus (Exclusivo Oftalmologia):</span>
                          </div>
                          <p className="text-[11px] text-slate-600 mt-0.5">
                            Até 40 consultas: sem plus · De 41 a 46: <strong>+R$ 10,00 por consulta</strong> · A partir de 47: <strong>+R$ 11,00 por consulta</strong>
                          </p>
                          <div className="mt-1.5 p-1.5 bg-amber-100/80 border border-amber-300/80 rounded-md text-[10px] text-amber-950 font-bold">
                            📌 Reforço por escrito: Retornos de pacientes <u>não pontuam</u> para o Plus, contam apenas consultas!
                          </div>
                        </div>

                        {bonusCalc && bonusCalc.hasBonus ? (
                          <span className="px-2.5 py-0.5 bg-emerald-600 text-white font-bold rounded-full text-[11px] tabular-nums whitespace-nowrap shadow-2xs">
                            +{formatCurrency(bonusCalc.bonusAmount)} Plus
                          </span>
                        ) : (
                          <span className="text-[11px] text-slate-500 tabular-nums">
                            {shift.attendancesCount <= 40 ? `Faltam ${41 - shift.attendancesCount} cons. p/ plus` : ''}
                          </span>
                        )}
                      </div>

                      {/* Financial details (Visible for Reception and Admin) */}
                      {bonusCalc && bonusCalc.hasBonus && (
                        <div className="mt-2.5 pt-2 border-t border-emerald-200 space-y-1 text-[11px]">
                          <div className="flex items-center justify-between text-slate-700">
                            <span>Diária Programada do Médico (Preservada):</span>
                            <span className="font-semibold tabular-nums">{formatCurrency(baseRate)}</span>
                          </div>
                          <div className="flex items-center justify-between text-emerald-800 font-medium">
                            <span>Plus 41 a 46 consultas ({bonusCalc.count41to46} x R$ 10,00):</span>
                            <span className="font-bold tabular-nums">+{formatCurrency(bonusCalc.bonus41to46)}</span>
                          </div>
                          {bonusCalc.count47plus > 0 && (
                            <div className="flex items-center justify-between text-emerald-800 font-medium">
                              <span>Plus ≥ 47 consultas ({bonusCalc.count47plus} x R$ 11,00):</span>
                              <span className="font-bold tabular-nums">+{formatCurrency(bonusCalc.bonus47plus)}</span>
                            </div>
                          )}
                          <div className="flex items-center justify-between text-slate-900 font-extrabold pt-1 border-t border-emerald-200 text-xs">
                            <span>Total com Produtividade:</span>
                            <span className="text-emerald-700 text-sm tabular-nums">
                              {formatCurrency(baseRate + bonusCalc.bonusAmount)}
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Absence WhatsApp Alert */}
                {(isAbsent || isVacant) && (
                  <div className="p-3 bg-rose-100/70 border border-rose-200 rounded-xl text-xs text-rose-900 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <span className="font-bold flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
                        Alerta de Ausência / Vaga Aberta
                      </span>
                      <p className="text-[11px] text-slate-700 mt-0.5">
                        {shift.absenceReason || 'Unidade sem prestador confirmado. É necessário alocar cobertura.'}
                      </p>
                    </div>
                    <button
                      onClick={() => handleCopyWhatsApp(shift)}
                      className="shrink-0 flex items-center justify-center gap-1 bg-white hover:bg-slate-50 text-rose-800 border border-rose-300 px-3 py-1.5 rounded-lg text-xs font-semibold shadow-2xs"
                    >
                      {copiedId === shift.id ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Copiado!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copiar WhatsApp</span>
                        </>
                      )}
                    </button>
                  </div>
                )}

                {/* Delete / Admin actions */}
                {isAuthorizedAdmin && (
                  <div className="flex items-center justify-end pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => {
                        if (confirm(`Excluir o agendamento de ${shift.professionalName}?`)) {
                          onDeleteShift(shift.id);
                        }
                      }}
                      className="text-xs text-rose-600 hover:text-rose-800 flex items-center gap-1 p-1 hover:bg-rose-50 rounded"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Excluir Escala do Dia</span>
                    </button>
                  </div>
                )}
              </div>
            );
          })}

          {/* New Shift Form (Admin Only) */}
          {isAddingNew && isAuthorizedAdmin && (
            <form onSubmit={handleCreateNewShift} className="border-2 border-purple-300 rounded-2xl p-4 sm:p-5 bg-purple-50/40 space-y-3">
              <div className="flex items-center justify-between border-b border-purple-200 pb-2">
                <span className="text-xs font-bold text-[#533082] flex items-center gap-1.5">
                  <Plus className="w-4 h-4" />
                  Nova Escala para {formatDateBR(date)}
                </span>
                <button
                  type="button"
                  onClick={() => setIsAddingNew(false)}
                  className="text-slate-400 hover:text-slate-600"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Especialidade
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleRoleChange('oftalmologista')}
                    className={`p-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 border transition-all ${
                      newRole === 'oftalmologista'
                        ? 'border-[#533082] bg-purple-100 text-[#533082]'
                        : 'border-slate-200 bg-white text-slate-600'
                    }`}
                  >
                    <Stethoscope className="w-3.5 h-3.5" />
                    <span>Oftalmologista</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleRoleChange('optometrista')}
                    className={`p-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 border transition-all ${
                      newRole === 'optometrista'
                        ? 'border-emerald-500 bg-emerald-100 text-emerald-800'
                        : 'border-slate-200 bg-white text-slate-600'
                    }`}
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Optometrista</span>
                  </button>
                </div>
              </div>

              {/* Prestador Selector */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Selecionar Prestador Cadastrado
                </label>
                <select
                  value={newProfId}
                  onChange={(e) => handleProfSelect(e.target.value)}
                  className="w-full text-xs p-2.5 border border-slate-300 rounded-xl bg-white font-medium"
                >
                  <option value="">Selecione ou digite um novo nome abaixo...</option>
                  {professionals
                    .filter(p => p.role === newRole)
                    .map(p => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.crmCroo})
                      </option>
                    ))}
                </select>
              </div>

              {/* Digitar nome se não cadastrado */}
              {!newProfId && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Ou Digite o Nome do Médico
                    </label>
                    <input
                      type="text"
                      placeholder="Ex: Dr. Marcelo Pires"
                      value={newCustomName}
                      onChange={(e) => setNewCustomName(e.target.value)}
                      className="w-full text-xs p-2 border border-slate-300 rounded-lg bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      CRM / CROO
                    </label>
                    <input
                      type="text"
                      placeholder="Ex: CRM-SP 123456"
                      value={newCrmCroo}
                      onChange={(e) => setNewCrmCroo(e.target.value)}
                      className="w-full text-xs p-2 border border-slate-300 rounded-lg bg-white font-mono"
                    />
                  </div>
                </div>
              )}

              {/* Horário / Período do Plantão */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Horário / Período do Plantão
                </label>
                <select
                  value={newPeriod}
                  onChange={(e) => setNewPeriod(e.target.value as ShiftPeriod)}
                  className="w-full text-xs p-2.5 border border-slate-300 rounded-xl bg-white font-medium"
                >
                  <option value="integral">Integral: 09h às 17h30 (2 períodos com 30 min de pausa de almoço)</option>
                  <option value="manha">1º Período: 09h às 13h (Manhã)</option>
                  <option value="tarde">2º Período: 13h30 às 17h30 (Tarde)</option>
                </select>
                <div className="mt-1 flex items-center gap-1.5 text-[10px] text-slate-500">
                  <span>⏰</span>
                  <span><strong>Horário Oficial:</strong> 09h às 17h30 com 30 min de pausa para almoço (13h às 13h30).</span>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddingNew(false)}
                  className="px-3 py-1.5 text-xs text-slate-600 hover:text-slate-800"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#533082] hover:bg-[#43236b] text-white rounded-xl text-xs font-bold shadow-xs flex items-center gap-1.5"
                >
                  <Check className="w-3.5 h-3.5 text-[#88C874]" />
                  <span>Salvar Escala</span>
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-between text-xs">
          <div className="text-slate-600 font-medium">
            Total do Dia: <span className="font-bold text-slate-900 tabular-nums">{shifts.reduce((acc, s) => acc + s.attendancesCount, 0)}</span> pacientes atendidos
            {isAuthorizedAdmin && (
              <>
                <span> · </span>
                <span className="font-bold text-slate-900 tabular-nums">
                  {formatCurrency(shifts.reduce((acc, s) => acc + s.dailyRate, 0))}
                </span>
              </>
            )}
          </div>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-bold transition-colors"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
};
