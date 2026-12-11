import { DayShift, ShiftPeriod, ShiftChangeDiff } from '../types';

export const MONTH_NAMES = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
];

export const WEEKDAY_SHORT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
export const WEEKDAY_FULL = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount || 0);
}

export function formatDateBR(dateStr: string): string {
  if (!dateStr) return '';
  const [year, month, day] = dateStr.split('-');
  return `${day}/${month}/${year}`;
}

export function getDayOfWeekName(dateStr: string): string {
  if (!dateStr) return '';
  const [year, month, day] = dateStr.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return WEEKDAY_FULL[date.getDay()];
}

export function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

export function getFirstDayOfMonth(year: number, month: number): number {
  // month: 1-12. Returns 0 for Sunday, 1 for Monday, etc.
  return new Date(year, month - 1, 1).getDay();
}

export function calculateStatsForShifts(shifts: any[]): {
  totalDailyRates: number;
  totalAttendances: number;
  oftalmoDailyRates: number;
  optoDailyRates: number;
  oftalmoAttendances: number;
  optoAttendances: number;
  costPerAttendance: number;
  avgAttendancesPerShift: number;
  totalShiftsCount: number;
  absenceCount: number;
  vacantCount: number;
  coverageRatePercent: number;
} {
  let totalDailyRates = 0;
  let totalAttendances = 0;
  let oftalmoDailyRates = 0;
  let optoDailyRates = 0;
  let oftalmoAttendances = 0;
  let optoAttendances = 0;
  let shiftsWithDoctor = 0;
  let absenceCount = 0;
  let vacantCount = 0;

  shifts.forEach(s => {
    if (s.status === 'ausente') {
      absenceCount++;
    } else if (s.status === 'sem_prestador') {
      vacantCount++;
    } else {
      shiftsWithDoctor++;
      totalDailyRates += (s.dailyRate || 0);
      totalAttendances += (s.attendancesCount || 0);

      if (s.role === 'oftalmologista') {
        oftalmoDailyRates += (s.dailyRate || 0);
        oftalmoAttendances += (s.attendancesCount || 0);
      } else {
        optoDailyRates += (s.dailyRate || 0);
        optoAttendances += (s.attendancesCount || 0);
      }
    }
  });

  const totalPossible = shifts.length || 1;
  const coverageRatePercent = Math.round((shiftsWithDoctor / totalPossible) * 100);
  const costPerAttendance = totalAttendances > 0 ? (totalDailyRates / totalAttendances) : 0;
  const avgAttendancesPerShift = shiftsWithDoctor > 0 ? (totalAttendances / shiftsWithDoctor) : 0;

  return {
    totalDailyRates,
    totalAttendances,
    oftalmoDailyRates,
    optoDailyRates,
    oftalmoAttendances,
    optoAttendances,
    costPerAttendance,
    avgAttendancesPerShift,
    totalShiftsCount: shifts.length,
    absenceCount,
    vacantCount,
    coverageRatePercent,
  };
}

export interface OftalmoBonusCalculation {
  hasBonus: boolean;
  bonusAmount: number;
  count41to46: number;
  count47plus: number;
  bonus41to46: number;
  bonus47plus: number;
  totalWithBonus: (baseRate: number) => number;
  description: string;
  ruleDisclaimer: string;
}

export function calculateOftalmoBonus(attendances: number): OftalmoBonusCalculation {
  const att = Math.max(0, Number(attendances) || 0);
  const ruleDisclaimer = 'Atenção: No cálculo do Plus não contam os retornos, somente consultas!';

  if (att <= 40) {
    return {
      hasBonus: false,
      bonusAmount: 0,
      count41to46: 0,
      count47plus: 0,
      bonus41to46: 0,
      bonus47plus: 0,
      totalWithBonus: (baseRate: number) => baseRate,
      description: 'Até 40 consultas: Sem plus (apenas a diária base programada do médico).',
      ruleDisclaimer,
    };
  }

  let count41to46 = 0;
  let count47plus = 0;
  let bonus41to46 = 0;
  let bonus47plus = 0;

  if (att >= 41 && att <= 46) {
    count41to46 = att - 40;
    bonus41to46 = count41to46 * 10;
  } else if (att >= 47) {
    count41to46 = 6; // 41 a 46 = 6 consultas a R$ 10
    bonus41to46 = 60; // 6 * 10
    count47plus = att - 46; // da 47ª consulta em diante a R$ 11
    bonus47plus = count47plus * 11;
  }

  const bonusAmount = bonus41to46 + bonus47plus;

  let desc = '';
  if (att >= 47) {
    desc = `6 consultas (41-46) a R$ 10,00 (+R$ 60) + ${count47plus} consultas (≥47) a R$ 11,00 (+${formatCurrency(bonus47plus)}) = Plus de +${formatCurrency(bonusAmount)}`;
  } else {
    desc = `${count41to46} consultas (41-46) a R$ 10,00 = Plus de +${formatCurrency(bonusAmount)}`;
  }

  return {
    hasBonus: true,
    bonusAmount,
    count41to46,
    count47plus,
    bonus41to46,
    bonus47plus,
    totalWithBonus: (baseRate: number) => baseRate + bonusAmount,
    description: desc,
    ruleDisclaimer,
  };
}

