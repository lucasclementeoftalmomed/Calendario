import React, { useState } from 'react';
import { 
  Users, 
  Plus, 
  Search, 
  Phone, 
  Stethoscope, 
  Eye, 
  DollarSign, 
  Edit3, 
  Trash2, 
  Check, 
  X,
  Sparkles,
  Lock,
  ShieldCheck,
  AlertCircle
} from 'lucide-react';
import { Professional, RoleType } from '../types';
import { formatCurrency } from '../utils/formatters';
import { StorageService } from '../services/storage';

interface ProfessionalsManagerProps {
  professionals: Professional[];
  currentUserEmail?: string;
  isAuthorizedAdmin?: boolean;
  onSaveProfessional: (prof: Professional) => void;
  onDeleteProfessional: (id: string) => void;
  onBulkUpdateRates?: (role: RoleType, newRate: number) => void;
}

export const ProfessionalsManager: React.FC<ProfessionalsManagerProps> = ({
  professionals,
  currentUserEmail = '',
  isAuthorizedAdmin = false,
  onSaveProfessional,
  onDeleteProfessional,
  onBulkUpdateRates,
}) => {
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | 'oftalmologista' | 'optometrista'>('all');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isConfigRatesModalOpen, setIsConfigRatesModalOpen] = useState(false);
  const [editingProf, setEditingProf] = useState<Professional | null>(null);

  // Form state
  const [name, setName] = useState('');
  const [role, setRole] = useState<RoleType>('oftalmologista');
  const [crmCroo, setCrmCroo] = useState('');
  const [phone, setPhone] = useState('');
  const [defaultRate, setDefaultRate] = useState<number>(1300);

  // Config defaults modal state
  const [cfgOftalmoRate, setCfgOftalmoRate] = useState<number>(() => StorageService.getConfig().defaultDailyRateOftalmo);
  const [cfgOptoRate, setCfgOptoRate] = useState<number>(() => StorageService.getConfig().defaultDailyRateOpto);
  const [applyToExistingOftalmo, setApplyToExistingOftalmo] = useState(false);
  const [applyToExistingOpto, setApplyToExistingOpto] = useState(false);

  const filtered = professionals.filter(p => {
    const matchSearch = p.name.toLowerCase().includes(search.toLowerCase()) ||
                        p.crmCroo.toLowerCase().includes(search.toLowerCase()) ||
                        p.phone.includes(search);
    const matchRole = roleFilter === 'all' || p.role === roleFilter;
    return matchSearch && matchRole;
  });

  const handleOpenAdd = () => {
    const cfg = StorageService.getConfig();
    setEditingProf(null);
    setName('');
    setRole('oftalmologista');
    setCrmCroo('');
    setPhone('');
    setDefaultRate(cfg.defaultDailyRateOftalmo || 1300);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (prof: Professional) => {
    setEditingProf(prof);
    setName(prof.name);
    setRole(prof.role);
    setCrmCroo(prof.crmCroo);
    setPhone(prof.phone);
    setDefaultRate(prof.defaultRate);
    setIsModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const newProf: Professional = {
      id: editingProf ? editingProf.id : `prof-${Date.now()}`,
      name: name.trim(),
      role,
      crmCroo: crmCroo.trim() || (role === 'oftalmologista' ? 'CRM Pendente' : 'CROO Pendente'),
      phone: phone.trim() || '(11) 99999-0000',
      defaultRate: Number(defaultRate) || (role === 'oftalmologista' ? 1300 : 450),
      color: role === 'oftalmologista' ? '#533082' : '#88C874',
      active: true,
    };

    onSaveProfessional(newProf);
    StorageService.addAuditLog({
      authorEmail: currentUserEmail,
      authorName: currentUserEmail === 'lucas.clemente@clinicaoftalmomed.com.br' ? 'Lucas Clemente' : 'Administrador',
      professionalName: newProf.name,
      operationType: editingProf ? 'update_professional' : 'update_professional',
      description: `${editingProf ? 'Editou' : 'Cadastrou'} prestador ${newProf.name} (${newProf.role}) com diária de ${formatCurrency(newProf.defaultRate)}`
    });
    setIsModalOpen(false);
  };

  const handleSaveConfigRates = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthorizedAdmin) return;

    StorageService.saveConfig({
      defaultDailyRateOftalmo: Number(cfgOftalmoRate) || 1300,
      defaultDailyRateOpto: Number(cfgOptoRate) || 450,
    });

    if (applyToExistingOftalmo && onBulkUpdateRates) {
      onBulkUpdateRates('oftalmologista', Number(cfgOftalmoRate) || 1300);
    }
    if (applyToExistingOpto && onBulkUpdateRates) {
      onBulkUpdateRates('optometrista', Number(cfgOptoRate) || 450);
    }

    StorageService.addAuditLog({
      authorEmail: currentUserEmail,
      authorName: currentUserEmail === 'lucas.clemente@clinicaoftalmomed.com.br' ? 'Lucas Clemente' : 'Administrador',
      operationType: 'update_config',
      description: `Atualizou valores padrão do sistema: Oftalmologistas R$ ${cfgOftalmoRate},00 | Optometristas R$ ${cfgOptoRate},00`
    });

    setIsConfigRatesModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Admin Authorization Notice */}
      {!isAuthorizedAdmin && (
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl flex items-start gap-3 text-amber-900 shadow-2xs">
          <Lock className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="text-xs space-y-1">
            <span className="font-bold block text-sm text-amber-950">
              Permissão de Cadastro Restrita
            </span>
            <p>
              Apenas os administradores autorizados têm permissão para adicionar, editar ou remover prestadores:
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1 font-mono font-semibold text-[11px] text-amber-900">
              <span className="bg-amber-100/80 px-2 py-0.5 rounded border border-amber-300">
                lucas.clemente@clinicaoftalmomed.com.br
              </span>
              <span className="bg-amber-100/80 px-2 py-0.5 rounded border border-amber-300">
                stefanie.jardim@clinicaoftalmomed.com.br
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Top Banner & Fast Controls */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-[#533082] bg-purple-100 px-2.5 py-0.5 rounded-full">
              Corpo Clínico OftalmoMed
            </span>
            <span className="text-xs font-semibold text-slate-500">
              {professionals.length} {professionals.length === 1 ? 'Profissional' : 'Profissionais'}
            </span>
          </div>
          <h2 className="text-xl font-extrabold text-slate-900 mt-1.5">
            Gestão de Oftalmologistas e Optometristas
          </h2>
          <p className="text-xs text-slate-500 mt-1 max-w-2xl">
            Cadastro oficial de prestadores para alocar nas escalas das 29 unidades clínicas, com controle de especialidade, CRM/CROO e diárias.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {isAuthorizedAdmin && (
            <button
              onClick={() => setIsConfigRatesModalOpen(true)}
              className="flex items-center gap-1.5 px-3 py-2 bg-purple-50 hover:bg-purple-100 text-[#533082] border border-purple-200 rounded-xl text-xs font-bold transition-colors shadow-2xs"
              title="Ajustar valores padrão de diárias (Opto R$ 450 / Oftalmo R$ 1.300)"
            >
              <DollarSign className="w-3.5 h-3.5 text-[#533082]" />
              <span>Valores Padrão</span>
            </button>
          )}

          {isAuthorizedAdmin ? (
            <button
              onClick={handleOpenAdd}
              className="flex items-center gap-1.5 px-4 py-2.5 bg-[#533082] hover:bg-[#43236b] text-white rounded-xl text-xs font-bold shadow-xs transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4 text-[#88C874]" />
              <span>Cadastrar Novo Prestador</span>
            </button>
          ) : (
            <div className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-100 text-slate-500 border border-slate-200 rounded-xl text-xs font-semibold">
              <Lock className="w-3.5 h-3.5 text-slate-400" />
              <span>Adicionar Prestador (Exclusivo Admins)</span>
            </div>
          )}
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-slate-200 shadow-xs">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Buscar por nome, CRM, CROO ou telefone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-xl bg-slate-50 focus:bg-white focus:ring-2 focus:ring-[#533082] focus:border-transparent transition-all"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={() => setRoleFilter('all')}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors ${
              roleFilter === 'all' 
                ? 'bg-[#533082] text-white' 
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Todos ({professionals.length})
          </button>
          <button
            onClick={() => setRoleFilter('oftalmologista')}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors ${
              roleFilter === 'oftalmologista' 
                ? 'bg-[#533082] text-white' 
                : 'bg-purple-50 text-[#533082] hover:bg-purple-100'
            }`}
          >
            Oftalmologistas ({professionals.filter(p => p.role === 'oftalmologista').length})
          </button>
          <button
            onClick={() => setRoleFilter('optometrista')}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors ${
              roleFilter === 'optometrista' 
                ? 'bg-[#88C874] text-slate-900' 
                : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
            }`}
          >
            Optometristas ({professionals.filter(p => p.role === 'optometrista').length})
          </button>
        </div>
      </div>

      {/* Zero State / Empty List */}
      {filtered.length === 0 && (
        <div className="bg-white rounded-2xl border border-dashed border-purple-200 p-8 sm:p-10 text-center shadow-xs">
          <div className="w-14 h-14 rounded-2xl bg-purple-50 text-[#533082] flex items-center justify-center mx-auto mb-3 shadow-inner">
            <Users className="w-7 h-7 text-[#533082]" />
          </div>

          {professionals.length === 0 ? (
            <div className="max-w-md mx-auto">
              <h3 className="text-base font-bold text-slate-900">
                Começando do zero: Nenhum prestador cadastrado
              </h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                A lista está limpa para cadastrar os médicos e optometristas da sua clínica a partir do zero.
              </p>
              {isAuthorizedAdmin ? (
                <button
                  onClick={handleOpenAdd}
                  className="mt-4 inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#533082] hover:bg-[#43236b] text-white rounded-xl text-xs font-bold shadow-xs transition-colors"
                >
                  <Plus className="w-4 h-4 text-[#88C874]" />
                  <span>Cadastrar Primeiro Prestador</span>
                </button>
              ) : (
                <p className="mt-4 text-xs font-semibold text-amber-800 bg-amber-50 p-2.5 rounded-lg border border-amber-200">
                  Solicite a inclusão dos médicos aos administradores Lucas Clemente ou Stefanie Jardim.
                </p>
              )}
            </div>
          ) : (
            <div>
              <h3 className="text-sm font-bold text-slate-800">Nenhum prestador encontrado</h3>
              <p className="text-xs text-slate-400 mt-1">Tente remover os filtros ou buscar por outro termo.</p>
              <button
                onClick={() => { setSearch(''); setRoleFilter('all'); }}
                className="mt-3 px-3 py-1.5 text-xs font-semibold text-[#533082] hover:underline"
              >
                Limpar filtros de busca
              </button>
            </div>
          )}
        </div>
      )}

      {/* Grid of Professionals Cards */}
      {filtered.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(prof => {
            const isOft = prof.role === 'oftalmologista';

            return (
              <div
                key={prof.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between hover:border-purple-300 hover:shadow-md transition-all group"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                          isOft ? 'bg-purple-100 text-[#533082]' : 'bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        {isOft ? <Stethoscope className="w-5 h-5" /> : <Eye className="w-5 h-5 text-[#6b9d36]" />}
                      </div>
                      <div>
                        <span className={`text-[10px] font-bold uppercase tracking-wider block ${
                          isOft ? 'text-[#533082]' : 'text-emerald-700'
                        }`}>
                          {isOft ? 'Médico Oftalmologista' : 'Optometrista'}
                        </span>
                        <h4 className="text-sm font-extrabold text-slate-900 mt-0.5">
                          {prof.name}
                        </h4>
                      </div>
                    </div>

                    <span className="text-[10px] font-mono font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md border border-slate-200 shrink-0">
                      {prof.crmCroo}
                    </span>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 space-y-2 text-xs">
                    <div className="flex items-center justify-between text-slate-600">
                      <span className="flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-slate-400" />
                        Telefone / WhatsApp:
                      </span>
                      <span className="font-semibold text-slate-800 font-mono">
                        {prof.phone}
                      </span>
                    </div>

                    {isAuthorizedAdmin && (
                      <div className="flex items-center justify-between text-slate-600">
                        <span className="flex items-center gap-1.5">
                          <DollarSign className="w-3.5 h-3.5 text-slate-400" />
                          Diária Padrão:
                        </span>
                        <span className="font-bold text-slate-900 tabular-nums">
                          {formatCurrency(prof.defaultRate)}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {isAuthorizedAdmin ? (
                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                    <button
                      onClick={() => handleOpenEdit(prof)}
                      className="px-3 py-1.5 text-xs text-[#533082] hover:bg-purple-50 rounded-lg font-bold flex items-center gap-1 transition-colors"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      Editar
                    </button>

                    <button
                      onClick={() => {
                        if (confirm(`Deseja excluir o cadastro de ${prof.name}?`)) {
                          onDeleteProfessional(prof.id);
                        }
                      }}
                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                      title="Excluir prestador"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
                    <span className="flex items-center gap-1">
                      <ShieldCheck className="w-3 h-3 text-emerald-600" /> Prestador Ativo
                    </span>
                    <span className="italic">Visualização</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Professional Modal (Admin Only) */}
      {isModalOpen && isAuthorizedAdmin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 bg-[#533082] text-white flex items-center justify-between">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#88C874]" />
                <span>{editingProf ? 'Editar Prestador' : 'Cadastrar Prestador'}</span>
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 text-purple-200 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Especialidade / Função *
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setRole('oftalmologista');
                      if (!editingProf) setDefaultRate(StorageService.getConfig().defaultDailyRateOftalmo || 1300);
                    }}
                    className={`p-2.5 rounded-xl border text-center font-bold flex items-center justify-center gap-1.5 transition-all ${
                      role === 'oftalmologista'
                        ? 'border-[#533082] bg-purple-50 text-[#533082] ring-1 ring-[#533082]'
                        : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <Stethoscope className="w-4 h-4" />
                    <span>Oftalmologista</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setRole('optometrista');
                      if (!editingProf) setDefaultRate(StorageService.getConfig().defaultDailyRateOpto || 450);
                    }}
                    className={`p-2.5 rounded-xl border text-center font-bold flex items-center justify-center gap-1.5 transition-all ${
                      role === 'optometrista'
                        ? 'border-emerald-500 bg-emerald-50 text-emerald-800 ring-1 ring-emerald-500'
                        : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <Eye className="w-4 h-4" />
                    <span>Optometrista</span>
                  </button>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Nome Completo do Prestador *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Dr. Roberto Alencar"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full p-2.5 border border-slate-300 rounded-xl bg-slate-50 focus:bg-white focus:ring-2 focus:ring-[#533082] focus:border-transparent font-medium"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {role === 'oftalmologista' ? 'CRM / UF *' : 'CROO / UF *'}
                  </label>
                  <input
                    type="text"
                    required
                    placeholder={role === 'oftalmologista' ? 'Ex: CRM-SP 184.920' : 'Ex: CROO-SP 0842'}
                    value={crmCroo}
                    onChange={(e) => setCrmCroo(e.target.value)}
                    className="w-full p-2.5 border border-slate-300 rounded-xl bg-slate-50 focus:bg-white focus:ring-2 focus:ring-[#533082] focus:border-transparent font-mono"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Telefone / WhatsApp
                  </label>
                  <input
                    type="text"
                    placeholder="(11) 98888-7777"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full p-2.5 border border-slate-300 rounded-xl bg-slate-50 focus:bg-white focus:ring-2 focus:ring-[#533082] focus:border-transparent font-mono"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block font-bold text-slate-700">
                    Valor Base da Diária (R$)
                  </label>
                  <span className="text-[10px] text-purple-700 font-semibold">
                    {role === 'oftalmologista' ? 'Padrão: R$ 1.300,00' : 'Padrão: R$ 450,00'}
                  </span>
                </div>
                <input
                  type="number"
                  min="0"
                  step="50"
                  value={defaultRate}
                  onChange={(e) => setDefaultRate(Number(e.target.value))}
                  className="w-full p-2.5 border border-slate-300 rounded-xl bg-slate-50 focus:bg-white focus:ring-2 focus:ring-[#533082] focus:border-transparent font-bold tabular-nums"
                />

                {/* Presets rápidos */}
                <div className="flex flex-wrap items-center gap-1.5 mt-2">
                  <span className="text-[10px] text-slate-400 font-medium">Valores rápidos:</span>
                  {[450, 500, 1300, 1350, 1400, 1500].map(val => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setDefaultRate(val)}
                      className={`px-2 py-0.5 rounded text-[10px] font-bold border transition-colors ${
                        defaultRate === val
                          ? 'bg-[#533082] text-white border-[#533082]'
                          : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200'
                      }`}
                    >
                      R$ {val}
                    </button>
                  ))}
                </div>
                <p className="text-[10px] text-slate-400 mt-1.5 leading-relaxed">
                  Valor diário aplicado automaticamente ao escalar este médico. Admins podem ajustar individualmente em plantões específicos se necessário.
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl hover:bg-slate-50 font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#533082] hover:bg-[#43236b] text-white rounded-xl font-bold shadow-xs flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4 text-[#88C874]" />
                  <span>Salvar Prestador</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Configurar Valores Padrão das Diárias (Exclusivo Admins) */}
      {isConfigRatesModalOpen && isAuthorizedAdmin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 bg-[#533082] text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <DollarSign className="w-5 h-5 text-[#88C874]" />
                <h3 className="text-sm font-bold text-white">Configuração Global de Diárias</h3>
              </div>
              <button
                onClick={() => setIsConfigRatesModalOpen(false)}
                className="p-1 text-purple-200 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveConfigRates} className="p-6 space-y-4 text-xs">
              <div className="p-3 bg-purple-50 rounded-xl border border-purple-200 text-purple-900 text-xs">
                <p className="font-semibold">
                  Defina os valores padrão utilizados automaticamente ao alocar prestadores nas 29 unidades da OftalmoMed:
                </p>
                <p className="text-[11px] text-purple-700 mt-1">
                  Oftalmologistas: padrão oficial R$ 1.300,00 • Optometristas: padrão oficial R$ 450,00.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                  <div className="flex items-center gap-2 text-slate-800 font-bold">
                    <Stethoscope className="w-4 h-4 text-[#533082]" />
                    <span>Oftalmologistas</span>
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 font-medium mb-1">
                      Valor padrão da diária (R$):
                    </label>
                    <input
                      type="number"
                      step="50"
                      min="0"
                      value={cfgOftalmoRate}
                      onChange={(e) => setCfgOftalmoRate(Number(e.target.value))}
                      className="w-full p-2 text-sm font-bold border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-[#533082]"
                    />
                  </div>
                  <label className="flex items-start gap-2 pt-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={applyToExistingOftalmo}
                      onChange={(e) => setApplyToExistingOftalmo(e.target.checked)}
                      className="mt-0.5 rounded text-[#533082] focus:ring-[#533082]"
                    />
                    <span className="text-[10px] text-slate-600 leading-tight">
                      Atualizar diária base de todos os oftalmologistas cadastrados
                    </span>
                  </label>
                </div>

                <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                  <div className="flex items-center gap-2 text-slate-800 font-bold">
                    <Eye className="w-4 h-4 text-emerald-600" />
                    <span>Optometristas</span>
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 font-medium mb-1">
                      Valor padrão da diária (R$):
                    </label>
                    <input
                      type="number"
                      step="50"
                      min="0"
                      value={cfgOptoRate}
                      onChange={(e) => setCfgOptoRate(Number(e.target.value))}
                      className="w-full p-2 text-sm font-bold border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-[#533082]"
                    />
                  </div>
                  <label className="flex items-start gap-2 pt-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={applyToExistingOpto}
                      onChange={(e) => setApplyToExistingOpto(e.target.checked)}
                      className="mt-0.5 rounded text-[#533082] focus:ring-[#533082]"
                    />
                    <span className="text-[10px] text-slate-600 leading-tight">
                      Atualizar diária base de todos os optometristas cadastrados
                    </span>
                  </label>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsConfigRatesModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl hover:bg-slate-50 font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#533082] hover:bg-[#43236b] text-white rounded-xl font-bold shadow-xs flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4 text-[#88C874]" />
                  <span>Salvar Configuração</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
