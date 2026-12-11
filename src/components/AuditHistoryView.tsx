import React, { useState, useMemo } from 'react';
import { 
  History, 
  Search, 
  Filter, 
  Calendar, 
  User, 
  Building2, 
  Clock, 
  ShieldCheck, 
  CheckCircle2, 
  AlertTriangle, 
  DollarSign, 
  Trash2,
  RefreshCw
} from 'lucide-react';
import { AuditLog } from '../types';
import { StorageService } from '../services/storage';

interface AuditHistoryViewProps {
  currentUserEmail: string;
}

export const AuditHistoryView: React.FC<AuditHistoryViewProps> = () => {
  const [logs, setLogs] = useState<AuditLog[]>(() => StorageService.getAuditLogs());
  const [search, setSearch] = useState('');
  const [operationFilter, setOperationFilter] = useState<string>('all');

  const refreshLogs = () => {
    setLogs(StorageService.getAuditLogs());
  };

  const filteredLogs = useMemo(() => {
    return logs.filter(log => {
      const matchOp = operationFilter === 'all' || log.operationType === operationFilter;
      const matchSearch = search === '' ||
        log.description.toLowerCase().includes(search.toLowerCase()) ||
        log.authorName.toLowerCase().includes(search.toLowerCase()) ||
        (log.unitName && log.unitName.toLowerCase().includes(search.toLowerCase())) ||
        (log.professionalName && log.professionalName.toLowerCase().includes(search.toLowerCase()));
      return matchOp && matchSearch;
    });
  }, [logs, operationFilter, search]);

  const getBadgeForOperation = (op: AuditLog['operationType']) => {
    switch (op) {
      case 'confirm_reception':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">Presença Recepção</span>;
      case 'report_absence':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-800">Falta / Ausência</span>;
      case 'assign_coverage':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-900">Cobertura</span>;
      case 'update_rate':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-900">Ajuste de Diária</span>;
      case 'create_shift':
      case 'bulk_schedule':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-100 text-[#533082]">Escalação</span>;
      case 'delete_shift':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-200 text-slate-800">Exclusão</span>;
      default:
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700">Sistema</span>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-[#533082] bg-purple-100 px-2.5 py-0.5 rounded-full">
              Auditoria de Segurança
            </span>
            <span className="text-xs font-semibold text-slate-500">
              {logs.length} Registros Salvos
            </span>
          </div>
          <h2 className="text-2xl font-black text-slate-900 mt-1.5 tracking-tight">
            Histórico de Alterações e Operações
          </h2>
          <p className="text-xs text-slate-500 mt-1 max-w-2xl leading-relaxed">
            Rastreamento completo de todas as ações realizadas no sistema: quem escalou, quem confirmou presença na recepção, ajustes em valores de diárias e chamados de cobertura.
          </p>
        </div>

        <button
          onClick={refreshLogs}
          className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all shrink-0"
        >
          <RefreshCw className="w-3.5 h-3.5 text-slate-500" />
          <span>Atualizar</span>
        </button>
      </div>

      {/* Filter and Search */}
      <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Buscar por descrição, usuário, unidade ou médico..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-xl bg-slate-50 focus:bg-white focus:ring-2 focus:ring-[#533082]"
          />
        </div>

        <div className="flex items-center gap-2">
          <select
            value={operationFilter}
            onChange={(e) => setOperationFilter(e.target.value)}
            className="py-2 px-3 text-xs border border-slate-300 rounded-xl bg-slate-50 focus:bg-white font-medium"
          >
            <option value="all">Todas as Operações</option>
            <option value="confirm_reception">Presenças Confirmadas</option>
            <option value="report_absence">Faltas / Ausências</option>
            <option value="assign_coverage">Coberturas</option>
            <option value="update_rate">Ajustes de Diária</option>
            <option value="create_shift">Criação de Escalas</option>
            <option value="bulk_schedule">Escalas em Lote</option>
            <option value="update_professional">Prestadores</option>
            <option value="update_config">Configurações</option>
          </select>
        </div>
      </div>

      {/* Timeline List of Logs */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
        {filteredLogs.length === 0 ? (
          <div className="text-center py-12 text-slate-400">
            <History className="w-8 h-8 mx-auto mb-2 opacity-50" />
            <p className="text-xs font-semibold">Nenhum evento registrado ainda no histórico de auditoria.</p>
            <p className="text-[11px] text-slate-400 mt-1">Conforme novas escalas, confirmações ou ajustes forem realizados, eles aparecerão aqui com data e autor.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredLogs.map(log => {
              const dateObj = new Date(log.timestamp);
              const formattedDate = dateObj.toLocaleDateString('pt-BR', {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric',
              });
              const formattedTime = dateObj.toLocaleTimeString('pt-BR', {
                hour: '2-digit',
                minute: '2-digit',
              });

              return (
                <div
                  key={log.id}
                  className="p-3.5 rounded-xl border border-slate-100 bg-slate-50/50 hover:bg-slate-50 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {getBadgeForOperation(log.operationType)}
                      <span className="font-bold text-slate-900">{log.description}</span>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500 pt-0.5">
                      <span className="flex items-center gap-1">
                        <User className="w-3 h-3 text-slate-400" />
                        {log.authorName} ({log.authorEmail})
                      </span>
                      {log.unitName && (
                        <span className="flex items-center gap-1 font-medium text-slate-700">
                          <Building2 className="w-3 h-3 text-slate-400" />
                          {log.unitName}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="font-mono text-slate-700 font-bold block">{formattedDate}</span>
                    <span className="font-mono text-[11px] text-slate-400">{formattedTime}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
