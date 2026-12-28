import React, { useState, useEffect, FC } from 'react';
import {
  FileText,
  CheckSquare,
  PieChart,
  Calendar,
  Settings,
  LogOut,
  Building2,
  BellRing,
  Sun,
  Moon,
  Download,
  X,
  ChevronLeft,
  ChevronRight,
  Users,
  Activity,
  BarChart3,
  CreditCard,
  MessageSquare,
  LayoutDashboard
} from 'lucide-react';
import { Role, User } from '../types';
import { useTheme } from './ThemeContext';
import { APP_LOGO_URL } from '../constants';

interface SidebarProps {
  currentView: string;
  setCurrentView: (view: string) => void;
  currentRole: Role;
  currentUser?: User | null;
  onChangeRole: (role: Role) => void;
  onLogout: () => void;
  isMobileOpen: boolean;
  closeMobileMenu: () => void;
  installPrompt: any;
  onInstallClick: () => void;
  onPaymentsClick?: () => void;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  badges?: Partial<Record<string, number>>;
}

interface NavGroup {
  label: string;
  items: {
    id: string;
    label: string;
    icon: React.ComponentType<{ size?: number; className?: string }>;
    roles: Role[];
  }[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Operación',
    items: [
      { id: 'dashboard', label: 'Panel Principal', icon: LayoutDashboard, roles: [Role.ADMIN, Role.SUPER_ADMIN, Role.AUDITOR, Role.PRESIDENT] },
      { id: 'payments', label: 'Categoría Fiscal', icon: FileText, roles: [Role.ADMIN, Role.SUPER_ADMIN] },
      { id: 'approvals', label: 'Aprobaciones', icon: CheckSquare, roles: [Role.AUDITOR, Role.SUPER_ADMIN, Role.PRESIDENT] },
      { id: 'network', label: 'Estado de Red', icon: Building2, roles: [Role.ADMIN, Role.PRESIDENT, Role.SUPER_ADMIN] },
    ],
  },
  {
    label: 'Finanzas & RRHH',
    items: [
      { id: 'payroll', label: 'Nómina', icon: Users, roles: [Role.ADMIN, Role.SUPER_ADMIN, Role.PRESIDENT] },
      { id: 'invoices', label: 'Facturación', icon: CreditCard, roles: [Role.ADMIN, Role.SUPER_ADMIN, Role.PRESIDENT] },
      { id: 'calendar', label: 'Planificación Anual', icon: Calendar, roles: [Role.ADMIN, Role.AUDITOR, Role.SUPER_ADMIN, Role.PRESIDENT] },
    ],
  },
  {
    label: 'Inteligencia',
    items: [
      { id: 'reports', label: 'Reportes', icon: PieChart, roles: [Role.PRESIDENT, Role.SUPER_ADMIN, Role.ADMIN] },
      { id: 'presidency', label: 'Presidencia', icon: BarChart3, roles: [Role.PRESIDENT, Role.SUPER_ADMIN] },
      { id: 'predictive', label: 'Análisis Predictivo', icon: Activity, roles: [Role.SUPER_ADMIN, Role.PRESIDENT, Role.AUDITOR] },
      { id: 'evaluation', label: 'Evaluación', icon: BarChart3, roles: [Role.ADMIN, Role.AUDITOR, Role.SUPER_ADMIN] },
    ],
  },
  {
    label: 'Equipo & Sistema',
    items: [
      { id: 'chat', label: 'Chat Interno', icon: MessageSquare, roles: [Role.ADMIN, Role.AUDITOR, Role.PRESIDENT, Role.SUPER_ADMIN] },
      { id: 'notifications', label: 'Notificaciones', icon: BellRing, roles: [Role.ADMIN, Role.AUDITOR, Role.PRESIDENT, Role.SUPER_ADMIN] },
      { id: 'settings', label: 'Configuración', icon: Settings, roles: [Role.ADMIN, Role.AUDITOR, Role.PRESIDENT, Role.SUPER_ADMIN] },
    ],
  },
];

