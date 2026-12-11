import { Professional, DayShift } from '../types';
import { CLINIC_UNITS } from './units';

export const INITIAL_PROFESSIONALS: Professional[] = [
  // Oftalmologistas
  {
    id: 'prof-oft-1',
    name: 'Dr. Roberto Albuquerque',
    role: 'oftalmologista',
    crmCroo: 'CRM 145892-SP',
    phone: '(11) 98712-4401',
    defaultRate: 1350,
    color: '#0284c7', // Sky 600
    active: true,
  },
  {
    id: 'prof-oft-2',
    name: 'Dra. Camila Takahashi',
    role: 'oftalmologista',
    crmCroo: 'CRM 168201-SP',
    phone: '(11) 99123-5582',
    defaultRate: 1400,
    color: '#2563eb', // Blue 600
    active: true,
  },
  {
    id: 'prof-oft-3',
    name: 'Dr. Felipe Siqueira',
    role: 'oftalmologista',
    crmCroo: 'CRM 139402-SP',
    phone: '(11) 97455-8910',
    defaultRate: 1300,
    color: '#4f46e5', // Indigo 600
    active: true,
  },
  {
    id: 'prof-oft-4',
    name: 'Dra. Mariana Fagundes',
    role: 'oftalmologista',
    crmCroo: 'CRM 182330-SP',
    phone: '(11) 98210-9943',
    defaultRate: 1350,
    color: '#0891b2', // Cyan 600
    active: true,
  },
  {
    id: 'prof-oft-5',
    name: 'Dr. André Leão',
    role: 'oftalmologista',
    crmCroo: 'CRM 155981-SP',
    phone: '(11) 99344-1120',
    defaultRate: 1300,
    color: '#1d4ed8', // Darker Blue
    active: true,
  },
  {
    id: 'prof-oft-6',
    name: 'Dra. Beatriz Nogueira',
    role: 'oftalmologista',
    crmCroo: 'CRM 172900-SP',
    phone: '(11) 98855-3341',
    defaultRate: 1450,
    color: '#0369a1', // Sky 700
    active: true,
  },
  {
    id: 'prof-oft-7',
    name: 'Dr. Leonardo Prado',
    role: 'oftalmologista',
    crmCroo: 'CRM 191244-SP',
    phone: '(11) 97109-8877',
    defaultRate: 1300,
    color: '#3b82f6', // Light Blue
    active: true,
  },

  // Optometristas
  {
    id: 'prof-opt-1',
    name: 'Opt. Lucas Santos',
    role: 'optometrista',
    crmCroo: 'CROO 4521-SP',
    phone: '(11) 96541-2299',
    defaultRate: 450,
    color: '#059669', // Emerald 600
    active: true,
  },
  {
    id: 'prof-opt-2',
    name: 'Opt. Gabriela Rocha',
    role: 'optometrista',
    crmCroo: 'CROO 3982-SP',
    phone: '(11) 97890-1234',
    defaultRate: 450,
    color: '#0d9488', // Teal 600
    active: true,
  },
  {
    id: 'prof-opt-3',
    name: 'Opt. Carlos Eduardo Silva',
    role: 'optometrista',
    crmCroo: 'CROO 5104-SP',
    phone: '(11) 98456-7890',
    defaultRate: 450,
    color: '#10b981', // Emerald 500
    active: true,
  },
  {
    id: 'prof-opt-4',
    name: 'Opt. Priscila Mendes',
    role: 'optometrista',
    crmCroo: 'CROO 4820-SP',
    phone: '(11) 99876-5432',
    defaultRate: 450,
    color: '#14b8a6', // Teal 500
    active: true,
  },
  {
    id: 'prof-opt-5',
    name: 'Opt. Vanessa Ribeiro',
    role: 'optometrista',
    crmCroo: 'CROO 3871-SP',
    phone: '(11) 96321-7890',
    defaultRate: 450,
    color: '#047857', // Emerald 700
    active: true,
  },
  {
    id: 'prof-opt-6',
    name: 'Opt. Marcelo Dantas',
    role: 'optometrista',
    crmCroo: 'CROO 5290-SP',
    phone: '(11) 97788-9900',
    defaultRate: 450,
    color: '#0f766e', // Teal 700
    active: true,
  },
];