// ============================================================================
// HORÁRIOS DE PLANTÃO - 2 PERÍODOS: 09h às 17h30 COM PAUSA DE 30 MIN DE ALMOÇO
// ============================================================================

export const SHIFT_PERIOD_CONFIG = {
  integral: {
    label: 'Integral (09h às 17h30)',
    shortLabel: '09h às 17h30',
    twoPeriods: true,
    periodsDetail: '2 períodos: 09h às 13h e 13h30 às 17h30',
    lunchPause: 'Pausa de almoço: 30 minutos (13h00 às 13h30)',
    fullDescription: 'Integral: 09h às 17h30 (2 períodos com pausa de 30 min de almoço: 13h às 13h30)',
  },
  manha: {
    label: '1º Período: 09h às 13h (Manhã)',
    shortLabel: '09h às 13h',
    twoPeriods: false,
    periodsDetail: '1º Período: 09h00 às 13h00',
    lunchPause: 'Sem pausa de almoço',
    fullDescription: '1º Período (Manhã): 09h00 às 13h00',
  },
  tarde: {
    label: '2º Período: 13h30 às 17h30 (Tarde)',
    shortLabel: '13h30 às 17h30',
    twoPeriods: false,
    periodsDetail: '2º Período: 13h30 às 17h30',
    lunchPause: 'Início após pausa de almoço',
    fullDescription: '2º Período (Tarde): 13h30 às 17h30',
  },
} as const;

export function getShiftPeriodLabel(period: ShiftPeriod | string | undefined): string {
  if (period === 'manha') return '1º Período (09h às 13h)';
  if (period === 'tarde') return '2º Período (13h30 às 17h30)';
  return 'Integral (09h às 17h30 · pausa 30m)';
}

export function getShiftPeriodFull(period: ShiftPeriod | string | undefined): string {
  if (period === 'manha') return '1º Período: 09h às 13h';
  if (period === 'tarde') return '2º Período: 13h30 às 17h30';
  return 'Integral: 09h às 17h30 (com pausa de 30 min de almoço: 13h às 13h30)';
}

export function calculateShiftDiff(prevShift: DayShift | undefined, nextShift: DayShift): ShiftChangeDiff[] {
  if (!prevShift) {
    return [
      { field: 'professional', label: 'Prestador', from: 'Sem escala', to: nextShift.professionalName || 'Vaga aberta' },
      { field: 'period', label: 'Horário', from: '-', to: getShiftPeriodLabel(nextShift.period) },
      { field: 'dailyRate', label: 'Valor', from: '-', to: formatCurrency(nextShift.dailyRate) },
      { field: 'status', label: 'Status', from: '-', to: nextShift.status === 'ausente' ? 'Falta / Ausente' : 'Escalado' },
    ];
  }

  const diffs: ShiftChangeDiff[] = [];

  // Prestador
  if (prevShift.professionalName !== nextShift.professionalName || prevShift.professionalId !== nextShift.professionalId) {
    diffs.push({
      field: 'professional',
      label: 'Prestador',
      from: prevShift.professionalName || 'Sem prestador',
      to: nextShift.professionalName || 'Sem prestador',
    });
  }

  // Turno / Horário
  if (prevShift.period !== nextShift.period) {
    diffs.push({
      field: 'period',
      label: 'Horário / Turno',
      from: getShiftPeriodLabel(prevShift.period),
      to: getShiftPeriodLabel(nextShift.period),
    });
  }

  // Valor da diária
  if (Math.round(prevShift.dailyRate) !== Math.round(nextShift.dailyRate)) {
    diffs.push({
      field: 'dailyRate',
      label: 'Valor da Diária',
      from: formatCurrency(prevShift.dailyRate),
      to: formatCurrency(nextShift.dailyRate),
    });
  }

  // Status
  if (prevShift.status !== nextShift.status) {
    const statusLabels: Record<string, string> = {
      escalado: 'Escalado',
      ausente: 'Ausente (Falta)',
      cobertura: 'Cobertura',
      concluido: 'Concluído',
      sem_prestador: 'Sem Prestador',
    };
    diffs.push({
      field: 'status',
      label: 'Status da Escala',
      from: statusLabels[prevShift.status] || prevShift.status,
      to: statusLabels[nextShift.status] || nextShift.status,
    });
  }

  // Atendimentos count
  if (prevShift.attendancesCount !== nextShift.attendancesCount) {
    diffs.push({
      field: 'attendances',
      label: 'Atendimentos',
      from: `${prevShift.attendancesCount} pac.`,
      to: `${nextShift.attendancesCount} pac.`,
    });
  }

  // Confirmação Recepção
  if (Boolean(prevShift.receptionConfirmed) !== Boolean(nextShift.receptionConfirmed)) {
    diffs.push({
      field: 'reception',
      label: 'Presença Recepção',
      from: prevShift.receptionConfirmed ? 'Confirmado' : 'Pendente',
      to: nextShift.receptionConfirmed ? 'Confirmado' : 'Pendente',
    });
  }

  // Motivo de Falta
  if (!prevShift.absenceReason && nextShift.absenceReason) {
    diffs.push({
      field: 'absenceReason',
      label: 'Motivo da Falta',
      from: 'Nenhum',
      to: nextShift.absenceReason,
    });
  }

  return diffs;
}
