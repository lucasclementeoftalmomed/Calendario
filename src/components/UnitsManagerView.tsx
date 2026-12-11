import React, { useState } from 'react';
import { 
  Building2, 
  Search, 
  MapPin, 
  Phone, 
  Calendar, 
  DollarSign, 
  Filter, 
  CheckCircle2, 
  ExternalLink,
  ShieldCheck
} from 'lucide-react';
import { Unit } from '../types';
import { formatCurrency } from '../utils/formatters';

interface UnitsManagerViewProps {
  units: Unit[];
  selectedUnitId: string;
  isAuthorizedAdmin: boolean;
  onSelectUnit: (unitId: string) => void;
  onNavigateToCalendar: () => void;
}

export const UnitsManagerView: React.FC<UnitsManagerViewProps> = ({
  units,
  selectedUnitId,
  isAuthorizedAdmin,
  onSelectUnit,
  onNavigateToCalendar,
}) => {
  const [search, setSearch] = useState('');
  const [regionFilter, setRegionFilter] = useState<string>('all');

  const regions = Array.from(new Set(units.map(u => u.region))).sort();

  const filteredUnits = units.filter(u => {
    const matchRegion = regionFilter === 'all' || u.region === regionFilter;
    const matchSearch = search === '' ||
      u.name.toLowerCase().includes(search.toLowerCase()) ||
      u.address.toLowerCase().includes(search.toLowerCase()) ||
      (u.phone && u.phone.includes(search));
    return matchRegion && matchSearch;
  });

  const handleOpenUnitCalendar = (unitId: string) => {
    onSelectUnit(unitId);
    onNavigateToCalendar();
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-[#533082] bg-purple-100 px-2.5 py-0.5 rounded-full">
              Rede Oficial
            </span>
            <span className="text-xs font-semibold text-slate-500">
              {units.length} Unidades Clínicas Ativas
            </span>
          </div>
          <h2 className="text-2xl font-black text-slate-900 mt-1.5 tracking-tight">
            Gestão de Unidades Clínicas OftalmoMed
          </h2>
          <p className="text-xs text-slate-500 mt-1 max-w-2xl leading-relaxed">
            Todas as 29 unidades oficiais com endereços reais, telefones de recepção e acesso direto ao calendário de escalas de cada posto de atendimento.
          </p>
        </div>
      </div>

      {/* Filter and Search */}
      <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Buscar por unidade, endereço ou telefone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-xl bg-slate-50 focus:bg-white focus:ring-2 focus:ring-[#533082]"
          />
        </div>

        <div className="flex items-center gap-2">
          <select
            value={regionFilter}
            onChange={(e) => setRegionFilter(e.target.value)}
            className="py-2 px-3 text-xs border border-slate-300 rounded-xl bg-slate-50 focus:bg-white font-medium"
          >
            <option value="all">Todas as Regiões ({units.length})</option>
            {regions.map(r => (
              <option key={r} value={r}>
                {r} ({units.filter(u => u.region === r).length})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Grid of Unit Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredUnits.map(unit => {
          const isSelected = unit.id === selectedUnitId;

          return (
            <div
              key={unit.id}
              className={`bg-white rounded-2xl border p-5 shadow-xs flex flex-col justify-between transition-all hover:shadow-md ${
                isSelected ? 'border-[#533082] ring-2 ring-[#533082]/20' : 'border-slate-200 hover:border-purple-300'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded-full border border-purple-100">
                      {unit.region}
                    </span>
                    <h3 className="text-base font-extrabold text-slate-900 mt-1">
                      {unit.name}
                    </h3>
                  </div>

                  {isSelected && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#88C874] text-slate-900">
                      Selecionada
                    </span>
                  )}
                </div>

                <div className="mt-3.5 space-y-2 text-xs text-slate-600">
                  <div className="flex items-start gap-2">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                    <span className="leading-snug">{unit.address}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="font-mono">{unit.phone || '(11) 3003-0000'}</span>
                  </div>

                  {isAuthorizedAdmin && (
                    <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[11px] text-slate-500">
                      <span>Diárias Base:</span>
                      <span className="font-semibold text-slate-800">
                        Oftalmo: {formatCurrency(unit.defaultDailyRateOftalmo)} • Opto: {formatCurrency(unit.defaultDailyRateOpto)}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                <button
                  onClick={() => handleOpenUnitCalendar(unit.id)}
                  className="w-full flex items-center justify-center gap-1.5 py-2 px-3 bg-[#533082] hover:bg-[#43236b] text-white rounded-xl text-xs font-bold transition-colors shadow-2xs"
                >
                  <Calendar className="w-3.5 h-3.5 text-[#88C874]" />
                  <span>Ver Escala Desta Unidade</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
