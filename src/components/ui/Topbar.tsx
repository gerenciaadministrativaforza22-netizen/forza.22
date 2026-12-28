import React from 'react';
import { Menu, BellRing, Plus, RefreshCw, Search } from 'lucide-react';
import { Role } from '../../types';

interface TopbarProps {
  currentView: string;
  onOpenMobileMenu: () => void;
  exchangeRate: number;
  alertCount: number;
  onOpenNotifications: () => void;
  onNewPayment: () => void;
  onOpenCommandPalette?: () => void;
  currentRole?: Role;
  isLoading?: boolean;
}

const VIEW_TITLES: Record<string, { title: string; subtitle: string }> = {
  dashboard: { title: 'Panel Principal', subtitle: 'Resumen ejecutivo y control fiscal' },
  payments: { title: 'Categoría Fiscal', subtitle: 'Carga y gestión de obligaciones' },
  notifications: { title: 'Notificaciones', subtitle: 'Alertas y seguimiento operativo' },
  approvals: { title: 'Aprobaciones', subtitle: 'Revisión y auditoría de comprobantes' },
  network: { title: 'Estado de Red', subtitle: 'Salud fiscal por sucursal' },
  calendar: { title: 'Planificación Anual', subtitle: 'Calendario y presupuestos' },
  payroll: { title: 'Nómina', subtitle: 'Expedientes y recibos laborales' },
  invoices: { title: 'Facturación', subtitle: 'Emisión y control de facturas' },
  predictive: { title: 'Análisis Predictivo', subtitle: 'Proyecciones y tendencias' },
  evaluation: { title: 'Evaluación', subtitle: 'Indicadores de desempeño' },
  reports: { title: 'Reportes', subtitle: 'Informes y exportaciones' },
  presidency: { title: 'Presidencia', subtitle: 'Vista consolidada de dirección' },
  chat: { title: 'Chat Interno', subtitle: 'Comunicación del equipo' },
  settings: { title: 'Configuración', subtitle: 'Perfil, tasa BCV y permisos' },
};

export const Topbar: React.FC<TopbarProps> = ({
  currentView,
  onOpenMobileMenu,
  exchangeRate,
  alertCount,
  onOpenNotifications,
  onNewPayment,
  onOpenCommandPalette,
  currentRole,
  isLoading,
}) => {
  const meta = VIEW_TITLES[currentView] || { title: 'Forza 22', subtitle: '' };
  const canCreatePayment = currentRole === Role.ADMIN || currentRole === Role.SUPER_ADMIN;

  return (
    <header className="h-14 shrink-0 border-b border-[var(--surface-border)] bg-[var(--surface-card)]/90 backdrop-blur-md px-4 lg:px-6 flex items-center justify-between gap-4 z-30">
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={onOpenMobileMenu}
          className="lg:hidden p-2 -ml-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#181c26] rounded-lg transition-colors"
          aria-label="Abrir menú"
        >
          <Menu size={20} />
        </button>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="text-sm lg:text-base font-bold text-slate-900 dark:text-white truncate leading-tight">
              {meta.title}
            </h2>
            {isLoading && (
              <RefreshCw size={13} className="animate-spin text-brand-600 dark:text-brand-400 shrink-0" />
            )}
          </div>
          {meta.subtitle && (
            <p className="hidden sm:block text-[11px] text-slate-500 dark:text-slate-400 truncate leading-tight">
              {meta.subtitle}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 lg:gap-3 shrink-0">
        {/* Búsqueda rápida / Command Palette */}
        {onOpenCommandPalette && (
          <button
            onClick={onOpenCommandPalette}
            className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-[var(--surface-muted)] hover:bg-slate-200/70 dark:hover:bg-[#1f2430] border border-[var(--surface-border)] text-xs text-slate-500 dark:text-slate-400 transition-colors cursor-pointer"
            title="Búsqueda rápida (Ctrl + K)"
            aria-label="Abrir búsqueda rápida"
          >
            <Search size={14} />
            <span className="hidden md:inline">Buscar...</span>
            <kbd className="hidden md:inline-flex items-center px-1.5 py-0.5 text-[10px] font-mono font-semibold bg-[var(--surface-card)] border border-[var(--surface-border)] rounded text-slate-500 dark:text-slate-400">
              Ctrl K
            </kbd>
          </button>
        )}

        {/* Tasa BCV en vivo */}
        <div
          className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--surface-muted)] border border-[var(--surface-border)] text-xs"
          title="Tasa de cambio activa ($ / Bs.)"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
          <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">BCV</span>
          <span className="font-mono font-semibold text-slate-800 dark:text-slate-100 tabular-nums">
            Bs. {exchangeRate.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </span>
        </div>

        {/* Botón Notificaciones */}
        <button
          onClick={onOpenNotifications}
          className="relative p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-[var(--surface-muted)] transition-colors cursor-pointer"
          title="Ver notificaciones"
          aria-label="Notificaciones"
        >
          <BellRing size={18} />
          {alertCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
              {alertCount > 99 ? '99+' : alertCount}
            </span>
          )}
        </button>

        {/* Acción Primaria compacta */}
        {canCreatePayment && currentView !== 'payments' && (
          <button
            onClick={onNewPayment}
            className="btn-primary !py-1.5 !px-3 text-xs lg:text-sm"
          >
            <Plus size={16} />
            <span className="hidden sm:inline">Nuevo Pago</span>
          </button>
        )}
      </div>
    </header>
  );
};