export const Sidebar: FC<SidebarProps> = ({
  currentView,
  setCurrentView,
  currentRole,
  currentUser,
  onLogout,
  isMobileOpen,
  closeMobileMenu,
  installPrompt,
  onInstallClick,
  onPaymentsClick,
  isCollapsed,
  onToggleCollapse,
  badges = {},
}) => {
  const { theme, toggleTheme } = useTheme();
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [APP_LOGO_URL]);

  const showLabels = !isCollapsed || isMobileOpen;

  return (
    <>
      {isMobileOpen && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-[2px] z-40 lg:hidden"
          onClick={closeMobileMenu}
        />
      )}

      <aside
        className={`
          fixed top-0 bottom-0 left-0 z-50
          bg-[var(--surface-card)] border-r border-[var(--surface-border)]
          flex flex-col transition-all duration-200 ease-out
          ${isMobileOpen ? 'translate-x-0 w-64' : '-translate-x-full lg:translate-x-0'}
          ${!isMobileOpen && isCollapsed ? 'lg:w-[76px]' : 'lg:w-64'}
        `}
      >
        {/* Brand Header */}
        <div className={`border-b border-[var(--surface-border)] ${showLabels ? 'px-4 py-3.5' : 'px-3 py-3.5 flex flex-col items-center gap-3'}`}>
          <div className={`flex items-center ${showLabels ? 'justify-between' : 'flex-col gap-3'}`}>
            <div className="flex items-center gap-2.5 overflow-hidden">
              <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 bg-[var(--surface-muted)] border border-[var(--surface-border)] overflow-hidden">
                {!imgError ? (
                  <img
                    src={APP_LOGO_URL}
                    alt="Forza 22"
                    className="w-full h-full object-cover"
                    onError={() => setImgError(true)}
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <Building2 className="text-brand-600 w-5 h-5" />
                )}
              </div>
              {showLabels && (
                <div className="flex flex-col min-w-0">
                  <span className="font-bold text-base tracking-tight text-slate-900 dark:text-white leading-none" style={{ fontFamily: 'var(--font-display)' }}>
                    Forza 22
                  </span>
                  <span className="text-[10px] font-semibold text-brand-700 dark:text-brand-400 uppercase tracking-[0.14em] mt-1">
                    Control Fiscal
                  </span>
                </div>
              )}
            </div>

            <button
              onClick={onToggleCollapse}
              className="hidden lg:flex p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-[var(--surface-muted)] transition-colors cursor-pointer"
              aria-label={isCollapsed ? 'Expandir barra lateral' : 'Colapsar barra lateral'}
            >
              {isCollapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
            </button>

            <button
              onClick={closeMobileMenu}
              className="lg:hidden p-1.5 text-slate-500 hover:text-slate-900 dark:hover:text-white rounded-lg"
              aria-label="Cerrar menú"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Grouped Navigation */}
        <nav className="flex-1 px-2.5 py-3 space-y-5 overflow-y-auto custom-scrollbar">
          {NAV_GROUPS.map((group) => {
            const visibleItems = group.items.filter((item) => item.roles.includes(currentRole));
            if (visibleItems.length === 0) return null;

            return (
              <div key={group.label} className="space-y-0.5">
                {showLabels && (
                  <div className="px-3 mb-1.5">
                    <span className="label-caps">{group.label}</span>
                  </div>
                )}
                {visibleItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = currentView === item.id;
                  const badgeCount = badges[item.id] || 0;

                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        setCurrentView(item.id);
                        if (item.id === 'payments' && onPaymentsClick) {
                          onPaymentsClick();
                        }
                        closeMobileMenu();
                      }}
                      title={!showLabels ? item.label : undefined}
                      className={`
                        relative w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm transition-colors cursor-pointer
                        ${!showLabels ? 'justify-center px-0' : ''}
                        ${isActive
                          ? 'bg-brand-50 dark:bg-brand-950/60 text-brand-800 dark:text-brand-300 font-semibold'
                          : 'text-slate-600 dark:text-slate-400 hover:bg-[var(--surface-muted)] hover:text-slate-900 dark:hover:text-slate-100 font-medium'}
                      `}
                    >
                      {isActive && (
                        <span className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 rounded-r-full bg-brand-700 dark:bg-brand-400" />
                      )}
                      <Icon
                        size={17}
                        className={isActive ? 'text-brand-700 dark:text-brand-400 shrink-0' : 'text-slate-400 dark:text-slate-500 shrink-0'}
                      />
                      {showLabels && (
                        <span className="truncate flex-1 text-left">{item.label}</span>
                      )}
                      {showLabels && badgeCount > 0 && (
                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full tabular-nums ${
                          item.id === 'payments'
                            ? 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300'
                            : 'bg-brand-100 text-brand-800 dark:bg-brand-900/50 dark:text-brand-300'
                        }`}>
                          {badgeCount > 99 ? '99+' : badgeCount}
                        </span>
                      )}
                      {!showLabels && badgeCount > 0 && (
                        <span className="absolute top-1.5 right-2.5 w-2 h-2 rounded-full bg-rose-500" />
                      )}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </nav>

        {/* Footer: Install, Theme, User Profile & Logout */}
        <div className="p-2.5 border-t border-[var(--surface-border)] space-y-2">
          {installPrompt && (
            <button
              onClick={onInstallClick}
              className={`btn-primary w-full !py-2 text-xs ${!showLabels ? '!px-0' : ''}`}
              title={!showLabels ? 'Instalar App' : undefined}
            >
              <Download size={15} />
              {showLabels && <span>Instalar App</span>}
            </button>
          )}

          <button
            onClick={toggleTheme}
            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-[var(--surface-muted)] hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer ${!showLabels ? 'justify-center px-0' : ''}`}
            title={!showLabels ? `Tema: ${theme === 'dark' ? 'Oscuro' : 'Claro'}` : undefined}
          >
            {theme === 'dark' ? <Sun size={16} className="text-amber-400 shrink-0" /> : <Moon size={16} className="text-slate-500 shrink-0" />}
            {showLabels && <span>Tema {theme === 'dark' ? 'oscuro' : 'claro'}</span>}
          </button>

          {currentUser && (
            <div className={`flex items-center gap-2.5 rounded-xl bg-[var(--surface-muted)] border border-[var(--surface-border)] ${showLabels ? 'p-2' : 'p-1.5 justify-center'}`}>
              <div className="w-8 h-8 rounded-full bg-brand-100 dark:bg-brand-900/50 flex items-center justify-center text-brand-800 dark:text-brand-300 font-bold text-xs overflow-hidden shrink-0">
                {currentUser.avatar ? (
                  <img src={currentUser.avatar} alt={currentUser.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                ) : (
                  currentUser.name?.charAt(0).toUpperCase() || '?'
                )}
              </div>
              {showLabels && (
                <div className="flex flex-col min-w-0 flex-1">
                  <span className="text-xs font-semibold text-slate-900 dark:text-white truncate">{currentUser.name}</span>
                  <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 truncate">{currentRole}</span>
                </div>
              )}
            </div>
          )}

          <button
            onClick={onLogout}
            className={`w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl transition-colors cursor-pointer ${!showLabels ? 'justify-center px-0' : ''}`}
            title={!showLabels ? 'Cerrar Sesión' : undefined}
          >
            <LogOut size={16} className="shrink-0" />
            {showLabels && <span>Cerrar sesión</span>}
          </button>
        </div>
      </aside>
    </>
  );
};
