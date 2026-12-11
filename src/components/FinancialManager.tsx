import React, { useState, useMemo } from 'react';
import { 
  DollarSign, 
  Search, 
  Filter, 
  Download, 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  Building2, 
  Calendar, 
  User, 
  FileText, 
  Printer, 
  Check, 
  Edit3,
  Stethoscope,
  Eye,
  TrendingUp,
  CreditCard
} from 'lucide-react';
import { DayShift, Unit, Professional, RoleType } from '../types';
import { formatCurrency } from '../utils/formatters';
import { StorageService } from '../services/storage';

interface FinancialManagerProps {
  shifts: DayShift[];
  units: Unit[];
  professionals: Professional[];
  currentUserEmail: string;
  selectedMonth: number;
  selectedYear: number;
  onUpdateShift: (shift: DayShift) => void;
}

export const FinancialManager: React.FC<FinancialManagerProps> = ({
  shifts,
  units,
  professionals,
  currentUserEmail,
  selectedMonth,
  selectedYear,
  onUpdateShift,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedUnitFilter, setSelectedUnitFilter] = useState<string>('all');
  const [roleFilter, setRoleFilter] = useState<'all' | 'oftalmologista' | 'optometrista'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pendente' | 'aprovado' | 'pago'>('all');
  
  // Quick edit modal
  const [editingShift, setEditingShift] = useState<DayShift | null>(null);
  const [newRateValue, setNewRateValue] = useState<number>(0);

  // Month filter prefix
  const monthPrefix = `${selectedYear}-${String(selectedMonth).padStart(2, '0')}`;

  // Filtered shifts
  const monthShifts = useMemo(() => {
    return shifts.filter(s => s.date.startsWith(monthPrefix));
  }, [shifts, monthPrefix]);

  const filteredShifts = useMemo(() => {
    return monthShifts.filter(s => {
      const matchUnit = selectedUnitFilter === 'all' || s.unitId === selectedUnitFilter;
      const matchRole = roleFilter === 'all' || s.role === roleFilter;
      const matchStatus = statusFilter === 'all' || s.paymentStatus === statusFilter;
      const matchSearch = searchTerm === '' || 
        s.professionalName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.crmCroo.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.date.includes(searchTerm);
      return matchUnit && matchRole && matchStatus && matchSearch;
    });
  }, [monthShifts, selectedUnitFilter, roleFilter, statusFilter, searchTerm]);

  // Financial summary metrics
  const summary = useMemo(() => {
    const totalPredicted = monthShifts.reduce((acc, s) => acc + (s.dailyRate || 0), 0);
    const totalApproved = monthShifts.filter(s => s.paymentStatus === 'aprovado').reduce((acc, s) => acc + (s.dailyRate || 0), 0);
    const totalPaid = monthShifts.filter(s => s.paymentStatus === 'pago').reduce((acc, s) => acc + (s.dailyRate || 0), 0);
    const totalPending = monthShifts.filter(s => s.paymentStatus === 'pendente').reduce((acc, s) => acc + (s.dailyRate || 0), 0);
    const countTotal = monthShifts.length;
    const countPaid = monthShifts.filter(s => s.paymentStatus === 'pago').length;
    const countPending = monthShifts.filter(s => s.paymentStatus === 'pendente').length;

    return {
      totalPredicted,
      totalApproved,
      totalPaid,
      totalPending,
      countTotal,
      countPaid,
      countPending,
    };
  }, [monthShifts]);

  // Unit lookup helper
  const getUnitName = (unitId: string) => {
    const u = units.find(item => item.id === unitId);
    return u ? u.name : unitId;
  };

  const handleUpdatePaymentStatus = (shift: DayShift, newStatus: 'pendente' | 'aprovado' | 'pago') => {
    const updated: DayShift = {
      ...shift,
      paymentStatus: newStatus,
    };
    onUpdateShift(updated);

    StorageService.addAuditLog({
      authorEmail: currentUserEmail,
      authorName: currentUserEmail === 'lucas.clemente@clinicaoftalmomed.com.br' ? 'Lucas Clemente' : 'Administrador',
      unitId: shift.unitId,
      unitName: getUnitName(shift.unitId),
      shiftId: shift.id,
      professionalName: shift.professionalName,
      operationType: 'update_shift',
      description: `Alterou status financeiro do plantão de ${shift.professionalName} (${shift.date}) para: ${newStatus.toUpperCase()}`
    });
  };

  const handleOpenEditRate = (shift: DayShift) => {
    setEditingShift(shift);
    setNewRateValue(shift.dailyRate || 0);
  };

  const handleSaveCustomRate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingShift) return;

    const updated: DayShift = {
      ...editingShift,
      dailyRate: Number(newRateValue) || 0,
    };
    onUpdateShift(updated);

    StorageService.addAuditLog({
      authorEmail: currentUserEmail,
      authorName: currentUserEmail === 'lucas.clemente@clinicaoftalmomed.com.br' ? 'Lucas Clemente' : 'Administrador',
      unitId: editingShift.unitId,
      unitName: getUnitName(editingShift.unitId),
      shiftId: editingShift.id,
      professionalName: editingShift.professionalName,
      operationType: 'update_rate',
      description: `Ajustou valor da diária de ${editingShift.professionalName} em ${editingShift.date} para ${formatCurrency(newRateValue)}`
    });

    setEditingShift(null);
  };

  const handleExportCSV = () => {
    const headers = ['Data', 'Unidade', 'Prestador', 'Especialidade', 'CRM/CROO', 'Atendimentos', 'Valor Diária (R$)', 'Status Pagamento', 'Confirmado Recepção'];
    const rows = filteredShifts.map(s => [
      s.date,
      `"${getUnitName(s.unitId)}"`,
      `"${s.professionalName}"`,
      s.role === 'oftalmologista' ? 'Oftalmologista' : 'Optometrista',
      s.crmCroo,
      s.attendancesCount || 0,
      s.dailyRate || 0,
      s.paymentStatus,
      s.receptionConfirmed ? 'Sim' : 'Não',
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `oftalmomed_financeiro_${selectedYear}_${String(selectedMonth).padStart(2, '0')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* Top Banner Financeiro */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-emerald-800 bg-emerald-100 px-2.5 py-0.5 rounded-full">
              Módulo Financeiro Oficial
            </span>
            <span className="text-xs font-semibold text-slate-500">
              {String(selectedMonth).padStart(2, '0')}/{selectedYear}
            </span>
          </div>
          <h2 className="text-2xl font-black text-slate-900 mt-1.5 tracking-tight">
            Gestão Financeira de Diárias e Plantões
          </h2>
          <p className="text-xs text-slate-500 mt-1 max-w-2xl leading-relaxed">
            Painel exclusivo do Administrador para conferência de diárias, aprovação de pagamentos aos prestadores e exportação de relatórios gerenciais das 29 unidades.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold transition-all shadow-xs"
          >
            <Download className="w-4 h-4" />
            <span>Exportar Planilha (CSV)</span>
          </button>
          <button
            onClick={handlePrint}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 rounded-xl text-xs font-bold transition-all"
          >
            <Printer className="w-4 h-4 text-slate-500" />
            <span>Imprimir</span>
          </button>
        </div>
      </div>

      {/* KPI Cards Financeiros */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-bold text-slate-600">Total Previsto no Mês</span>
            <DollarSign className="w-4 h-4 text-[#533082]" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-slate-900 tabular-nums">
            {formatCurrency(summary.totalPredicted)}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            {summary.countTotal} diárias programadas
          </div>
        </div>

        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-bold text-emerald-800">Total Já Pago</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-emerald-600 tabular-nums">
            {formatCurrency(summary.totalPaid)}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            {summary.countPaid} diárias liquidadas
          </div>
        </div>

        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-bold text-blue-800">Total Aprovado</span>
            <TrendingUp className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-blue-600 tabular-nums">
            {formatCurrency(summary.totalApproved)}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Aguardando repasse bancário
          </div>
        </div>

        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-bold text-amber-800">Pendente de Aprovação</span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-amber-600 tabular-nums">
            {formatCurrency(summary.totalPending)}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            {summary.countPending} diárias pendentes
          </div>
        </div>
      </div>

      {/* Barra de Filtros e Busca */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Busca por Prestador / CRM */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Buscar médico, CRM, data..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-xl bg-slate-50 focus:bg-white focus:ring-2 focus:ring-[#533082]"
            />
          </div>

          {/* Filtro de Unidade */}
          <div>
            <select
              value={selectedUnitFilter}
              onChange={(e) => setSelectedUnitFilter(e.target.value)}
              className="w-full py-2 px-3 text-xs border border-slate-300 rounded-xl bg-slate-50 focus:bg-white font-medium"
            >
              <option value="all">Todas as 29 Unidades</option>
              {units.map(u => (
                <option key={u.id} value={u.id}>{u.name}</option>
              ))}
            </select>
          </div>

          {/* Filtro de Especialidade */}
          <div>
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value as any)}
              className="w-full py-2 px-3 text-xs border border-slate-300 rounded-xl bg-slate-50 focus:bg-white font-medium"
            >
              <option value="all">Todas as Especialidades</option>
              <option value="oftalmologista">Oftalmologistas</option>
              <option value="optometrista">Optometristas</option>
            </select>
          </div>

          {/* Filtro de Status de Pagamento */}
          <div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="w-full py-2 px-3 text-xs border border-slate-300 rounded-xl bg-slate-50 focus:bg-white font-medium"
            >
              <option value="all">Todos os Status</option>
              <option value="pendente">Pendente</option>
              <option value="aprovado">Aprovado</option>
              <option value="pago">Pago</option>
            </select>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-slate-500 pt-1">
          <span>Mostrando <strong>{filteredShifts.length}</strong> de {monthShifts.length} plantões</span>
          {(searchTerm || selectedUnitFilter !== 'all' || roleFilter !== 'all' || statusFilter !== 'all') && (
            <button
              onClick={() => {
                setSearchTerm('');
                setSelectedUnitFilter('all');
                setRoleFilter('all');
                setStatusFilter('all');
              }}
              className="text-[#533082] font-semibold hover:underline"
            >
              Limpar filtros
            </button>
          )}
        </div>
      </div>

      {/* Tabela de Lançamentos Financeiros */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold">
                <th className="py-3 px-4">Data</th>
                <th className="py-3 px-4">Unidade</th>
                <th className="py-3 px-4">Prestador</th>
                <th className="py-3 px-4">Especialidade</th>
                <th className="py-3 px-4 text-center">Atendimentos</th>
                <th className="py-3 px-4 text-right">Valor da Diária</th>
                <th className="py-3 px-4 text-center">Recepção</th>
                <th className="py-3 px-4 text-center">Status Pagamento</th>
                <th className="py-3 px-4 text-right">Ações Admin</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredShifts.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-slate-400">
                    Nenhum lançamento financeiro encontrado com os filtros selecionados.
                  </td>
                </tr>
              ) : (
                filteredShifts.map(shift => {
                  const isOft = shift.role === 'oftalmologista';
                  const [y, m, d] = shift.date.split('-');

                  return (
                    <tr key={shift.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4 font-mono font-bold text-slate-900 whitespace-nowrap">
                        {d}/{m}/{y}
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-800 whitespace-nowrap">
                        {getUnitName(shift.unitId)}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900">{shift.professionalName}</div>
                        <div className="text-[10px] text-slate-400 font-mono">{shift.crmCroo}</div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold ${
                          isOft ? 'bg-purple-100 text-[#533082]' : 'bg-emerald-100 text-emerald-800'
                        }`}>
                          {isOft ? <Stethoscope className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                          {isOft ? 'Oftalmologista' : 'Optometrista'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center font-bold text-slate-700 tabular-nums">
                        {shift.attendancesCount || 0}
                      </td>
                      <td className="py-3 px-4 text-right font-black text-slate-900 tabular-nums whitespace-nowrap">
                        {formatCurrency(shift.dailyRate || 0)}
                      </td>
                      <td className="py-3 px-4 text-center whitespace-nowrap">
                        {shift.receptionConfirmed ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                            Confirmado ✓
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                            Pendente
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-center whitespace-nowrap">
                        <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                          shift.paymentStatus === 'pago'
                            ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                            : shift.paymentStatus === 'aprovado'
                            ? 'bg-blue-100 text-blue-900 border border-blue-300'
                            : 'bg-amber-100 text-amber-900 border border-amber-300'
                        }`}>
                          {shift.paymentStatus === 'pago' ? 'Pago' : shift.paymentStatus === 'aprovado' ? 'Aprovado' : 'Pendente'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => handleOpenEditRate(shift)}
                            className="p-1.5 text-slate-600 hover:text-[#533082] hover:bg-purple-50 rounded-lg transition-colors"
                            title="Editar valor da diária deste plantão"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>

                          {shift.paymentStatus !== 'pago' ? (
                            <button
                              onClick={() => handleUpdatePaymentStatus(shift, 'pago')}
                              className="px-2 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[10px] font-bold transition-colors"
                              title="Marcar diária como Paga"
                            >
                              Pagar
                            </button>
                          ) : (
                            <button
                              onClick={() => handleUpdatePaymentStatus(shift, 'pendente')}
                              className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg text-[10px] font-semibold transition-colors"
                              title="Reabrir / Marcar como Pendente"
                            >
                              Reabrir
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: Ajuste Manual de Diária para o Plantão */}
      {editingShift && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 bg-[#533082] text-white flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">Ajustar Valor da Diária</h3>
              <button
                onClick={() => setEditingShift(null)}
                className="text-purple-200 hover:text-white"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveCustomRate} className="p-5 space-y-4 text-xs">
              <div>
                <p className="font-bold text-slate-800">{editingShift.professionalName}</p>
                <p className="text-slate-500 text-[11px]">
                  {getUnitName(editingShift.unitId)} • {editingShift.date}
                </p>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Valor da Diária (R$)
                </label>
                <input
                  type="number"
                  step="50"
                  min="0"
                  required
                  value={newRateValue}
                  onChange={(e) => setNewRateValue(Number(e.target.value))}
                  className="w-full p-2.5 text-base font-bold border border-slate-300 rounded-xl bg-slate-50 focus:bg-white focus:ring-2 focus:ring-[#533082]"
                />
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] text-slate-400 font-medium">Valores sugeridos:</span>
                {[450, 500, 1300, 1350, 1400, 1500].map(val => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setNewRateValue(val)}
                    className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200"
                  >
                    R$ {val}
                  </button>
                ))}
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingShift(null)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl hover:bg-slate-50 font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#533082] hover:bg-[#43236b] text-white rounded-xl font-bold shadow-xs flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4 text-[#88C874]" />
                  <span>Salvar Diária</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