// Helper to generate seed shifts across October and adjacent months of 2026
export function generateInitialShifts(): DayShift[] {
  const shifts: DayShift[] = [];
  const oftList = INITIAL_PROFESSIONALS.filter(p => p.role === 'oftalmologista');
  const optList = INITIAL_PROFESSIONALS.filter(p => p.role === 'optometrista');

  const currentYear = 2026;
  const currentMonth = 10; // Outubro 2026

  // We generate a realistic dataset across the 29 units for October 2026
  // Days 1 to 31
  let shiftIdCounter = 1000;

  CLINIC_UNITS.forEach((unit, unitIndex) => {
    // Each unit operates Monday to Saturday (1 to 6)
    for (let day = 1; day <= 31; day++) {
      const dateStr = `${currentYear}-${String(currentMonth).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const dateObj = new Date(currentYear, currentMonth - 1, day);
      const dayOfWeek = dateObj.getDay(); // 0 is Sun, 6 is Sat

      // Skip Sunday for most regular shifts
      if (dayOfWeek === 0) continue;

      const isPast = day < 13;
      const isToday = day === 13;
      const isNearFuture = day >= 13 && day <= 17;

      // Unidades que têm Ambos no mesmo dia:
      // Exemplo: Unidades de alta demanda (Jardins, Santo Amaro, Lapa, São Miguel 1, Guarulhos - Gabinete, Campo Limpo, São Bernardo)
      // têm ambos com frequência (Oftalmo + Opto)
      const hasBothOnThisDay = (unitIndex % 3 === 0) || (unit.id === 'jardins' || unit.id === 'santo-amaro' || unit.id === 'lapa');

      // 1. Escalando Oftalmologista
      const oftIndex = (unitIndex + day) % oftList.length;
      const oft = oftList[oftIndex];

      // Caso especial de ausência / alerta para testar a notificação de falta
      const isOftAbsence = (unit.id === 'carapicuiba' && day === 14) || 
                           (unit.id === 'santo-andre' && day === 15) ||
                           (unit.id === 'heliopolis' && day === 13);

      const isOptAbsence = (unit.id === 'itu' && day === 14) ||
                           (unit.id === 'merces' && day === 16);

      // Unidade vaga / sem prestador
      const isVacant = (unit.id === 'zaira' && day === 15) || 
                       (unit.id === 'sao-mateus-ii' && day === 16) ||
                       (unit.id === 'parque-independencia-jd-angela' && day === 17);

      if (!isVacant) {
        // Oftalmologista shift
        const attendances = isPast ? (26 + ((day * 3 + unitIndex) % 14)) : (isToday ? 18 : 0);
        shifts.push({
          id: `shift-${shiftIdCounter++}`,
          unitId: unit.id,
          date: dateStr,
          role: 'oftalmologista',
          professionalId: isOftAbsence ? oft.id : oft.id,
          professionalName: oft.name,
          crmCroo: oft.crmCroo,
          period: 'integral',
          status: isPast ? 'concluido' : (isOftAbsence ? 'ausente' : 'escalado'),
          dailyRate: unit.defaultDailyRateOftalmo,
          baseDailyRate: unit.defaultDailyRateOftalmo,
          attendancesCount: attendances,
          paymentStatus: isPast ? 'pago' : 'pendente',
          absenceReason: isOftAbsence ? 'Prestador comunicou imprevisto de saúde / cirurgia de emergência. Necessária cobertura urgente.' : undefined,
          coverageRequestedAt: isOftAbsence ? '2026-10-13 09:15' : undefined,
          notes: isPast ? 'Atendimento dentro da normalidade' : undefined,
        });

        // 2. Optometrista shift (se for unidade com ambos ou se o rodízio indicar)
        if (hasBothOnThisDay || (unitIndex % 2 === 1 && day % 2 === 0)) {
          const optIndex = (unitIndex * 2 + day) % optList.length;
          const opt = optList[optIndex];
          const optAttendances = isPast ? (18 + ((day * 2 + unitIndex) % 10)) : (isToday ? 14 : 0);

          shifts.push({
            id: `shift-${shiftIdCounter++}`,
            unitId: unit.id,
            date: dateStr,
            role: 'optometrista',
            professionalId: opt.id,
            professionalName: opt.name,
            crmCroo: opt.crmCroo,
            period: 'integral',
            status: isPast ? 'concluido' : (isOptAbsence ? 'ausente' : 'escalado'),
            dailyRate: unit.defaultDailyRateOpto,
            baseDailyRate: unit.defaultDailyRateOpto,
            attendancesCount: optAttendances,
            paymentStatus: isPast ? 'pago' : 'pendente',
            absenceReason: isOptAbsence ? 'Ausência informada pelo profissional: Congestionamento grave / transporte.' : undefined,
            coverageRequestedAt: isOptAbsence ? '2026-10-13 11:30' : undefined,
          });
        }
      } else {
        // Dia vago / sem prestador para alertar
        shifts.push({
          id: `shift-${shiftIdCounter++}`,
          unitId: unit.id,
          date: dateStr,
          role: 'oftalmologista',
          professionalId: '',
          professionalName: 'Nenhum prestador escalado',
          crmCroo: '-',
          period: 'integral',
          status: 'sem_prestador',
          dailyRate: unit.defaultDailyRateOftalmo,
          attendancesCount: 0,
          paymentStatus: 'pendente',
          absenceReason: 'Escala em aberto. Clínica estará aberta e necessita de médico.',
          notes: 'Atenção gerência: alocar prestador ou transferir demanda.',
        });
      }
    }
  });

  return shifts;
}
