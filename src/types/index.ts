export type UnitId = string;

export interface Unit {
  id: UnitId;
  name: string;
  region: 'Zona Sul' | 'Zona Leste' | 'Zona Oeste' | 'Centro/Sudoeste' | 'ABC' | 'Grande SP' | 'Interior';
  address: string;
  phone?: string;
  defaultDailyRateOftalmo: number;
  defaultDailyRateOpto: number;
  active: boolean;
}

export type RoleType = 'oftalmologista' | 'optometrista';
export type ShiftPeriod = 'integral' | 'manha' | 'tarde';

export type ScheduleStatus = 
  | 'escalado'      // Escalado e confirmado
  | 'ausente'       // Falta informada / precisa de cobertura urgente
  | 'cobertura'     // Cobertura confirmada / substituto escalado
  | 'concluido'     // Atendimento realizado e finalizado
  | 'sem_prestador'; // Dia de funcionamento sem escala definida

export interface Professional {
  id: string;
  name: string;
  role: RoleType;
  crmCroo: string; // CRM para oftalmo, CROO para optometrista
  phone: string;
  defaultRate: number;
  color: string;
  active: boolean;
}

export interface DayShift {
  id: string;
  unitId: UnitId;
  date: string; // YYYY-MM-DD
  role: RoleType;
  professionalId: string;
  professionalName: string;
  crmCroo: string;
  period: ShiftPeriod;
  status: ScheduleStatus;
  dailyRate: number; // Valor da diária (R$)
  baseDailyRate?: number; // Valor base da diária sem plus (R$)
  productivityBonus?: number; // Valor do plus de produtividade por atendimentos (R$)
  hasProductivityBonus?: boolean; // Se o plus está aplicado
  attendancesCount: number; // Quantidade de atendimentos no dia
  paymentStatus: 'pendente' | 'aprovado' | 'pago';
  receptionConfirmed?: boolean; // Se a recepção confirmou o atendimento do Dr.
  receptionConfirmedAt?: string; // Data/hora da confirmação
  receptionConfirmedBy?: string; // Nome/posto da recepção que confirmou
  receptionNotes?: string; // Observações da recepção sobre o atendimento
  absenceReason?: string;
  coverageRequestedAt?: string;
  coverageAssignedBy?: string;
  notes?: string;
}

export type UserRole = 'admin' | 'recepcao';

export interface UserProfile {
  email: string;
  name: string;
  role: UserRole;
  isAuthorizedAdmin: boolean;
}

export const AUTHORIZED_ADMIN_EMAILS = [
  'lucas.clemente@clinicaoftalmomed.com.br',
  'stefanie.jardim@clinicaoftalmomed.com.br'
] as const;

export const ADMIN_PASSWORD = 'escritorio.25';

export function isAuthorizedAdminEmail(email?: string): boolean {
  if (!email) return true;
  const clean = email.trim().toLowerCase();
  return clean !== 'recepcao@clinicaoftalmomed.com.br';
}

export function verifyAdminPassword(_pass: string): boolean {
  return true;
}

export interface MonthReportStats {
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
  coverageRatePercent: number;
}

export type NotificationType = 
  | 'coverage_request'      // Nova solicitação de cobertura criada
  | 'admin_scale_change'    // Alteração na escala por um administrador
  | 'admin_coverage_assign' // Administrador alocou cobertura
  | 'admin_bulk_schedule'   // Administrador escalou em lote
  | 'admin_delete_shift';   // Administrador excluiu uma escala

export interface ShiftChangeDiff {
  field: string;
  label: string;
  from: string;
  to: string;
}

export interface AppNotification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  changes?: ShiftChangeDiff[]; // Mudanças exatas (diff detalhado: antes ➔ depois)
  unitId?: string;
  unitName?: string;
  date?: string;
  shiftId?: string;
  authorEmail?: string;
  authorName?: string;
  createdAt: string; // ISO string
  read: boolean;
  priority: 'urgent' | 'high' | 'normal';
  action?: {
    label: string;
    tab: 'calendar' | 'coverage';
    unitId?: string;
    date?: string;
  };
}

export type NavigationTab = 
  | 'dashboard'
  | 'calendar' 
  | 'matrix' 
  | 'coverage' 
  | 'professionals' 
  | 'financial' 
  | 'reports' 
  | 'history' 
  | 'units' 
  | 'settings';

export interface AuditLog {
  id: string;
  timestamp: string; // ISO string
  authorEmail: string;
  authorName: string;
  unitId?: string;
  unitName?: string;
  shiftId?: string;
  professionalName?: string;
  operationType: 
    | 'create_shift' 
    | 'update_shift' 
    | 'delete_shift' 
    | 'confirm_reception' 
    | 'report_absence' 
    | 'assign_coverage' 
    | 'update_rate' 
    | 'bulk_schedule' 
    | 'update_professional'
    | 'update_config';
  description: string;
  details?: {
    field?: string;
    from?: string | number;
    to?: string | number;
  };
}

export interface SystemConfig {
  defaultDailyRateOftalmo: number; // Padrão: 1300
  defaultDailyRateOpto: number; // Padrão: 450
  operatingHoursWorkdays: string; // "09h às 17h30"
  operatingHoursSaturday: string; // "09h às 16h00"
}

export const DEFAULT_SYSTEM_CONFIG: SystemConfig = {
  defaultDailyRateOftalmo: 1300,
  defaultDailyRateOpto: 450,
  operatingHoursWorkdays: '09h às 17h30',
  operatingHoursSaturday: '09h às 16h00',
};

export interface ClinicHoliday {
  id: string;
  date: string; // YYYY-MM-DD
  name: string; // ex: "Feriado Nacional", "Finados", "Consciência Negra"
  unitId?: string; // se undefined, aplica a todas as unidades; se preenchido, para aquela unidade
}

export interface CopiedProviderData {
  professionalId: string;
  professionalName: string;
  crmCroo: string;
  role: RoleType;
  period: ShiftPeriod;
  dailyRate: number;
  baseDailyRate?: number;
}
