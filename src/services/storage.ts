import { DayShift, Professional, Unit, AppNotification, ClinicHoliday, SystemConfig, DEFAULT_SYSTEM_CONFIG, AuditLog } from '../types';
import { CLINIC_UNITS } from '../data/units';
import { INITIAL_PROFESSIONALS, generateInitialShifts } from '../data/mockData';

const SHIFTS_KEY = 'oftalmomed_shifts_v5_zero';
const PROFESSIONALS_KEY = 'oftalmomed_professionals_v5_zero';
const UNITS_KEY = 'oftalmomed_units_v6_official_addresses';
const NOTIFICATIONS_KEY = 'oftalmomed_notifications_v1';
const NOTIFICATION_PING_KEY = 'oftalmomed_notification_ping_v1';
const HOLIDAYS_KEY = 'oftalmomed_holidays_v2';
const CONFIG_KEY = 'oftalmomed_system_config_v1';
const AUDIT_LOGS_KEY = 'oftalmomed_audit_logs_v1';

export const INITIAL_HOLIDAYS_2026: ClinicHoliday[] = [
  { id: 'hol-1', date: '2026-01-01', name: 'Confraternização Universal' },
  { id: 'hol-2', date: '2026-02-17', name: 'Carnaval' },
  { id: 'hol-3', date: '2026-04-03', name: 'Sexta-feira Santa' },
  { id: 'hol-4', date: '2026-04-21', name: 'Tiradentes' },
  { id: 'hol-5', date: '2026-05-01', name: 'Dia do Trabalho' },
  { id: 'hol-6', date: '2026-06-04', name: 'Corpus Christi' },
  { id: 'hol-7', date: '2026-09-07', name: 'Independência do Brasil' },
  { id: 'hol-8', date: '2026-10-12', name: 'Nossa Sra. Aparecida' },
  { id: 'hol-9', date: '2026-11-02', name: 'Finados' },
  { id: 'hol-10', date: '2026-11-15', name: 'Proclamação da República' },
  { id: 'hol-11', date: '2026-11-20', name: 'Dia da Consciência Negra' },
  { id: 'hol-12', date: '2026-12-25', name: 'Natal' },
];

export class StorageService {
  static getUnits(): Unit[] {
    try {
      const data = localStorage.getItem(UNITS_KEY);
      if (!data) {
        localStorage.setItem(UNITS_KEY, JSON.stringify(CLINIC_UNITS));
        return CLINIC_UNITS;
      }
      const parsed: Unit[] = JSON.parse(data);
      // Ensure all 29 units always have the latest official addresses from clinicaoftalmomed.com.br
      const updated = CLINIC_UNITS.map(official => {
        const existing = parsed.find(u => u.id === official.id);
        if (!existing) return official;
        return {
          ...existing,
          address: official.address,
          phone: official.phone,
          name: official.name,
          region: official.region,
        };
      });
      localStorage.setItem(UNITS_KEY, JSON.stringify(updated));
      return updated;
    } catch {
      return CLINIC_UNITS;
    }
  }

  static getProfessionals(): Professional[] {
    try {
      const data = localStorage.getItem(PROFESSIONALS_KEY);
      if (!data) {
        // Starts with 0 prestadores as requested by the user
        localStorage.setItem(PROFESSIONALS_KEY, JSON.stringify([]));
        return [];
      }
      return JSON.parse(data);
    } catch {
      return [];
    }
  }

  static saveProfessional(prof: Professional): Professional[] {
    const list = this.getProfessionals();
    const index = list.findIndex(p => p.id === prof.id);
    if (index >= 0) {
      list[index] = prof;
    } else {
      list.push(prof);
    }
    localStorage.setItem(PROFESSIONALS_KEY, JSON.stringify(list));
    return list;
  }

  static deleteProfessional(id: string): Professional[] {
    const list = this.getProfessionals().filter(p => p.id !== id);
    localStorage.setItem(PROFESSIONALS_KEY, JSON.stringify(list));
    return list;
  }

  static getShifts(): DayShift[] {
    try {
      const data = localStorage.getItem(SHIFTS_KEY);
      if (!data) {
        // Starts with 0 shifts as requested by the user
        localStorage.setItem(SHIFTS_KEY, JSON.stringify([]));
        return [];
      }
      return JSON.parse(data);
    } catch {
      return [];
    }
  }

  static saveShift(shift: DayShift): DayShift[] {
    const list = this.getShifts();
    const index = list.findIndex(s => s.id === shift.id);
    if (index >= 0) {
      list[index] = shift;
    } else {
      list.push(shift);
    }
    localStorage.setItem(SHIFTS_KEY, JSON.stringify(list));
    return list;
  }

  static deleteShift(id: string): DayShift[] {
    const list = this.getShifts().filter(s => s.id !== id);
    localStorage.setItem(SHIFTS_KEY, JSON.stringify(list));
    return list;
  }

