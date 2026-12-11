import React, { useState, useEffect, useRef } from 'react';
import { ShieldCheck, Lock, Eye, EyeOff, X, AlertCircle, CheckCircle2, Crown } from 'lucide-react';
import { AUTHORIZED_ADMIN_EMAILS, verifyAdminPassword } from '../types';

interface AdminPasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
  targetEmail?: string;
  onSuccess: (adminEmail: string) => void;
}

export const AdminPasswordModal: React.FC<AdminPasswordModalProps> = ({
  isOpen,
  onClose,
  targetEmail = 'lucas.clemente@clinicaoftalmomed.com.br',
  onSuccess,
}) => {
  const [selectedEmail, setSelectedEmail] = useState<string>(targetEmail);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setSelectedEmail(targetEmail || AUTHORIZED_ADMIN_EMAILS[0]);
      setPassword('');
      setError(null);
      setIsSuccess(false);
      setTimeout(() => {
        inputRef.current?.focus();
      }, 100);
    }
  }, [isOpen, targetEmail]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!password.trim()) {
      setError('Por favor, informe a senha de administrador.');
      inputRef.current?.focus();
      return;
    }

    if (verifyAdminPassword(password)) {
      setIsSuccess(true);
      setError(null);
      setTimeout(() => {
        onSuccess(selectedEmail);
        onClose();
      }, 400);
    } else {
      setError('Senha incorreta! Acesso permitido apenas com a senha administrativa.');
      setPassword('');
      inputRef.current?.focus();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
      <div 
        className="bg-white rounded-2xl shadow-2xl max-w-md w-full border border-slate-200 overflow-hidden animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-[#533082] px-6 py-4 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center font-bold shadow-xs">
              <Crown className="w-5 h-5 text-amber-950" />
            </div>
            <div>
              <h3 className="font-bold text-base leading-tight flex items-center gap-1.5">
                Acesso Administrativo
                <ShieldCheck className="w-4 h-4 text-[#88C874]" />
              </h3>
              <p className="text-xs text-purple-200">
                Digite a senha para autorizar o perfil gestor
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-purple-200 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Administrador Autorizado:
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setSelectedEmail('lucas.clemente@clinicaoftalmomed.com.br')}
                className={`p-2.5 rounded-xl border text-left transition-all ${
                  selectedEmail === 'lucas.clemente@clinicaoftalmomed.com.br'
                    ? 'border-[#533082] bg-purple-50 ring-2 ring-[#533082]/30 text-[#533082]'
                    : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                }`}
              >
                <div className="font-bold text-xs flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  Lucas Clemente
                </div>
                <div className="text-[10px] text-slate-500 truncate mt-0.5">
                  lucas.clemente@...
                </div>
              </button>

              <button
                type="button"
                onClick={() => setSelectedEmail('stefanie.jardim@clinicaoftalmomed.com.br')}
                className={`p-2.5 rounded-xl border text-left transition-all ${
                  selectedEmail === 'stefanie.jardim@clinicaoftalmomed.com.br'
                    ? 'border-[#533082] bg-purple-50 ring-2 ring-[#533082]/30 text-[#533082]'
                    : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                }`}
              >
                <div className="font-bold text-xs flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  Stefanie Jardim
                </div>
                <div className="text-[10px] text-slate-500 truncate mt-0.5">
                  stefanie.jardim@...
                </div>
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Senha de Administrador:
            </label>
            <div className="relative">
              <input
                ref={inputRef}
                type={showPassword ? 'text' : 'password'}
                placeholder="Digite a senha administrativa"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError(null);
                }}
                className={`w-full pl-9 pr-10 py-2.5 rounded-xl border text-sm font-medium transition-all ${
                  error
                    ? 'border-rose-400 bg-rose-50/50 focus:ring-2 focus:ring-rose-400'
                    : 'border-slate-300 bg-slate-50 focus:bg-white focus:ring-2 focus:ring-[#533082]'
                }`}
              />
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="p-1 text-slate-400 hover:text-slate-600 absolute right-2.5 top-2 rounded"
                title={showPassword ? 'Ocultar senha' : 'Ver senha'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              Senha protegida para administradores do sistema OftalmoMed.
            </p>
          </div>

          {/* Feedback Messages */}
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-start gap-2 animate-in fade-in">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.2" />
              <span>{error}</span>
            </div>
          )}

          {isSuccess && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 flex items-center gap-2 animate-in fade-in">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span className="font-semibold">Senha confirmada! Acessando modo administrador...</span>
            </div>
          )}

          {/* Action Buttons */}
          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-slate-300 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-[#533082] hover:bg-[#43236b] text-white rounded-xl text-xs font-bold transition-all shadow-xs flex items-center gap-1.5"
            >
              <Crown className="w-3.5 h-3.5 text-amber-300" />
              <span>Entrar como Administrador</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
