import React, { useState, FC, FormEvent } from 'react';
import { User } from '../types';
import { authService } from '../services/auth';
import firebaseConfig from '../firebase-applet-config.json';
import {
  Loader2,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
  Sun,
  Moon,
  BarChart3,
  Clock,
  FileCheck2,
  Building2
} from 'lucide-react';
import { APP_LOGO_URL } from '../constants';
import { useTheme } from './ThemeContext';

interface LoginProps {
  onLoginSuccess: (user: User) => void;
}

export const Login: FC<LoginProps> = ({ onLoginSuccess }) => {
  const { theme, toggleTheme } = useTheme();
  const [isRecovering, setIsRecovering] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [showDebug, setShowDebug] = useState(false);

  const isDev = import.meta.env.DEV;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setIsLoading(true);

    try {
      if (isRecovering) {
        if (!email) throw new Error('Por favor ingrese su correo.');
        const msg = await authService.recoverPassword(email);
        setSuccessMsg(msg);
        setTimeout(() => {
          setIsRecovering(false);
          setSuccessMsg(null);
        }, 3000);
      } else {
        if (!email || !password) throw new Error('Credenciales incompletas.');
        const user = await authService.login(email, password);
        onLoginSuccess(user);
      }
    } catch (err: any) {
      setError(err.message || 'Ocurrió un error inesperado.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError(null);
    setIsLoading(true);
    try {
      const user = await authService.loginWithGoogle();
      onLoginSuccess(user);
    } catch (err: any) {
      setError(err.message || 'Error al iniciar sesión con Google.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--surface-canvas)] flex items-center justify-center p-4 lg:p-8 font-sans transition-colors duration-200">
      <div className="w-full max-w-5xl bg-[var(--surface-card)] rounded-3xl overflow-hidden flex flex-col lg:flex-row border border-[var(--surface-border)] shadow-[0_12px_40px_rgba(15,23,42,0.08)] dark:shadow-none">

        {/* Panel Izquierdo: Editorial Técnico */}
        <div className="hidden lg:flex w-[46%] relative bg-[#0B1215] text-white p-10 flex-col justify-between overflow-hidden">
          {/* Patrón de cuadrícula sutil */}
          <div
            className="absolute inset-0 opacity-[0.06]"
            style={{
              backgroundImage: 'linear-gradient(to right, #99f6e4 1px, transparent 1px), linear-gradient(to bottom, #99f6e4 1px, transparent 1px)',
              backgroundSize: '36px 36px',
            }}
          />
          <div className="absolute -bottom-24 -left-24 w-72 h-72 bg-brand-700/25 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white p-1 overflow-hidden shrink-0">
              <img src={APP_LOGO_URL} alt="Forza 22" className="w-full h-full object-contain" />
            </div>
            <div>
              <p className="font-bold text-lg tracking-tight leading-none" style={{ fontFamily: 'var(--font-display)' }}>
                Forza 22
              </p>
              <p className="text-[10px] font-semibold text-brand-300 uppercase tracking-[0.16em] mt-1">
                Sistema de Control Fiscal
              </p>
            </div>
          </div>

          <div className="relative z-10 space-y-6 my-auto py-8">
            <h1 className="text-3xl font-bold leading-[1.15] tracking-tight text-white">
              Precisión operativa para cada sucursal y obligación fiscal.
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed max-w-sm">
              Centraliza comprobantes, aprobaciones de auditoría, nómina y presupuestos con trazabilidad en tiempo real.
            </p>

            <div className="space-y-3 pt-2">
              <div className="flex items-start gap-3 p-3 rounded-xl bg-white/[0.04] border border-white/[0.08]">
                <FileCheck2 size={18} className="text-brand-400 mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs font-semibold text-white">Auditoría con trazabilidad</p>
                  <p className="text-[11px] text-slate-400">Historial completo de aprobaciones, devoluciones y correcciones.</p>
                </div>
              </div>
              <div className="flex items-start gap-3 p-3 rounded-xl bg-white/[0.04] border border-white/[0.08]">
                <Building2 size={18} className="text-brand-400 mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs font-semibold text-white">Control multi-tienda</p>
                  <p className="text-[11px] text-slate-400">Supervisión unificada por sucursal, categoría fiscal y presupuesto.</p>
                </div>
              </div>
              <div className="flex items-start gap-3 p-3 rounded-xl bg-white/[0.04] border border-white/[0.08]">
                <Clock size={18} className="text-brand-400 mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs font-semibold text-white">Alertas y tasa BCV integrada</p>
                  <p className="text-[11px] text-slate-400">Monitoreo de vencimientos con conversión USD / Bs. al instante.</p>
                </div>
              </div>
            </div>
          </div>

          <div className="relative z-10 flex items-center justify-between text-[11px] text-slate-400 border-t border-white/[0.08] pt-4">
            <span>Forza 22 Enterprise</span>
            <span className="font-mono text-brand-300">v2.2</span>
          </div>
        </div>

        {/* Panel Derecho: Formulario */}
        <div className="w-full lg:w-[54%] p-7 sm:p-10 lg:p-12 flex flex-col justify-center relative">
          <div className="absolute top-5 right-5 flex items-center gap-2">
            {isDev && (
              <button
                onClick={() => setShowDebug(!showDebug)}
                className="p-2 rounded-lg text-slate-500 hover:bg-[var(--surface-muted)] transition-colors cursor-pointer"
                title="Información de Depuración (solo DEV)"
              >
                <BarChart3 size={18} />
              </button>
            )}
            <button
              onClick={toggleTheme}
              className="p-2 rounded-lg text-slate-500 hover:bg-[var(--surface-muted)] border border-[var(--surface-border)] transition-colors cursor-pointer"
              title={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
            >
              {theme === 'dark' ? <Sun size={17} className="text-amber-400" /> : <Moon size={17} />}
            </button>
          </div>

          {/* Logo solo en móvil */}
          <div className="flex lg:hidden items-center gap-2.5 mb-8">
            <img src={APP_LOGO_URL} alt="Forza 22" className="w-9 h-9 rounded-xl border border-[var(--surface-border)]" />
            <div>
              <span className="text-lg font-bold text-slate-900 dark:text-white tracking-tight block leading-none">Forza 22</span>
              <span className="text-[10px] font-semibold text-brand-700 dark:text-brand-400 uppercase tracking-[0.14em]">Control Fiscal</span>
            </div>
          </div>

          <div className="max-w-sm w-full mx-auto">
            {showDebug && isDev ? (
              <div className="space-y-5">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">Información de Depuración</h2>
                <div className="bg-[var(--surface-muted)] p-4 rounded-xl border border-[var(--surface-border)] space-y-3">
                  <div>
                    <p className="label-caps mb-1">Dominio Actual</p>
                    <code className="text-xs text-brand-700 dark:text-brand-400 font-mono break-all">{window.location.hostname}</code>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-500">API Key:</span>
                    <code className="font-mono font-semibold text-slate-700 dark:text-slate-200">{firebaseConfig.apiKey.substring(0, 10)}...</code>
                  </div>
                </div>
                <button onClick={() => setShowDebug(false)} className="btn-secondary w-full">
                  Volver al inicio de sesión
                </button>
              </div>
            ) : (
              <>
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-1.5">
                  {isRecovering ? 'Recuperar acceso' : 'Iniciar sesión'}
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400 mb-7">
                  {isRecovering
                    ? 'Ingrese su correo corporativo para recibir instrucciones.'
                    : 'Acceda con sus credenciales al panel de Forza 22.'}
                </p>

                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Correo electrónico</label>
                    <div className="relative">
                      <Mail className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="input-field !pl-10"
                        placeholder="usuario@empresa.com"
                        required
                      />
                    </div>
                  </div>

                  {!isRecovering && (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Contraseña</label>
                        <button
                          type="button"
                          onClick={() => { setIsRecovering(true); setError(null); }}
                          className="text-xs font-medium text-brand-700 dark:text-brand-400 hover:underline cursor-pointer"
                        >
                          ¿Olvidó su clave?
                        </button>
                      </div>
                      <div className="relative">
                        <Lock className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type={showPassword ? 'text' : 'password'}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          className="input-field !pl-10 !pr-10"
                          placeholder="••••••••"
                          required
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                        >
                          {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>
                  )}

                  {error && (
                    <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 rounded-xl flex items-center gap-2 text-rose-700 dark:text-rose-300 text-xs font-medium">
                      <ShieldCheck size={15} className="shrink-0" />
                      <span>{error}</span>
                    </div>
                  )}
                  {successMsg && (
                    <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/50 rounded-xl flex items-center gap-2 text-emerald-700 dark:text-emerald-300 text-xs font-medium">
                      <CheckCircle2 size={15} className="shrink-0" />
                      <span>{successMsg}</span>
                    </div>
                  )}

                  <button type="submit" disabled={isLoading} className="btn-primary w-full !py-2.5 mt-1">
                    {isLoading ? (
                      <Loader2 size={18} className="animate-spin" />
                    ) : isRecovering ? (
                      'Enviar enlace de recuperación'
                    ) : (
                      <>
                        <span>Entrar al sistema</span>
                        <ArrowRight size={16} />
                      </>
                    )}
                  </button>

                  {!isRecovering && (
                    <>
                      <div className="relative py-2">
                        <div className="absolute inset-0 flex items-center">
                          <div className="w-full border-t border-[var(--surface-border)]" />
                        </div>
                        <div className="relative flex justify-center">
                          <span className="bg-[var(--surface-card)] px-2.5 text-[10px] font-semibold uppercase tracking-widest text-slate-400">
                            o continuar con
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={handleGoogleLogin}
                        disabled={isLoading}
                        className="btn-secondary w-full !py-2.5"
                      >
                        <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="Google" className="w-4 h-4" />
                        <span>Cuenta de Google</span>
                      </button>
                    </>
                  )}
                </form>

                {isRecovering && (
                  <button
                    onClick={() => { setIsRecovering(false); setError(null); setSuccessMsg(null); }}
                    className="mt-5 w-full text-center text-xs font-medium text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
                  >
                    ← Volver al inicio de sesión
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