  static bulkCreateShifts(newShifts: DayShift[]): DayShift[] {
    const list = this.getShifts();
    newShifts.forEach(ns => {
      const idx = list.findIndex(s => s.unitId === ns.unitId && s.date === ns.date && s.role === ns.role && s.period === ns.period);
      if (idx >= 0) {
        list[idx] = { ...ns, id: list[idx].id };
      } else {
        list.push(ns);
      }
    });
    localStorage.setItem(SHIFTS_KEY, JSON.stringify(list));
    return list;
  }

  static assignCoverage(shiftId: string, professional: Professional, newRate?: number): DayShift[] {
    const list = this.getShifts();
    const target = list.find(s => s.id === shiftId);
    if (target) {
      target.professionalId = professional.id;
      target.professionalName = professional.name;
      target.crmCroo = professional.crmCroo;
      target.status = 'cobertura';
      if (newRate !== undefined && newRate > 0) {
        target.dailyRate = newRate;
      }
      target.coverageAssignedBy = 'Coordenação Médica';
      target.notes = (target.notes ? target.notes + ' | ' : '') + `Cobertura confirmada por ${professional.name} às ${new Date().toLocaleTimeString('pt-BR')}`;
      localStorage.setItem(SHIFTS_KEY, JSON.stringify(list));
    }
    return list;
  }

  static markAbsence(shiftId: string, reason: string): DayShift[] {
    const list = this.getShifts();
    const target = list.find(s => s.id === shiftId);
    if (target) {
      target.status = 'ausente';
      target.absenceReason = reason;
      target.coverageRequestedAt = new Date().toISOString();
      localStorage.setItem(SHIFTS_KEY, JSON.stringify(list));
    }
    return list;
  }

