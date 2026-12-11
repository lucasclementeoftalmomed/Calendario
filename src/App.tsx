/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Header } from './components/Header';
import { CalendarView } from './components/CalendarView';
import { MultiUnitMatrix } from './components/MultiUnitMatrix';
import { CoverageCenter } from './components/CoverageCenter';
import { ReportsView } from './components/ReportsView';
import { ProfessionalsManager } from './components/ProfessionalsManager';
import { DashboardView } from './components/DashboardView';
import { FinancialManager } from './components/FinancialManager';
import { AuditHistoryView } from './components/AuditHistoryView';
import { UnitsManagerView } from './components/UnitsManagerView';
import { SettingsView } from './components/SettingsView';
import { BulkSchedulerModal } from './components/BulkSchedulerModal';
import { ClinicShareModal } from './components/ClinicShareModal';
import { ToastNotifications, ActiveToast } from './components/ToastNotifications';
import { StorageService } from './services/storage';
import { DayShift, Professional, Unit, UserRole, AppNotification, ShiftChangeDiff, ClinicHoliday, CopiedProviderData, NavigationTab, RoleType } from './types';
import { formatDateBR, formatCurrency, calculateShiftDiff, getShiftPeriodLabel, getShiftPeriodFull } from './utils/formatters';
import { AudioAlert } from './utils/audioAlert';

