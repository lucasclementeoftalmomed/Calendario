import React, { useState } from 'react';
import { X, Link2, Copy, Check, MessageSquare, ExternalLink, Building2, ShieldCheck, Eye, ChevronDown } from 'lucide-react';
import { Unit } from '../types';

interface ClinicShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  units: Unit[];
  currentUnitId: string;
}

export const ClinicShareModal: React.FC<ClinicShareModalProps> = ({
  isOpen,
  onClose,
  units,
  currentUnitId,
}) => {
  const [selectedUnitId, setSelectedUnitId] = useState(currentUnitId);
  const [shareMode, setShareMode] = useState<'admin' | 'recepcao'>('admin');
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const currentUnit = units.find(u => u.id === selectedUnitId) || units[0];

  // Build the shareable link URL
  const baseUrl = typeof window !== 'undefined' ? `${window.location.origin}${window.location.pathname}` : '';
  const shareUrl = `${baseUrl}?unidade=${selectedUnitId}&modo=${shareMode}`;

  const handleCopy = () => {
    navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 3000);
  };

  const whatsappMessage = encodeURIComponent(
    `*Escala OftalmoMed - Unidade ${currentUnit.name}*\n` +
    `Olá equipe da unidade ${currentUnit.name}, segue o link direto para consultar e editar a escala de oftalmologistas e optometristas:\n` +
    `${shareUrl}`
  );

  const whatsappUrl = `https://api.whatsapp.com/send?text=${whatsappMessage}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full border border-slate-200 overflow-hidden">
        {/* Header with OftalmoMed Purple */}
        <div className="bg-[#533082] px-6 py-4 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#88C874] flex items-center justify-center text-slate-900 font-bold shadow-xs">
              <Link2 className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-base leading-tight">Link de Acesso para as Clínicas</h3>
              <p className="text-xs text-purple-200">Envie o link direto para a recepção e colaboradores</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-purple-200 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Unit selection */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              1. Selecione a Unidade da Clínica:
            </label>
            <div className="relative">
              <select
                value={selectedUnitId}
                onChange={(e) => setSelectedUnitId(e.target.value)}
                className="w-full appearance-none pl-9 pr-10 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-semibold text-slate-900 focus:ring-2 focus:ring-[#533082] focus:border-transparent transition-all cursor-pointer"
              >
                {units.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.region})
                  </option>
                ))}
              </select>
              <Building2 className="w-4 h-4 text-[#533082] absolute left-3 top-3 pointer-events-none" />
              <ChevronDown className="w-4 h-4 text-slate-500 absolute right-3 top-3 pointer-events-none" />
            </div>
            <div className="mt-1.5 p-2 bg-slate-50 rounded-lg border border-slate-200 text-xs text-slate-600 flex items-start gap-1.5">
              <span className="shrink-0 text-slate-400">📍</span>
              <div>
                <span className="font-semibold text-slate-800">{currentUnit.address}</span>
                {currentUnit.phone && (
                  <span className="text-slate-500 ml-1.5">· Tel: {currentUnit.phone}</span>
                )}
              </div>
            </div>
          </div>

          {/* Access mode selection */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              2. Modo de Acesso do Link:
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setShareMode('admin')}
                className={`p-3 rounded-xl border text-left transition-all ${
                  shareMode === 'admin'
                    ? 'border-[#533082] bg-purple-50/70 text-[#533082] ring-1 ring-[#533082]'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-1.5 font-bold text-xs mb-0.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-purple-700" />
                  <span>Edição Livre (Sem Login)</span>
                </div>
                <p className="text-[11px] text-slate-500 leading-snug">
                  Acesso direto sem senha para cadastrar prestadores, editar escalas, diárias e atendimentos.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setShareMode('recepcao')}
                className={`p-3 rounded-xl border text-left transition-all ${
                  shareMode === 'recepcao'
                    ? 'border-[#533082] bg-purple-50/70 text-[#533082] ring-1 ring-[#533082]'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-1.5 font-bold text-xs mb-0.5">
                  <Eye className="w-3.5 h-3.5 text-[#533082]" />
                  <span>Visualização Recepção</span>
                </div>
                <p className="text-[11px] text-slate-500 leading-snug">
                  Oculta valores financeiros; permite confirmar comparecimento e solicitar coberturas.
                </p>
              </button>
            </div>
          </div>

          {/* Share Link Preview Box */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              3. Link Gerado:
            </label>
            <div className="flex items-center gap-2 bg-slate-50 p-2 rounded-xl border border-slate-300">
              <input
                type="text"
                readOnly
                value={shareUrl}
                className="bg-transparent border-0 text-xs text-slate-700 font-mono flex-1 focus:ring-0 select-all px-2"
              />
              <button
                onClick={handleCopy}
                className={`px-3 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all shadow-xs shrink-0 ${
                  copied
                    ? 'bg-emerald-600 text-white'
                    : 'bg-[#533082] text-white hover:bg-[#43236b]'
                }`}
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copiado!' : 'Copiar Link'}</span>
              </button>
            </div>
          </div>

          {/* Action buttons */}
          <div className="pt-2 flex flex-col sm:flex-row gap-2">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-colors shadow-xs"
            >
              <MessageSquare className="w-4 h-4" />
              <span>Enviar no WhatsApp da Unidade</span>
            </a>

            <a
              href={shareUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-1.5 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition-colors"
            >
              <ExternalLink className="w-4 h-4 text-slate-500" />
              <span>Testar Acesso</span>
            </a>
          </div>

          {/* Practical instructions for the clinic reception */}
          <div className="bg-amber-50 rounded-xl p-3 border border-amber-200 text-xs text-amber-900 flex items-start gap-2.5">
            <span className="text-base leading-none">💡</span>
            <div>
              <p className="font-semibold">Dica para a equipe da clínica:</p>
              <p className="text-amber-800 text-[11px] mt-0.5">
                A recepção pode salvar este link nos <strong>favoritos do navegador</strong> na unidade para consultar a escala diária dos médicos e optometristas a qualquer momento.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