  static toggleReceptionConfirmation(shiftId: string, confirmed: boolean, by: string = 'Recepção', notes?: string): DayShift[] {
    const list = this.getShifts();
    const target = list.find(s => s.id === shiftId);
    if (target) {
      target.receptionConfirmed = confirmed;
      target.receptionConfirmedAt = confirmed ? new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) + ' - ' + new Date().toLocaleDateString('pt-BR') : undefined;
      target.receptionConfirmedBy = confirmed ? by : undefined;
      if (notes !== undefined) {
        target.receptionNotes = notes;
      }
      localStorage.setItem(SHIFTS_KEY, JSON.stringify(list));
    }
    return list;
  }

  static getActiveUserEmail(): string {
    try {
      return localStorage.getItem('oftalmomed_active_user_email_v2') || 'admin@clinicaoftalmomed.com.br';
    } catch {
      return 'admin@clinicaoftalmomed.com.br';
    }
  }

  static setActiveUserEmail(email: string): void {
    try {
      localStorage.setItem('oftalmomed_active_user_email_v2', email);
    } catch {
      // ignore
    }
  }

  static clearAllData(): { shifts: DayShift[]; professionals: Professional[]; units: Unit[] } {
    localStorage.setItem(SHIFTS_KEY, JSON.stringify([]));
    localStorage.setItem(PROFESSIONALS_KEY, JSON.stringify([]));
    return {
      shifts: [],
      professionals: [],
      units: this.getUnits(),
    };
  }

  static loadSampleData(): { shifts: DayShift[]; professionals: Professional[]; units: Unit[] } {
    const shifts = generateInitialShifts();
    localStorage.setItem(SHIFTS_KEY, JSON.stringify(shifts));
    localStorage.setItem(PROFESSIONALS_KEY, JSON.stringify(INITIAL_PROFESSIONALS));
    return {
      shifts,
      professionals: INITIAL_PROFESSIONALS,
      units: this.getUnits(),
    };
  }

  static resetToDefaults(): { shifts: DayShift[]; professionals: Professional[]; units: Unit[] } {
    return this.clearAllData();
  }

  // ==============================================================
  // NOTIFICATIONS (Visual alerts for reception & admin changes)
  // ==============================================================
  static getNotifications(): AppNotification[] {
    try {
      const data = localStorage.getItem(NOTIFICATIONS_KEY);
      if (!data) return [];
      return JSON.parse(data);
    } catch {
      return [];
    }
  }

  static addNotification(notifData: Omit<AppNotification, 'id' | 'createdAt' | 'read'>): AppNotification {
    const list = this.getNotifications();
    const newNotif: AppNotification = {
      ...notifData,
      id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: new Date().toISOString(),
      read: false,
    };

    // Keep at most 50 recent notifications
    const updated = [newNotif, ...list].slice(0, 50);
    try {
      localStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(updated));
      // Ping key with timestamp to guarantee storage event triggers across browser tabs/windows
      localStorage.setItem(NOTIFICATION_PING_KEY, JSON.stringify({ ...newNotif, _t: Date.now() }));
    } catch {
      // ignore
    }

    // Also dispatch custom event for instant same-tab listeners
    if (typeof window !== 'undefined') {
      try {
        window.dispatchEvent(new CustomEvent('oftalmomed_notification_event', { detail: newNotif }));
      } catch {
        // ignore
      }
    }

    return newNotif;
  }

  static markNotificationAsRead(id: string): AppNotification[] {
    const list = this.getNotifications();
    const updated = list.map(n => n.id === id ? { ...n, read: true } : n);
    try {
      localStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(updated));
    } catch {
      // ignore
    }
    return updated;
  }

  static markAllNotificationsAsRead(): AppNotification[] {
    const list = this.getNotifications();
    const updated = list.map(n => ({ ...n, read: true }));
    try {
      localStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(updated));
    } catch {
      // ignore
    }
    return updated;
  }

  static clearNotifications(): void {
    try {
      localStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify([]));
    } catch {
      // ignore
    }
  }

  // ==============================================================
  // FERIADOS (Não irá abrir - Cor Roxa)
  // ==============================================================
  static getHolidays(): ClinicHoliday[] {
    try {
      const data = localStorage.getItem(HOLIDAYS_KEY);
      if (!data) {
        localStorage.setItem(HOLIDAYS_KEY, JSON.stringify(INITIAL_HOLIDAYS_2026));
        return INITIAL_HOLIDAYS_2026;
      }
      return JSON.parse(data);
    } catch {
      return INITIAL_HOLIDAYS_2026;
    }
  }

  static saveHoliday(holiday: ClinicHoliday): ClinicHoliday[] {
    const list = this.getHolidays();
    const index = list.findIndex(h => h.id === holiday.id || (h.date === holiday.date && h.unitId === holiday.unitId));
    if (index >= 0) {
      list[index] = holiday;
    } else {
      list.push(holiday);
    }
    try {
      localStorage.setItem(HOLIDAYS_KEY, JSON.stringify(list));
    } catch {
      // ignore
    }
    return list;
  }

  static deleteHoliday(idOrDate: string, unitId?: string): ClinicHoliday[] {
    let list = this.getHolidays();
    list = list.filter(h => h.id !== idOrDate && !(h.date === idOrDate && (!unitId || h.unitId === unitId)));
    try {
      localStorage.setItem(HOLIDAYS_KEY, JSON.stringify(list));
    } catch {
      // ignore
    }
    return list;
  }

  static toggleHoliday(date: string, name: string = 'Feriado (Não irá abrir)', unitId?: string): { holidays: ClinicHoliday[]; isHoliday: boolean } {
    const list = this.getHolidays();
    const existingIndex = list.findIndex(h => h.date === date && (!h.unitId || h.unitId === unitId));

    let updatedList: ClinicHoliday[];
    let isHoliday: boolean;

    if (existingIndex >= 0) {
      // Remove holiday
      updatedList = list.filter((_, idx) => idx !== existingIndex);
      isHoliday = false;
    } else {
      // Add holiday
      const newHol: ClinicHoliday = {
        id: `hol-${Date.now()}`,
        date,
        name,
        unitId,
      };
      updatedList = [...list, newHol];
      isHoliday = true;
    }

    try {
      localStorage.setItem(HOLIDAYS_KEY, JSON.stringify(updatedList));
    } catch {
      // ignore
    }
    return { holidays: updatedList, isHoliday };
  }

  // ==============================================================
  // CONFIGURAÇÕES GERAIS (Valores padrão de diárias e horários)
  // ==============================================================
  static getConfig(): SystemConfig {
    try {
      const data = localStorage.getItem(CONFIG_KEY);
      if (!data) {
        localStorage.setItem(CONFIG_KEY, JSON.stringify(DEFAULT_SYSTEM_CONFIG));
        return DEFAULT_SYSTEM_CONFIG;
      }
      return { ...DEFAULT_SYSTEM_CONFIG, ...JSON.parse(data) };
    } catch {
      return DEFAULT_SYSTEM_CONFIG;
    }
  }

  static saveConfig(config: Partial<SystemConfig>): SystemConfig {
    const current = this.getConfig();
    const updated = { ...current, ...config };
    try {
      localStorage.setItem(CONFIG_KEY, JSON.stringify(updated));
    } catch {
      // ignore
    }
    return updated;
  }

  // ==============================================================
  // HISTÓRICO & AUDITORIA DE ALTERAÇÕES
  // ==============================================================
  static getAuditLogs(): AuditLog[] {
    try {
      const data = localStorage.getItem(AUDIT_LOGS_KEY);
      if (!data) return [];
      return JSON.parse(data);
    } catch {
      return [];
    }
  }

  static addAuditLog(entry: Omit<AuditLog, 'id' | 'timestamp'>): AuditLog {
    const list = this.getAuditLogs();
    const newLog: AuditLog = {
      ...entry,
      id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
    };
    const updated = [newLog, ...list].slice(0, 200); // keep 200 latest logs
    try {
      localStorage.setItem(AUDIT_LOGS_KEY, JSON.stringify(updated));
    } catch {
      // ignore
    }
    return newLog;
  }
}