export default function App() {
  const [activeTab, setActiveTab] = useState<NavigationTab>('calendar');
  const [units, setUnits] = useState<Unit[]>(() => StorageService.getUnits());
  const [professionals, setProfessionals] = useState<Professional[]>(() => StorageService.getProfessionals());
  const [shifts, setShifts] = useState<DayShift[]>(() => StorageService.getShifts());
  const [holidays, setHolidays] = useState<ClinicHoliday[]>(() => StorageService.getHolidays());
  const [copiedProvider, setCopiedProvider] = useState<CopiedProviderData | null>(null);
  
  // Read unit from URL if accessed through clinic share link
  const [selectedUnitId, setSelectedUnitId] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      const p = new URLSearchParams(window.location.search);
      const u = p.get('unidade');
      if (u) return u;
    }
    return 'campo-limpo';
  });

  const [year, setYear] = useState<number>(() => new Date().getFullYear());
  const [month, setMonth] = useState<number>(() => new Date().getMonth() + 1);
  const [isBulkSchedulerOpen, setIsBulkSchedulerOpen] = useState(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);

  // Edição liberada para todos sem necessidade de login ou senha
  const [currentUserEmail, setCurrentUserEmail] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      const p = new URLSearchParams(window.location.search);
      const userParam = p.get('usuario') || p.get('user');
      if (userParam) return userParam.toLowerCase().trim();
      const modo = p.get('modo');
      if (modo === 'recepcao' || modo === 'visualizacao') return 'recepcao@clinicaoftalmomed.com.br';
      if (modo === 'clinica' || modo === 'admin') return 'admin@clinicaoftalmomed.com.br';
    }
    return StorageService.getActiveUserEmail();
  });

  // Todos os usuários possuem acesso completo de edição por padrão (exceto se alternarem manualmente para Modo Visualização Unidade)
  const isAuthorizedAdmin = useMemo(() => {
    return currentUserEmail !== 'recepcao@clinicaoftalmomed.com.br';
  }, [currentUserEmail]);

  const currentUserRole: UserRole = isAuthorizedAdmin ? 'admin' : 'recepcao';

  // Enforce view limit only if explicitly in reception view-only mode
  useEffect(() => {
    const allowedForReception: NavigationTab[] = ['dashboard', 'calendar', 'coverage', 'history'];
    if (!isAuthorizedAdmin && !allowedForReception.includes(activeTab)) {
      setActiveTab('dashboard');
    }
  }, [isAuthorizedAdmin, activeTab]);

  const getAuthorDisplayName = (email: string) => {
    const clean = email.trim().toLowerCase();
    if (clean === 'lucas.clemente@clinicaoftalmomed.com.br') return 'Lucas Clemente';
    if (clean === 'stefanie.jardim@clinicaoftalmomed.com.br') return 'Stefanie Jardim';
    if (clean === 'admin@clinicaoftalmomed.com.br' || !clean) return 'Usuário OftalmoMed';
    if (clean === 'recepcao@clinicaoftalmomed.com.br') return 'Recepção';
    return clean.split('@')[0];
  };

  const handleSelectUser = (email: string) => {
    const clean = email.trim().toLowerCase() || 'admin@clinicaoftalmomed.com.br';
    setCurrentUserEmail(clean);
    StorageService.setActiveUserEmail(clean);

    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('usuario', clean);
      if (clean !== 'recepcao@clinicaoftalmomed.com.br') {
        url.searchParams.set('modo', 'admin');
      } else {
        url.searchParams.set('modo', 'recepcao');
      }
      window.history.replaceState({}, '', url.toString());
    }

    if (clean === 'recepcao@clinicaoftalmomed.com.br') {
      const allowedForReception: NavigationTab[] = ['dashboard', 'calendar', 'coverage', 'history'];
      if (!allowedForReception.includes(activeTab)) {
        setActiveTab('dashboard');
      }
    }
  };

  const handleAdminAuthenticated = (adminEmail: string) => {
    const clean = (adminEmail || 'admin@clinicaoftalmomed.com.br').trim().toLowerCase();
    handleSelectUser(clean);
  };

  const handleLogoutAdmin = () => {
    handleSelectUser('recepcao@clinicaoftalmomed.com.br');
  };

  // Notification & Toast Alerts System (Recepção & Admins)
  const [notifications, setNotifications] = useState<AppNotification[]>(() => StorageService.getNotifications());
  const [activeToasts, setActiveToasts] = useState<ActiveToast[]>([]);

  const addToast = useCallback((notif: AppNotification) => {
    AudioAlert.play(notif.type === 'coverage_request' ? 'coverage_request' : 'admin_scale_change');
    const toastId = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const durationMs = 7000;
    const newToast: ActiveToast = {
      ...notif,
      toastId,
      durationMs,
      addedAt: Date.now(),
    };

    setActiveToasts(prev => [newToast, ...prev].slice(0, 4));

    setTimeout(() => {
      setActiveToasts(prev => prev.filter(t => t.toastId !== toastId));
    }, durationMs);
  }, []);

  const handleDismissToast = (toastId: string) => {
    setActiveToasts(prev => prev.filter(t => t.toastId !== toastId));
  };

  const handleNotificationAction = (notification: AppNotification) => {
    if (notification.action) {
      if (notification.action.tab === 'coverage') {
        setActiveTab('coverage');
      } else if (notification.action.tab === 'calendar') {
        if (notification.action.unitId) {
          setSelectedUnitId(notification.action.unitId);
        }
        if (notification.action.date) {
          const [y, m] = notification.action.date.split('-').map(Number);
          if (y && m) {
            setYear(y);
            setMonth(m);
          }
        }
        setActiveTab('calendar');
      }
    }
  };

  // Synchronize notifications across tabs and internal events
  useEffect(() => {
    const handleLocalEvent = (e: Event) => {
      const customEvt = e as CustomEvent<AppNotification>;
      if (customEvt.detail) {
        setNotifications(StorageService.getNotifications());
        addToast(customEvt.detail);
      }
    };

    const handleStorageEvent = (e: StorageEvent) => {
      if (e.key === 'oftalmomed_notification_ping_v1' && e.newValue) {
        try {
          const notif: AppNotification = JSON.parse(e.newValue);
          setNotifications(StorageService.getNotifications());
          addToast(notif);
        } catch {
          // ignore
        }
      }
    };

    window.addEventListener('oftalmomed_notification_event', handleLocalEvent);
    window.addEventListener('storage', handleStorageEvent);

    return () => {
      window.removeEventListener('oftalmomed_notification_event', handleLocalEvent);
      window.removeEventListener('storage', handleStorageEvent);
    };
  }, [addToast]);

  const handleMarkNotificationAsRead = (id: string) => {
    const updated = StorageService.markNotificationAsRead(id);
    setNotifications([...updated]);
  };

  const handleMarkAllNotificationsAsRead = () => {
    const updated = StorageService.markAllNotificationsAsRead();
    setNotifications([...updated]);
  };

  const handleClearNotifications = () => {
    StorageService.clearNotifications();
    setNotifications([]);
  };

  const handleSimulateCoverageAlert = () => {
    StorageService.addNotification({
      type: 'coverage_request',
      title: '🚨 Falta Comunicada: Lapa',
      message: 'Dra. Gabriela Vasconcelos ausente em 14/10/2026. Vaga aberta para cobertura.',
      unitId: 'lapa',
      unitName: 'Lapa',
      date: '2026-10-14',
      priority: 'urgent',
      changes: [
        { field: 'status', label: 'Status', from: 'Escalado', to: 'Falta / Ausente' },
        { field: 'professional', label: 'Prestador', from: 'Dra. Gabriela Vasconcelos', to: 'Vaga Aberta' },
        { field: 'period', label: 'Horário', from: '-', to: 'Integral: 09h às 17h30 (pausa 30m)' },
        { field: 'absenceReason', label: 'Motivo', from: '-', to: 'Imprevisto pessoal informado' },
      ],
      action: {
        label: 'Ver Coberturas',
        tab: 'coverage',
        unitId: 'lapa',
        date: '2026-10-14',
      },
    });
  };

  const handleSimulateAdminChangeAlert = () => {
    const adminName = currentUserEmail === 'lucas.clemente@clinicaoftalmomed.com.br' ? 'Lucas Clemente' : currentUserEmail === 'stefanie.jardim@clinicaoftalmomed.com.br' ? 'Stefanie Jardim' : 'Lucas Clemente';
    StorageService.addNotification({
      type: 'admin_scale_change',
      title: `✏️ Alteração na Escala: Santo Amaro`,
      message: `Dr. Roberto Alves ➔ Dra. Juliana Mendes · Diária: R$ 1.200 ➔ R$ 1.350`,
      unitId: 'santo-amaro',
      unitName: 'Santo Amaro',
      date: '2026-10-16',
      authorName: adminName,
      priority: 'high',
      changes: [
        { field: 'professional', label: 'Prestador', from: 'Dr. Roberto Alves', to: 'Dra. Juliana Mendes' },
        { field: 'dailyRate', label: 'Valor da Diária', from: 'R$ 1.200,00', to: 'R$ 1.350,00' },
        { field: 'period', label: 'Horário', from: '1º Período (09h-13h)', to: 'Integral (09h às 17h30)' },
      ],
      action: {
        label: 'Ver no Calendário',
        tab: 'calendar',
        unitId: 'santo-amaro',
        date: '2026-10-16',
      },
    });
  };

  // Compute urgent alerts (absence or vacant shifts)
  const urgentAlertsCount = useMemo(() => {
    return shifts.filter(s => s.status === 'ausente' || s.status === 'sem_prestador').length;
  }, [shifts]);

  // Handlers
  const handleSaveShift = (shift: DayShift) => {
    const prevShift = shifts.find(s => s.id === shift.id);
    const unit = units.find(u => u.id === shift.unitId);
    const unitName = unit ? unit.name : shift.unitId;
    const adminName = getAuthorDisplayName(currentUserEmail);

    const updated = StorageService.saveShift(shift);
    setShifts([...updated]);

    // Check Trigger 1: Nova Solicitação de Cobertura Criada
    if ((shift.status === 'ausente' || shift.status === 'sem_prestador') && (!prevShift || (prevShift.status !== 'ausente' && prevShift.status !== 'sem_prestador'))) {
      const coverageDiffs: ShiftChangeDiff[] = [
        { field: 'status', label: 'Status', from: prevShift ? prevShift.status : 'Escalado', to: 'Falta / Ausente' },
        { field: 'professional', label: 'Prestador', from: '-', to: shift.professionalName || 'Vaga Aberta' },
        { field: 'period', label: 'Horário', from: '-', to: getShiftPeriodLabel(shift.period) },
        ...(shift.absenceReason ? [{ field: 'absenceReason', label: 'Motivo', from: '-', to: shift.absenceReason }] : []),
      ];

      StorageService.addNotification({
        type: 'coverage_request',
        title: `🚨 Cobertura Urgente: ${unitName}`,
        message: `${shift.professionalName || 'Prestador'} faltou (${formatDateBR(shift.date)}). Cobertura necessária!`,
        changes: coverageDiffs,
        unitId: shift.unitId,
        unitName,
        date: shift.date,
        shiftId: shift.id,
        priority: 'urgent',
        action: {
          label: 'Abrir Coberturas',
          tab: 'coverage',
          unitId: shift.unitId,
          date: shift.date,
        },
      });
      return;
    }

    // Check Trigger 2: Alteração na escala por um administrador
    if (isAuthorizedAdmin && shift.status !== 'ausente') {
      const isNew = !prevShift;
      const diffs = calculateShiftDiff(prevShift, shift);

      const changeSummary = diffs.length > 0 
        ? diffs.map(d => `${d.label}: ${d.from} ➔ ${d.to}`).join(' · ')
        : `Escala de ${shift.professionalName} atualizada.`;

      StorageService.addNotification({
        type: 'admin_scale_change',
        title: isNew ? `📅 Nova Escala: ${unitName}` : `✏️ Escala Alterada: ${unitName}`,
        message: isNew 
          ? `${shift.professionalName} · ${getShiftPeriodLabel(shift.period)} · ${formatDateBR(shift.date)}`
          : changeSummary,
        changes: diffs,
        unitId: shift.unitId,
        unitName,
        date: shift.date,
        shiftId: shift.id,
        authorEmail: currentUserEmail,
        authorName: adminName,
        priority: 'high',
        action: {
          label: 'Ver no Calendário',
          tab: 'calendar',
          unitId: shift.unitId,
          date: shift.date,
        },
      });
    }
  };

  const handleDeleteShift = (shiftId: string) => {
    const target = shifts.find(s => s.id === shiftId);
    const unit = target ? units.find(u => u.id === target.unitId) : undefined;
    const unitName = unit ? unit.name : 'Unidade';
    const adminName = getAuthorDisplayName(currentUserEmail);

    const updated = StorageService.deleteShift(shiftId);
    setShifts([...updated]);

    StorageService.addNotification({
      type: 'admin_delete_shift',
      title: `🗑️ Escala Excluída: ${unitName}`,
      message: `${target?.professionalName || 'Prestador'} removido do plantão de ${target ? formatDateBR(target.date) : ''}.`,
      changes: [
        { field: 'professional', label: 'Prestador', from: target?.professionalName || 'Prestador', to: 'Excluído da escala' },
        { field: 'date', label: 'Data', from: target ? formatDateBR(target.date) : '-', to: 'Sem plantão' },
        { field: 'admin', label: 'Excluído por', from: '-', to: adminName },
      ],
      unitId: target?.unitId,
      unitName,
      date: target?.date,
      authorEmail: currentUserEmail,
      authorName: adminName,
      priority: 'normal',
      action: {
        label: 'Ver no Calendário',
        tab: 'calendar',
        unitId: target?.unitId,
        date: target?.date,
      },
    });
  };

  const handleAssignCoverage = (shiftId: string, professional: Professional, rate?: number) => {
    const target = shifts.find(s => s.id === shiftId);
    const unit = target ? units.find(u => u.id === target.unitId) : undefined;
    const unitName = unit ? unit.name : 'Unidade';
    const adminName = currentUserEmail === 'lucas.clemente@clinicaoftalmomed.com.br' ? 'Lucas Clemente' : currentUserEmail === 'stefanie.jardim@clinicaoftalmomed.com.br' ? 'Stefanie Jardim' : 'Coordenação Médica';
    const finalRate = rate || target?.dailyRate || professional.defaultRate;

    const updated = StorageService.assignCoverage(shiftId, professional, rate);
    setShifts([...updated]);

    StorageService.addNotification({
      type: 'admin_coverage_assign',
      title: `✅ Cobertura Confirmada: ${unitName}`,
      message: `${professional.name} assumiu a cobertura em ${unitName} (${target ? formatDateBR(target.date) : ''}).`,
      changes: [
        { field: 'status', label: 'Status', from: 'Falta / Ausente', to: 'Cobertura Confirmada' },
        { field: 'substitute', label: 'Substituto', from: target?.professionalName || 'Vaga Aberta', to: professional.name },
        { field: 'rate', label: 'Valor da Diária', from: formatCurrency(target?.dailyRate || 0), to: formatCurrency(finalRate) },
        { field: 'period', label: 'Horário', from: '-', to: getShiftPeriodLabel(target?.period) },
      ],
      unitId: target?.unitId,
      unitName,
      date: target?.date,
      shiftId,
      authorEmail: currentUserEmail,
      authorName: adminName,
      priority: 'high',
      action: {
        label: 'Ver no Calendário',
        tab: 'calendar',
        unitId: target?.unitId,
        date: target?.date,
      },
    });
  };

  const handleBulkSchedule = (newShifts: DayShift[]) => {
    const targetUnit = units.find(u => u.id === newShifts[0]?.unitId);
    const unitName = targetUnit ? targetUnit.name : 'Unidade';
    const adminName = getAuthorDisplayName(currentUserEmail);
    const defaultPeriod = newShifts[0]?.period || 'integral';

    const updated = StorageService.bulkCreateShifts(newShifts);
    setShifts([...updated]);

    StorageService.addNotification({
      type: 'admin_bulk_schedule',
      title: `📋 Escala em Lote: ${unitName}`,
      message: `${newShifts.length} plantões gerados por ${adminName}.`,
      changes: [
        { field: 'quantity', label: 'Plantões Criados', from: '0', to: `${newShifts.length} plantões` },
        { field: 'period', label: 'Horário', from: '-', to: getShiftPeriodFull(defaultPeriod) },
        { field: 'admin', label: 'Responsável', from: '-', to: adminName },
      ],
      unitId: targetUnit?.id,
      unitName,
      authorEmail: currentUserEmail,
      authorName: adminName,
      priority: 'high',
      action: {
        label: 'Ver no Calendário',
        tab: 'calendar',
        unitId: targetUnit?.id,
      },
    });
  };

  const handleSaveProfessional = (prof: Professional) => {
    const updated = StorageService.saveProfessional(prof);
    setProfessionals([...updated]);
  };

  const handleDeleteProfessional = (id: string) => {
    const updated = StorageService.deleteProfessional(id);
    setProfessionals([...updated]);
  };

  // Holiday handlers (Feriados - Não irá abrir - Cor Roxa)
  const handleToggleHoliday = (date: string, name?: string, unitId?: string) => {
    const result = StorageService.toggleHoliday(date, name, unitId);
    setHolidays([...result.holidays]);
    const unit = unitId ? units.find(u => u.id === unitId) : undefined;
    const unitLabel = unit ? unit.name : 'Todas as Unidades';
    
    if (result.isHoliday) {
      StorageService.addNotification({
        type: 'admin_scale_change',
        title: `🟣 Feriado: ${unitLabel}`,
        message: `${name || 'Feriado'} em ${formatDateBR(date)} (Unidade não irá abrir).`,
        unitId,
        unitName: unitLabel,
        date,
        priority: 'normal',
        changes: [
          { field: 'holiday', label: 'Feriado', from: 'Atendimento Normal', to: `${name || 'Feriado'} (Não irá abrir)` },
        ],
      });
    }
  };

  const handleSaveHoliday = (holiday: ClinicHoliday) => {
    const updated = StorageService.saveHoliday(holiday);
    setHolidays([...updated]);
  };

  const handleDeleteHoliday = (id: string) => {
    const updated = StorageService.deleteHoliday(id);
    setHolidays([...updated]);
  };

  // Provider Copy & Paste handlers (Copiar prestador e colar em um ou vários dias)
  const handleCopyProvider = (data: CopiedProviderData) => {
    setCopiedProvider(data);
  };

  const handleClearCopiedProvider = () => {
    setCopiedProvider(null);
  };

  const handlePasteProvider = (date: string, unitId: string) => {
    if (!copiedProvider) return;
    const existing = shifts.find(s => s.unitId === unitId && s.date === date && s.role === copiedProvider.role);

    const targetShift: DayShift = existing ? {
      ...existing,
      professionalId: copiedProvider.professionalId,
      professionalName: copiedProvider.professionalName,
      crmCroo: copiedProvider.crmCroo,
      role: copiedProvider.role,
      period: copiedProvider.period,
      dailyRate: copiedProvider.dailyRate,
      baseDailyRate: copiedProvider.baseDailyRate || copiedProvider.dailyRate,
      status: 'escalado',
      receptionConfirmed: false,
    } : {
      id: `shift-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      unitId,
      date,
      role: copiedProvider.role,
      professionalId: copiedProvider.professionalId,
      professionalName: copiedProvider.professionalName,
      crmCroo: copiedProvider.crmCroo,
      period: copiedProvider.period,
      status: 'escalado',
      dailyRate: copiedProvider.dailyRate,
      baseDailyRate: copiedProvider.baseDailyRate || copiedProvider.dailyRate,
      attendancesCount: 0,
      paymentStatus: 'pendente',
      receptionConfirmed: false,
    };

    handleSaveShift(targetShift);
  };

  const handleBatchPasteProvider = (dates: string[], unitId: string) => {
    if (!copiedProvider || dates.length === 0) return;
    const unit = units.find(u => u.id === unitId);
    const unitName = unit ? unit.name : 'Unidade';
    const adminName = currentUserEmail === 'lucas.clemente@clinicaoftalmomed.com.br' ? 'Lucas Clemente' : currentUserEmail === 'stefanie.jardim@clinicaoftalmomed.com.br' ? 'Stefanie Jardim' : 'Administrador OftalmoMed';

    const newShifts: DayShift[] = dates.map(d => {
      const existing = shifts.find(s => s.unitId === unitId && s.date === d && s.role === copiedProvider.role);
      if (existing) {
        return {
          ...existing,
          professionalId: copiedProvider.professionalId,
          professionalName: copiedProvider.professionalName,
          crmCroo: copiedProvider.crmCroo,
          period: copiedProvider.period,
          dailyRate: copiedProvider.dailyRate,
          baseDailyRate: copiedProvider.baseDailyRate || copiedProvider.dailyRate,
          status: 'escalado',
          receptionConfirmed: false,
        };
      }
      return {
        id: `shift-${Date.now()}-${Math.random().toString(36).slice(2, 6)}-${d}`,
        unitId,
        date: d,
        role: copiedProvider.role,
        professionalId: copiedProvider.professionalId,
        professionalName: copiedProvider.professionalName,
        crmCroo: copiedProvider.crmCroo,
        period: copiedProvider.period,
        status: 'escalado',
        dailyRate: copiedProvider.dailyRate,
        baseDailyRate: copiedProvider.baseDailyRate || copiedProvider.dailyRate,
        attendancesCount: 0,
        paymentStatus: 'pendente',
        receptionConfirmed: false,
      };
    });

    const updated = StorageService.bulkCreateShifts(newShifts);
    setShifts([...updated]);

    StorageService.addNotification({
      type: 'admin_bulk_schedule',
      title: `📋 Prestador Colado: ${unitName}`,
      message: `${copiedProvider.professionalName} aplicado em ${dates.length} dias por ${adminName}.`,
      changes: [
        { field: 'professional', label: 'Prestador', from: '-', to: copiedProvider.professionalName },
        { field: 'quantity', label: 'Dias Escalados', from: '0', to: `${dates.length} dias aplicados` },
        { field: 'period', label: 'Horário', from: '-', to: getShiftPeriodLabel(copiedProvider.period) },
      ],
      unitId,
      unitName,
      authorEmail: currentUserEmail,
      authorName: adminName,
      priority: 'high',
      action: {
        label: 'Ver no Calendário',
        tab: 'calendar',
        unitId,
      },
    });

    setCopiedProvider(null);
  };

  // Load sample demo data
  const handleResetData = () => {
    if (confirm('Deseja carregar dados de demonstração com médicos e escalas preenchidas para teste?')) {
      const { shifts: s, professionals: p, units: u } = StorageService.loadSampleData();
      setShifts([...s]);
      setProfessionals([...p]);
      setUnits([...u]);
    }
  };

  const handleOpenUnitCalendar = (unitId: string, dateStr: string) => {
    setSelectedUnitId(unitId);
    const [y, m] = dateStr.split('-').map(Number);
    setYear(y);
    setMonth(m);
    setActiveTab('calendar');
  };

  const handleBulkUpdateRates = (role: RoleType, newRate: number) => {
    const updated = professionals.map(p => {
      if (p.role === role) {
        return { ...p, defaultRate: newRate };
      }
      return p;
    });
    setProfessionals(updated);
    updated.forEach(p => StorageService.saveProfessional(p));
  };

  const handleAddHoliday = (date: string, name: string) => {
    const { holidays: updated } = StorageService.toggleHoliday(date, name);
    setHolidays(updated);
  };

  const handleRemoveHoliday = (id: string) => {
    const updated = StorageService.deleteHoliday(id);
    setHolidays(updated);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col text-slate-900 font-sans max-w-full overflow-x-hidden relative">
      {/* Visual Alert Toast Notifications Stack */}
      <ToastNotifications
        toasts={activeToasts}
        onDismiss={handleDismissToast}
        onActionClick={handleNotificationAction}
      />

      {/* Top Bar Navigation with OftalmoMed Branding, User Profile, and Notification Center */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        urgentAlertsCount={urgentAlertsCount}
        currentUserEmail={currentUserEmail}
        currentUserRole={currentUserRole}
        isAuthorizedAdmin={isAuthorizedAdmin}
        onSelectUser={handleSelectUser}
        onAdminAuthenticated={handleAdminAuthenticated}
        onLogoutAdmin={handleLogoutAdmin}
        onResetData={handleResetData}
        onOpenShareModal={() => setIsShareModalOpen(true)}
        professionalsCount={professionals.length}
        notifications={notifications}
        onMarkNotificationAsRead={handleMarkNotificationAsRead}
        onMarkAllNotificationsAsRead={handleMarkAllNotificationsAsRead}
        onClearNotifications={handleClearNotifications}
        onSelectNotification={handleNotificationAction}
        onSimulateCoverageAlert={handleSimulateCoverageAlert}
        onSimulateAdminChangeAlert={handleSimulateAdminChangeAlert}
      />

      {/* Main Container - max-w-7xl with strict zero-horizontal-scroll guarantees */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-6 overflow-x-hidden">
        {/* Dashboard Tab: Dual-Mode (Admin general vs Unidade clinic specific) */}
        {activeTab === 'dashboard' && (
          <DashboardView
            shifts={shifts}
            units={units}
            professionals={professionals}
            selectedUnitId={selectedUnitId}
            isAuthorizedAdmin={isAuthorizedAdmin}
            selectedMonth={month}
            selectedYear={year}
            onNavigateTab={setActiveTab}
            onSelectUnit={setSelectedUnitId}
            onSelectDate={(dateStr) => {
              const [y, m] = dateStr.split('-').map(Number);
              setYear(y);
              setMonth(m);
            }}
          />
        )}

        {/* Calendar View */}
        {activeTab === 'calendar' && (
          <CalendarView
            units={units}
            selectedUnitId={selectedUnitId}
            setSelectedUnitId={setSelectedUnitId}
            year={year}
            setYear={setYear}
            month={month}
            setMonth={setMonth}
            shifts={shifts}
            professionals={professionals}
            isAdminMode={isAuthorizedAdmin}
            isAuthorizedAdmin={isAuthorizedAdmin}
            currentUserRole={currentUserRole}
            currentUserEmail={currentUserEmail}
            onSaveShift={handleSaveShift}
            onDeleteShift={handleDeleteShift}
            onAssignCoverage={handleAssignCoverage}
            onOpenBulkScheduler={() => setIsBulkSchedulerOpen(true)}
            onNavigateToCoverage={() => setActiveTab('coverage')}
            onOpenShareModal={() => setIsShareModalOpen(true)}
            onSaveProfessional={handleSaveProfessional}
            holidays={holidays}
            onToggleHoliday={handleToggleHoliday}
            onSaveHoliday={handleSaveHoliday}
            onDeleteHoliday={handleDeleteHoliday}
            copiedProvider={copiedProvider}
            onCopyProvider={handleCopyProvider}
            onClearCopiedProvider={handleClearCopiedProvider}
            onPasteProvider={handlePasteProvider}
            onBatchPasteProvider={handleBatchPasteProvider}
          />
        )}

        {/* Matrix Tab: Only for Authorized Admins */}
        {activeTab === 'matrix' && isAuthorizedAdmin && (
          <MultiUnitMatrix
            units={units}
            shifts={shifts}
            professionals={professionals}
            holidays={holidays}
            isAdminMode={isAuthorizedAdmin}
            onSaveShift={handleSaveShift}
            onDeleteShift={handleDeleteShift}
            onAssignCoverage={handleAssignCoverage}
            onSelectUnitCalendar={(unitId) => {
              setSelectedUnitId(unitId);
              setActiveTab('calendar');
            }}
          />
        )}

        {/* Coverage Center: Visible to both Reception and Admins */}
        {activeTab === 'coverage' && (
          <CoverageCenter
            shifts={shifts}
            units={units}
            professionals={professionals}
            onAssignCoverage={handleAssignCoverage}
            onSaveShift={handleSaveShift}
            onOpenUnitCalendar={handleOpenUnitCalendar}
          />
        )}

        {/* Financial Tab: Only for Authorized Admins */}
        {activeTab === 'financial' && isAuthorizedAdmin && (
          <FinancialManager
            shifts={shifts}
            units={units}
            professionals={professionals}
            currentUserEmail={currentUserEmail}
            selectedMonth={month}
            selectedYear={year}
            onUpdateShift={handleSaveShift}
          />
        )}

        {/* Reports Tab: Only for Authorized Admins */}
        {activeTab === 'reports' && isAuthorizedAdmin && (
          <ReportsView
            shifts={shifts}
            units={units}
            year={year}
            setYear={setYear}
            month={month}
            setMonth={setMonth}
          />
        )}

        {/* Professionals Tab: Only for Authorized Admins */}
        {activeTab === 'professionals' && isAuthorizedAdmin && (
          <ProfessionalsManager
            professionals={professionals}
            currentUserEmail={currentUserEmail}
            isAuthorizedAdmin={isAuthorizedAdmin}
            onSaveProfessional={handleSaveProfessional}
            onDeleteProfessional={handleDeleteProfessional}
            onBulkUpdateRates={handleBulkUpdateRates}
          />
        )}

        {/* Audit History Tab */}
        {activeTab === 'history' && (
          <AuditHistoryView currentUserEmail={currentUserEmail} />
        )}

        {/* Units Directory Tab */}
        {activeTab === 'units' && (
          <UnitsManagerView
            units={units}
            selectedUnitId={selectedUnitId}
            isAuthorizedAdmin={isAuthorizedAdmin}
            onSelectUnit={setSelectedUnitId}
            onNavigateToCalendar={() => setActiveTab('calendar')}
          />
        )}

        {/* Settings Tab: Only for Authorized Admins */}
        {activeTab === 'settings' && isAuthorizedAdmin && (
          <SettingsView
            currentUserEmail={currentUserEmail}
            isAuthorizedAdmin={isAuthorizedAdmin}
            holidays={holidays}
            onAddHoliday={handleAddHoliday}
            onRemoveHoliday={handleRemoveHoliday}
          />
        )}
      </main>

      {/* Bulk Recurrence Scheduler Modal (Admin Only) */}
      {isBulkSchedulerOpen && isAuthorizedAdmin && (
        <BulkSchedulerModal
          isOpen={true}
          onClose={() => setIsBulkSchedulerOpen(false)}
          units={units}
          professionals={professionals}
          defaultUnitId={selectedUnitId}
          onBulkSchedule={handleBulkSchedule}
        />
      )}

      {/* Share Calendar Link for Clinics */}
      <ClinicShareModal
        isOpen={isShareModalOpen}
        onClose={() => setIsShareModalOpen(false)}
        units={units}
        currentUnitId={selectedUnitId}
      />

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-4 mt-auto w-full">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-2">
          <div className="flex items-center gap-2">
            <span className="font-bold text-[#533082]">Clínica OftalmoMed</span>
            <span>·</span>
            <span>Gestão Centralizada de Escalas para 29 Unidades</span>
          </div>
          <div className="text-slate-400">
            Oftalmologia · Optometria · Confirmação Recepção · Controle Financeiro
          </div>
        </div>
      </footer>
    </div>
  );
}
