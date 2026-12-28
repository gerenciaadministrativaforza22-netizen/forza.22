import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Search,
  LayoutDashboard,
  FileText,
  CheckSquare,
  Building2,
  Users,
  CreditCard,
  Calendar,
  PieChart,
  BarChart3,
  Activity,
  MessageSquare,
  BellRing,
  Settings,
  Plus,
  Moon,
  Sun,
  CornerDownLeft,
  X
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { Payment, Role, Store } from '../../types';
import { useTheme } from '../ThemeContext';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  currentRole: Role;
  onNavigate: (view: string) => void;
  onNewPayment: () => void;
  payments: Payment[];
  stores: Store[];
  onEditPayment: (payment: Payment) => void;
}

interface CommandItem {
  id: string;
  group: string;
  label: string;
  subtitle?: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  action: () => void;
  keywords?: string;
}

const ALL_NAV_ITEMS = [
  { id: 'dashboard', label: 'Panel Principal', icon: LayoutDashboard, roles: [Role.ADMIN, Role.SUPER_ADMIN, Role.AUDITOR, Role.PRESIDENT] },
  { id: 'payments', label: 'Categoría Fiscal', icon: FileText, roles: [Role.ADMIN, Role.SUPER_ADMIN] },
  { id: 'approvals', label: 'Aprobaciones', icon: CheckSquare, roles: [Role.AUDITOR, Role.SUPER_ADMIN, Role.PRESIDENT] },
  { id: 'network', label: 'Estado de Red', icon: Building2, roles: [Role.ADMIN, Role.PRESIDENT, Role.SUPER_ADMIN] },
  { id: 'payroll', label: 'Nómina', icon: Users, roles: [Role.ADMIN, Role.SUPER_ADMIN, Role.PRESIDENT] },
  { id: 'invoices', label: 'Facturación', icon: CreditCard, roles: [Role.ADMIN, Role.SUPER_ADMIN, Role.PRESIDENT] },
  { id: 'calendar', label: 'Planificación Anual', icon: Calendar, roles: [Role.ADMIN, Role.AUDITOR, Role.SUPER_ADMIN, Role.PRESIDENT] },
  { id: 'reports', label: 'Reportes', icon: PieChart, roles: [Role.PRESIDENT, Role.SUPER_ADMIN, Role.ADMIN] },
  { id: 'presidency', label: 'Presidencia', icon: BarChart3, roles: [Role.PRESIDENT, Role.SUPER_ADMIN] },
  { id: 'predictive', label: 'Análisis Predictivo', icon: Activity, roles: [Role.SUPER_ADMIN, Role.PRESIDENT, Role.AUDITOR] },
  { id: 'evaluation', label: 'Evaluación', icon: BarChart3, roles: [Role.ADMIN, Role.AUDITOR, Role.SUPER_ADMIN] },
  { id: 'chat', label: 'Chat Interno', icon: MessageSquare, roles: [Role.ADMIN, Role.AUDITOR, Role.PRESIDENT, Role.SUPER_ADMIN] },
  { id: 'notifications', label: 'Notificaciones', icon: BellRing, roles: [Role.ADMIN, Role.AUDITOR, Role.PRESIDENT, Role.SUPER_ADMIN] },
  { id: 'settings', label: 'Configuración', icon: Settings, roles: [Role.ADMIN, Role.AUDITOR, Role.PRESIDENT, Role.SUPER_ADMIN] },
];

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  isOpen,
  onClose,
  currentRole,
  onNavigate,
  onNewPayment,
  payments,
  stores,
  onEditPayment,
}) => {
  const { theme, toggleTheme } = useTheme();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [isOpen]);

  const items = useMemo<CommandItem[]>(() => {
    const q = query.trim().toLowerCase();
    const list: CommandItem[] = [];

    // Acciones rápidas
    if (currentRole === Role.ADMIN || currentRole === Role.SUPER_ADMIN) {
      list.push({
        id: 'action-new-payment',
        group: 'Acciones rápidas',
        label: 'Cargar nuevo pago fiscal',
        subtitle: 'Abrir formulario de Categoría Fiscal',
        icon: Plus,
        keywords: 'nuevo crear pago cargar factura',
        action: () => {
          onNewPayment();
          onClose();
        },
      });
    }

    list.push({
      id: 'action-toggle-theme',
      group: 'Acciones rápidas',
      label: theme === 'dark' ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro',
      subtitle: 'Alternar apariencia de la interfaz',
      icon: theme === 'dark' ? Sun : Moon,
      keywords: 'tema oscuro claro modo dark light',
      action: () => {
        toggleTheme();
        onClose();
      },
    });

    // Navegación permitida por rol
    ALL_NAV_ITEMS.filter((item) => item.roles.includes(currentRole)).forEach((item) => {
      list.push({
        id: `nav-${item.id}`,
        group: 'Navegación',
        label: item.label,
        icon: item.icon,
        keywords: item.id,
        action: () => {
          onNavigate(item.id);
          onClose();
        },
      });
    });

    // Resultados de pagos cuando hay búsqueda
    if (q.length >= 2) {
      payments
        .filter(
          (p) =>
            p.id.toLowerCase().includes(q) ||
            p.specificType.toLowerCase().includes(q) ||
            p.storeName.toLowerCase().includes(q)
        )
        .slice(0, 5)
        .forEach((p) => {
          list.push({
            id: `pay-${p.id}`,
            group: 'Pagos',
            label: `${p.specificType}`,
            subtitle: `${p.id} · ${p.storeName} · $${p.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}`,
            icon: FileText,
            action: () => {
              onEditPayment(p);
              onClose();
            },
          });
        });

      stores
        .filter((s) => s.name.toLowerCase().includes(q) || s.location.toLowerCase().includes(q))
        .slice(0, 4)
        .forEach((s) => {
          list.push({
            id: `store-${s.id}`,
            group: 'Sucursales',
            label: s.name,
            subtitle: `${s.location} · ${s.status}`,
            icon: Building2,
            action: () => {
              onNavigate('network');
              onClose();
            },
          });
        });
    }

    if (!q) return list;

    return list.filter((item) => {
      const haystack = `${item.label} ${item.subtitle || ''} ${item.keywords || ''}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [query, currentRole, theme, toggleTheme, onNavigate, onNewPayment, onClose, payments, stores, onEditPayment]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) => (items.length ? (prev + 1) % items.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) => (items.length ? (prev - 1 + items.length) % items.length : 0));
      } else if (e.key === 'Enter' && items[activeIndex]) {
        e.preventDefault();
        items[activeIndex].action();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, items, activeIndex, onClose]);

  const grouped = useMemo(() => {
    return items.reduce<Record<string, { item: CommandItem; flatIndex: number }[]>>((acc, item, idx) => {
      if (!acc[item.group]) acc[item.group] = [];
      acc[item.group].push({ item, flatIndex: idx });
      return acc;
    }, {});
  }, [items]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[150] flex items-start justify-center pt-[12vh] px-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14 }}
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-[2px]"
            onClick={onClose}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: -6 }}
            transition={{ duration: 0.15, ease: 'easeOut' }}
            className="relative z-10 w-full max-w-lg surface-card shadow-2xl overflow-hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Búsqueda rápida"
          >
            {/* Input */}
            <div className="flex items-center gap-3 px-4 py-3 border-b border-[var(--surface-border)]">
              <Search size={17} className="text-slate-400 shrink-0" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar módulo, pago (ID/concepto) o sucursal..."
                className="flex-1 bg-transparent text-sm text-slate-900 dark:text-white placeholder:text-slate-400 outline-none"
              />
              <button
                onClick={onClose}
                className="p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-[var(--surface-muted)] cursor-pointer"
                aria-label="Cerrar"
              >
                <X size={15} />
              </button>
            </div>

            {/* Results */}
            <div className="max-h-[55vh] overflow-y-auto p-2 custom-scrollbar">
              {items.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-500">
                  Sin resultados para &ldquo;{query}&rdquo;.
                </div>
              ) : (
                Object.entries(grouped).map(([group, groupItems]) => (
                  <div key={group} className="mb-2 last:mb-0">
                    <div className="px-2.5 py-1.5">
                      <span className="label-caps">{group}</span>
                    </div>
                    {groupItems.map(({ item, flatIndex }) => {
                      const Icon = item.icon;
                      const isActive = flatIndex === activeIndex;
                      return (
                        <button
                          key={item.id}
                          onMouseEnter={() => setActiveIndex(flatIndex)}
                          onClick={item.action}
                          className={`w-full flex items-center gap-3 px-2.5 py-2 rounded-xl text-left transition-colors cursor-pointer ${
                            isActive
                              ? 'bg-brand-50 dark:bg-brand-950/60 text-brand-900 dark:text-brand-200'
                              : 'text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          <div
                            className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border ${
                              isActive
                                ? 'bg-brand-700 text-white border-brand-700'
                                : 'bg-[var(--surface-muted)] text-slate-500 border-[var(--surface-border)]'
                            }`}
                          >
                            <Icon size={14} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-semibold truncate">{item.label}</p>
                            {item.subtitle && (
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate font-mono">
                                {item.subtitle}
                              </p>
                            )}
                          </div>
                          {isActive && <CornerDownLeft size={13} className="text-brand-600 dark:text-brand-400 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                ))
              )}
            </div>

            {/* Footer */}
            <div className="px-4 py-2 border-t border-[var(--surface-border)] bg-[var(--surface-muted)] flex items-center justify-between text-[10px] text-slate-500">
              <span>↑↓ navegar · Enter abrir</span>
              <span className="font-mono">ESC cerrar</span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
