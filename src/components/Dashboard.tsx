import React from 'react';
import { FixedSizeList } from 'react-window';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  AlertTriangle,
  DollarSign,
  FileText,
  Zap,
  Wifi,
  Droplets,
  Filter,
  Clock,
  Activity,
  XCircle,
  Wallet,
  AlertCircle,
  RefreshCw,
  Download,
  ChevronUp,
  ChevronDown,
  ArrowUpDown,
  Loader2,
  Building2,
  CheckCircle2
} from 'lucide-react';
import { Payment, PaymentStatus, PayrollEntry, Role, User, Store, BudgetEntry } from '../types';
import { formatDate, formatDateTime } from '../utils';
import { useExchangeRate } from '../contexts/ExchangeRateContext';
import { StripePaymentModal } from './StripePaymentModal';
import { getStoreFiscalHealth } from '../fiscalUtils';
import { IS_OFFLINE_MODE } from '../services/firestoreService';

interface DashboardProps {
  payments: Payment[];
  budgets: BudgetEntry[];
  payrollEntries: PayrollEntry[];
  onNewPayment: () => void;
  onEditPayment: (payment: Payment) => void;
  onPaymentSuccess: (paymentId: string) => void;
  currentUser?: User | null;
  stores: Store[];
  onLoadMore?: () => void;
  hasMore?: boolean;
  isLoadingMore?: boolean;
}

export const Dashboard: React.FC<DashboardProps> = ({
  payments,
  budgets,
  payrollEntries,
  onEditPayment,
  onPaymentSuccess,
  currentUser,
  stores,
  onLoadMore,
  hasMore,
  isLoadingMore,
}) => {
  const [filter, setFilter] = React.useState<'all' | 'pending' | 'overdue' | 'approved' | 'rejected'>('all');
  const [paymentToPay, setPaymentToPay] = React.useState<Payment | null>(null);
  const [sortConfig, setSortConfig] = React.useState<{ key: 'dueDate' | 'amount' | 'submittedDate' | 'paymentDate'; direction: 'asc' | 'desc' }>({
    key: 'submittedDate',
    direction: 'desc',
  });
  const { exchangeRate } = useExchangeRate();
  const [selectedStoreId, setSelectedStoreId] = React.useState<string>(
    currentUser?.storeIds && currentUser.storeIds.length === 1 ? currentUser.storeIds[0] : 'all'
  );
  const transactionsSectionRef = React.useRef<HTMLDivElement>(null);

  const filteredByStorePayments = React.useMemo(() => {
    if (selectedStoreId === 'all') return payments;
    return payments.filter((p) => p.storeId === selectedStoreId);
  }, [payments, selectedStoreId]);

  const filteredByStoreBudgets = React.useMemo(() => {
    if (selectedStoreId === 'all') return budgets;
    return budgets.filter((b) => b.storeId === selectedStoreId);
  }, [budgets, selectedStoreId]);

  const filteredByStorePayroll = React.useMemo(() => {
    if (selectedStoreId === 'all') return payrollEntries;
    return payrollEntries.filter((e) => e.storeId === selectedStoreId);
  }, [payrollEntries, selectedStoreId]);

  const fiscalHealth = React.useMemo(() => {
    if (selectedStoreId === 'all') return 'slate';
    const store = stores.find((s) => s.id === selectedStoreId);
    return getStoreFiscalHealth(selectedStoreId, payments, budgets, store);
  }, [selectedStoreId, payments, budgets, stores]);

  const handleDownloadFiscalCategoryPDF = () => {
    const doc = new jsPDF();
    const sourcePayments = filteredByStorePayments;

    const grouped = sourcePayments.reduce((acc, p) => {
      if (!acc[p.category]) acc[p.category] = {};
      if (!acc[p.category][p.specificType]) acc[p.category][p.specificType] = [];
      acc[p.category][p.specificType].push(p);
      return acc;
    }, {} as Record<string, Record<string, Payment[]>>);

    doc.setFontSize(18);
    doc.text('Balance de Gestión Fiscal - Forza 22', 14, 20);
    doc.setFontSize(10);
    doc.setTextColor(100, 116, 139);
    doc.text(`Generado: ${formatDateTime(new Date())}`, 14, 28);
    const storeLabel = selectedStoreId === 'all' ? 'Todas las tiendas' : (stores.find((s) => s.id === selectedStoreId)?.name || selectedStoreId);
    doc.text(`Sucursal: ${storeLabel} · Pagos: ${sourcePayments.length}`, 14, 34);

    const grandTotal = sourcePayments.reduce((sum, p) => sum + p.amount, 0);
    doc.setFontSize(12);
    doc.setTextColor(15, 23, 42);
    doc.text(`Monto Total General: $${grandTotal.toLocaleString('en-US', { minimumFractionDigits: 2 })}`, 14, 42);

    let y = 52;

    Object.entries(grouped).forEach(([category, subcategories]) => {
      let categoryTotal = 0;
      Object.values(subcategories).forEach((subList) => {
        categoryTotal += subList.reduce((sum, p) => sum + p.amount, 0);
      });

      if (y > 265) {
        doc.addPage();
        y = 20;
      }

      doc.setFontSize(12);
      doc.setTextColor(15, 118, 110);
      doc.setFont('helvetica', 'bold');
      doc.text(`${category} — $${categoryTotal.toLocaleString('en-US', { minimumFractionDigits: 2 })}`, 14, y);
      y += 7;
      doc.setFont('helvetica', 'normal');

      Object.entries(subcategories).forEach(([subCategory, subPayments]) => {
        const subTotal = subPayments.reduce((sum, p) => sum + p.amount, 0);

        if (y > 265) {
          doc.addPage();
          y = 20;
        }

        doc.setFontSize(10);
        doc.setTextColor(51, 65, 85);
        doc.text(`${subCategory} (Subtotal: $${subTotal.toLocaleString('en-US', { minimumFractionDigits: 2 })})`, 16, y);
        y += 4;

        const tableData = subPayments.map((p) => [
          formatDate(p.submittedDate || p.dueDate),
          p.storeName,
          `$${p.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}`,
          p.status,
        ]);

        autoTable(doc, {
          startY: y,
          head: [['Fecha', 'Tienda', 'Monto', 'Estado']],
          body: tableData,
          theme: 'grid',
          headStyles: { fillColor: [15, 118, 110], textColor: 255 },
          styles: { fontSize: 8, cellPadding: 2 },
          margin: { left: 16 },
          columnStyles: {
            0: { cellWidth: 28 },
            1: { cellWidth: 'auto' },
            2: { cellWidth: 28, halign: 'right' },
            3: { cellWidth: 28 },
          },
        });
        y = ((doc as any).lastAutoTable?.finalY || y + 12) + 8;
      });
      y += 4;
    });

    doc.save(`Balance_Gestion_Fiscal_${new Date().toISOString().split('T')[0]}.pdf`);
  };

  // KPIs calculados sobre la tienda seleccionada
  const unpaidPayments = filteredByStorePayments.filter((p) =>
    [PaymentStatus.PENDING, PaymentStatus.UPLOADED, PaymentStatus.OVERDUE].includes(p.status)
  );
  const totalDue = unpaidPayments.reduce((acc, curr) => acc + curr.amount, 0);
  const totalDueBs = unpaidPayments.reduce((acc, curr) => acc + (curr.dueDateAmountBs || curr.amount * exchangeRate), 0);

  const overduePayments = filteredByStorePayments.filter((p) => p.status === PaymentStatus.OVERDUE);
  const totalOverdue = overduePayments.reduce((acc, curr) => acc + curr.amount, 0);
  const totalOverdueBs = overduePayments.reduce((acc, curr) => acc + (curr.dueDateAmountBs || curr.amount * exchangeRate), 0);

  const totalLiabilities = filteredByStorePayroll.reduce((acc, entry) => {
    const entryLiabilities = entry.employerLiabilities.reduce((sum, l) => sum + l.amount, 0);
    return acc + entryLiabilities;
  }, 0);

  const pendingCount = filteredByStorePayments.filter(
    (p) => p.status === PaymentStatus.PENDING || p.status === PaymentStatus.UPLOADED
  ).length;
  const rejectedCount = filteredByStorePayments.filter((p) => p.status === PaymentStatus.REJECTED).length;

  const approvedPayments = filteredByStorePayments.filter(
    (p) => p.status === PaymentStatus.APPROVED || p.status === PaymentStatus.PAID
  );
  const totalApproved = approvedPayments.reduce((acc, curr) => acc + curr.amount, 0);

  // Presupuesto real proveniente de props (con fallback seguro si aún no hay presupuestos cargados)
  const totalBudget = filteredByStoreBudgets.reduce((sum, b) => sum + b.amount, 0);
  const budgetUtilization = totalBudget > 0 ? (totalApproved / totalBudget) * 100 : 0;
  const overBudgetPayments = filteredByStorePayments.filter((p) => p.isOverBudget);

  const recentPayments = React.useMemo(
    () =>
      [...filteredByStorePayments]
        .sort((a, b) => new Date(b.submittedDate || b.dueDate).getTime() - new Date(a.submittedDate || a.dueDate).getTime())
        .slice(0, 5),
    [filteredByStorePayments]
  );

  const filteredPayments = React.useMemo(() => {
    const result = filteredByStorePayments.filter((payment) => {
      if (filter === 'all') return true;
      if (filter === 'pending') return payment.status === PaymentStatus.PENDING || payment.status === PaymentStatus.UPLOADED;
      if (filter === 'overdue') return payment.status === PaymentStatus.OVERDUE;
      if (filter === 'approved') return payment.status === PaymentStatus.APPROVED || payment.status === PaymentStatus.PAID;
      if (filter === 'rejected') return payment.status === PaymentStatus.REJECTED;
      return true;
    });

    result.sort((a, b) => {
      let valA = 0;
      let valB = 0;

      if (sortConfig.key === 'dueDate') {
        valA = new Date(a.dueDate).getTime();
        valB = new Date(b.dueDate).getTime();
      } else if (sortConfig.key === 'submittedDate') {
        valA = new Date(a.submittedDate || a.dueDate).getTime();
        valB = new Date(b.submittedDate || b.dueDate).getTime();
      } else if (sortConfig.key === 'paymentDate') {
        valA = a.paymentDate ? new Date(a.paymentDate).getTime() : 0;
        valB = b.paymentDate ? new Date(b.paymentDate).getTime() : 0;
      } else if (sortConfig.key === 'amount') {
        valA = a.amount;
        valB = b.amount;
      }

      if (valA < valB) return sortConfig.direction === 'asc' ? -1 : 1;
      if (valA > valB) return sortConfig.direction === 'asc' ? 1 : -1;
      return 0;
    });

    return result;
  }, [filteredByStorePayments, filter, sortConfig]);

  const handleSort = (key: 'dueDate' | 'amount' | 'submittedDate' | 'paymentDate') => {
    setSortConfig((prev) => ({
      key,
      direction: prev.key === key && prev.direction === 'desc' ? 'asc' : 'desc',
    }));
  };

  const getSortIcon = (key: 'dueDate' | 'amount' | 'submittedDate' | 'paymentDate') => {
    if (sortConfig.key !== key) return <ArrowUpDown size={13} className="opacity-35" />;
    return sortConfig.direction === 'asc' ? <ChevronUp size={13} /> : <ChevronDown size={13} />;
  };

  const getIconForType = (type: string) => {
    if (type.includes('Impuesto')) return <Building2 size={16} className="text-brand-700 dark:text-brand-400" />;
    if (type.includes('Electricidad')) return <Zap size={16} className="text-amber-600 dark:text-amber-400" />;
    if (type.includes('Internet')) return <Wifi size={16} className="text-indigo-600 dark:text-indigo-400" />;
    if (type.includes('Agua')) return <Droplets size={16} className="text-cyan-600 dark:text-cyan-400" />;
    return <FileText size={16} className="text-slate-500 dark:text-slate-400" />;
  };

  const getStatusBadge = (status: PaymentStatus) => {
    if (status === PaymentStatus.APPROVED || status === PaymentStatus.PAID) {
      return { cls: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-900/50', dot: 'bg-emerald-500', label: status };
    }
    if (status === PaymentStatus.OVERDUE || status === PaymentStatus.REJECTED) {
      return { cls: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-900/50', dot: 'bg-rose-500', label: status === PaymentStatus.REJECTED ? 'Devuelto' : status };
    }
    return { cls: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-900/50', dot: 'bg-amber-500', label: status };
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      {IS_OFFLINE_MODE && (
        <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/50 text-amber-800 dark:text-amber-200 px-4 py-2.5 rounded-xl flex items-center justify-between gap-3 text-xs font-medium">
          <div className="flex items-center gap-2">
            <Wifi size={16} className="shrink-0" />
            <span>Modo offline activo: los datos mostrados corresponden a la caché local.</span>
          </div>
          <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-amber-200/60 dark:bg-amber-900/60">Offline</span>
        </div>
      )}

      {/* Header y Controles */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
            Resumen fiscal
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Estado de obligaciones, presupuesto y actividad reciente.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
          {(currentUser?.role === Role.ADMIN || currentUser?.role === Role.AUDITOR || currentUser?.role === Role.SUPER_ADMIN || currentUser?.role === Role.PRESIDENT) && (
            <div className="relative flex-1 sm:flex-none min-w-[190px]">
              <select
                value={selectedStoreId}
                onChange={(e) => setSelectedStoreId(e.target.value)}
                disabled={currentUser?.storeIds && currentUser.storeIds.length === 1}
                className="input-field !py-2 !pl-9 !pr-8 text-xs font-semibold appearance-none cursor-pointer disabled:opacity-60"
              >
                {(!currentUser?.storeIds || currentUser.storeIds.length !== 1) && <option value="all">Todas las sucursales</option>}
                {(currentUser?.storeIds && currentUser.storeIds.length > 0
                  ? stores.filter((s) => currentUser.storeIds!.includes(s.id))
                  : stores
                ).map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
              <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={14} />
              <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={14} />
            </div>
          )}

          <button onClick={handleDownloadFiscalCategoryPDF} className="btn-secondary !py-2 text-xs">
            <Download size={14} />
            <span>Exportar PDF</span>
          </button>
        </div>
      </div>

      {/* Salud fiscal por sucursal */}
      {selectedStoreId !== 'all' && (
        <div
          className={`px-4 py-3 rounded-2xl border flex items-center justify-between gap-4 ${
            fiscalHealth === 'red'
              ? 'bg-rose-50/70 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900/50 text-rose-800 dark:text-rose-200'
              : fiscalHealth === 'green'
              ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900/50 text-emerald-800 dark:text-emerald-200'
              : fiscalHealth === 'amber'
              ? 'bg-amber-50/70 dark:bg-amber-950/30 border-amber-200 dark:border-amber-900/50 text-amber-800 dark:text-amber-200'
              : 'surface-card text-slate-600 dark:text-slate-300'
          }`}
        >
          <div className="flex items-center gap-3">
            {fiscalHealth === 'red' ? <AlertCircle size={18} /> : fiscalHealth === 'green' ? <CheckCircle2 size={18} /> : fiscalHealth === 'amber' ? <Clock size={18} /> : <Activity size={18} />}
            <div className="text-xs">
              <span className="font-bold uppercase tracking-wider mr-2">
                {fiscalHealth === 'red' ? 'Atención crítica' : fiscalHealth === 'green' ? 'Sucursal al día' : fiscalHealth === 'amber' ? 'Seguimiento pendiente' : 'Sin alertas'}
              </span>
              <span className="opacity-80">{stores.find((s) => s.id === selectedStoreId)?.name}</span>
            </div>
          </div>
          <span className="hidden sm:inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider opacity-80">
            <span className={`w-1.5 h-1.5 rounded-full ${fiscalHealth === 'red' ? 'bg-rose-500' : fiscalHealth === 'green' ? 'bg-emerald-500' : fiscalHealth === 'amber' ? 'bg-amber-500' : 'bg-slate-400'}`} />
            En tiempo real
          </span>
        </div>
      )}

      {/* Bento KPI Grid (4 indicadores clave) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="surface-card p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="label-caps">Total por pagar</span>
            <DollarSign size={16} className="text-brand-600 dark:text-brand-400" />
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            ${totalDue.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
          </div>
          <div className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 mt-1">
            Bs. {totalDueBs.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="mt-3 pt-3 border-t border-[var(--surface-border)] flex items-center justify-between text-[11px]">
            <span className="text-slate-500">{unpaidPayments.length} obligación(es)</span>
            <span className="font-semibold text-amber-600 dark:text-amber-400">{pendingCount} en revisión</span>
          </div>
        </div>

        <div className="surface-card p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="label-caps">Monto vencido</span>
            <AlertTriangle size={16} className="text-rose-600 dark:text-rose-400" />
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-rose-600 dark:text-rose-400">
            ${totalOverdue.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
          </div>
          <div className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 mt-1">
            Bs. {totalOverdueBs.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="mt-3 pt-3 border-t border-[var(--surface-border)] flex items-center justify-between text-[11px]">
            <span className="text-slate-500">{overduePayments.length} vencido(s)</span>
            <span className={`font-semibold ${overduePayments.length > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
              {overduePayments.length > 0 ? 'Acción inmediata' : 'Sin mora'}
            </span>
          </div>
        </div>

        <div className="surface-card p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="label-caps">Pasivos laborales</span>
            <AlertCircle size={16} className="text-slate-500 dark:text-slate-400" />
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            ${totalLiabilities.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
          </div>
          <div className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 mt-1">
            Bs. {(totalLiabilities * exchangeRate).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="mt-3 pt-3 border-t border-[var(--surface-border)] flex items-center justify-between text-[11px]">
            <span className="text-slate-500">SSO · LPH · INCES</span>
            <span className="font-semibold text-slate-600 dark:text-slate-300">{filteredByStorePayroll.length} nómina(s)</span>
          </div>
        </div>

        <div className="surface-card p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="label-caps">Devueltos / cola</span>
            <XCircle size={16} className="text-slate-500 dark:text-slate-400" />
          </div>
          <div className="flex items-baseline gap-3">
            <span className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
              {rejectedCount}
            </span>
            <span className="text-xs text-slate-500">por corregir</span>
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-mono tabular-nums">
            {approvedPayments.length} aprobados (${totalApproved.toLocaleString('en-US', { maximumFractionDigits: 0 })})
          </div>
          <div className="mt-3 pt-3 border-t border-[var(--surface-border)] flex items-center justify-between text-[11px]">
            <span className="text-slate-500">En revisión</span>
            <span className="font-semibold text-brand-700 dark:text-brand-400 tabular-nums">{pendingCount} pago(s)</span>
          </div>
        </div>
      </div>

      {/* Bento Middle Row: Presupuesto + Actividad Reciente */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="surface-card p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Wallet size={17} className="text-brand-700 dark:text-brand-400" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Ejecución presupuestaria</h3>
              </div>
              <span className="status-pill bg-[var(--surface-muted)] border-[var(--surface-border)] text-slate-600 dark:text-slate-300 font-mono tabular-nums">
                Meta ${totalBudget.toLocaleString('en-US', { maximumFractionDigits: 0 })}
              </span>
            </div>

            <div className="space-y-2 mb-5">
              <div className="flex justify-between items-baseline text-xs">
                <span className="text-slate-500">Utilización</span>
                <span className="font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                  {totalBudget > 0 ? `${budgetUtilization.toFixed(1)}%` : 'Sin meta'}
                </span>
              </div>
              <div className="w-full h-2 bg-[var(--surface-muted)] rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-700 ${
                    budgetUtilization > 95 ? 'bg-rose-500' : budgetUtilization > 75 ? 'bg-amber-500' : 'bg-brand-600'
                  }`}
                  style={{ width: `${Math.min(budgetUtilization, 100)}%` }}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-xl bg-[var(--surface-muted)] border border-[var(--surface-border)]">
                <span className="label-caps mb-1">Ejecutado</span>
                <span className="text-base font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                  ${totalApproved.toLocaleString('en-US', { maximumFractionDigits: 0 })}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-[var(--surface-muted)] border border-[var(--surface-border)]">
                <span className="label-caps mb-1">Excedentes</span>
                <span className={`text-base font-bold font-mono tabular-nums ${overBudgetPayments.length > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-slate-900 dark:text-white'}`}>
                  {overBudgetPayments.length}
                </span>
              </div>
            </div>
          </div>

          {overBudgetPayments.length > 0 && (
            <div className="mt-4 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 space-y-1.5">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-rose-700 dark:text-rose-300">
                <AlertCircle size={13} />
                Alertas de sobregiro
              </div>
              {overBudgetPayments.slice(0, 2).map((p) => (
                <div key={p.id} className="flex justify-between items-center text-[11px]">
                  <span className="text-slate-600 dark:text-slate-300 truncate max-w-[160px]">{p.specificType}</span>
                  <span className="font-mono font-bold tabular-nums text-rose-600 dark:text-rose-400">
                    +${(p.amount - (p.originalBudget || 0)).toLocaleString('en-US', { maximumFractionDigits: 0 })}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-2 surface-card p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Activity size={17} className="text-brand-700 dark:text-brand-400" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Actividad reciente</h3>
            </div>
            <button
              onClick={() => {
                setFilter('all');
                transactionsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
              className="text-xs font-semibold text-brand-700 dark:text-brand-400 hover:underline cursor-pointer"
            >
              Ver todo
            </button>
          </div>

          <div className="divide-y divide-[var(--surface-border)]">
            {recentPayments.length === 0 ? (
              <p className="text-xs text-slate-500 py-8 text-center">No hay movimientos registrados para esta selección.</p>
            ) : (
              recentPayments.map((payment) => {
                const badge = getStatusBadge(payment.status);
                return (
                  <div key={payment.id} className="flex items-center justify-between gap-3 py-2.5">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-[var(--surface-muted)] border border-[var(--surface-border)] flex items-center justify-center shrink-0">
                        {getIconForType(payment.specificType)}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">{payment.specificType}</p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {payment.storeName} · {formatDate(payment.submittedDate || payment.dueDate)}
                        </p>
                      </div>
                    </div>
                    <div className="text-right shrink-0 flex items-center gap-3">
                      <div className="hidden sm:block">
                        <span className={`status-pill ${badge.cls}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`} />
                          {badge.label}
                        </span>
                      </div>
                      <div>
                        <p className="text-xs font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                          ${payment.amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </p>
                        <p className="text-[10px] font-mono tabular-nums text-slate-400">
                          Bs. {(payment.dueDateAmountBs || payment.amount * exchangeRate).toLocaleString('es-VE', { maximumFractionDigits: 0 })}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Tabla de Transacciones */}
      <div ref={transactionsSectionRef} className="space-y-3">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">Transacciones</h2>
          <div className="flex items-center gap-1 bg-[var(--surface-muted)] border border-[var(--surface-border)] p-1 rounded-xl flex-wrap">
            {([
              { id: 'all', label: 'Todos' },
              { id: 'pending', label: 'Pendientes' },
              { id: 'overdue', label: 'Vencidos' },
              { id: 'approved', label: 'Aprobados' },
              { id: 'rejected', label: 'Devueltos' },
            ] as const).map((tab) => (
              <button
                key={tab.id}
                onClick={() => setFilter(tab.id)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  filter === tab.id
                    ? 'bg-[var(--surface-card)] text-slate-900 dark:text-white shadow-sm border border-[var(--surface-border)]'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 border border-transparent'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="surface-card overflow-hidden">
          <div className="hidden sm:grid grid-cols-12 gap-4 px-5 py-2.5 bg-[var(--surface-muted)] border-b border-[var(--surface-border)] text-[10px] font-bold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
            <div className="col-span-4">Concepto / Sucursal</div>
            <button className="col-span-2 flex items-center gap-1 hover:text-slate-900 dark:hover:text-white cursor-pointer" onClick={() => handleSort('paymentDate')}>
              F. Pago {getSortIcon('paymentDate')}
            </button>
            <button className="col-span-2 flex items-center gap-1 hover:text-slate-900 dark:hover:text-white cursor-pointer" onClick={() => handleSort('submittedDate')}>
              F. Envío {getSortIcon('submittedDate')}
            </button>
            <button className="col-span-2 flex items-center gap-1 hover:text-slate-900 dark:hover:text-white cursor-pointer" onClick={() => handleSort('dueDate')}>
              Vencimiento {getSortIcon('dueDate')}
            </button>
            <button className="col-span-2 flex items-center justify-end gap-1 hover:text-slate-900 dark:hover:text-white cursor-pointer" onClick={() => handleSort('amount')}>
              Monto / Estado {getSortIcon('amount')}
            </button>
          </div>

          {filteredPayments.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="w-10 h-10 bg-[var(--surface-muted)] rounded-full flex items-center justify-center text-slate-400 mb-3">
                <Filter size={18} />
              </div>
              <p className="text-sm font-medium text-slate-500 dark:text-slate-400">No hay pagos en este filtro.</p>
            </div>
          ) : (
            <FixedSizeList
              height={Math.min(filteredPayments.length * 76, 520)}
              itemCount={filteredPayments.length}
              itemSize={76}
              width="100%"
              className="custom-scrollbar"
            >
              {({ index, style }) => {
                const payment = filteredPayments[index];
                const badge = getStatusBadge(payment.status);
                return (
                  <div style={style} className="border-b border-[var(--surface-border)] last:border-b-0">
                    <div className="h-full px-4 sm:px-5 flex flex-col sm:grid sm:grid-cols-12 items-start sm:items-center justify-center gap-1 sm:gap-4 hover:bg-[var(--surface-muted)]/60 transition-colors">
                      <div className="col-span-4 flex items-center gap-3 min-w-0 w-full">
                        <div className="w-8 h-8 rounded-lg bg-[var(--surface-muted)] border border-[var(--surface-border)] flex items-center justify-center shrink-0">
                          {getIconForType(payment.specificType)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">{payment.specificType}</p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{payment.storeName}</p>
                        </div>
                      </div>

                      <div className="col-span-2 hidden sm:block text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
                        {payment.paymentDate ? formatDate(payment.paymentDate) : '—'}
                      </div>
                      <div className="col-span-2 hidden sm:block text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
                        {formatDate(payment.submittedDate || payment.dueDate)}
                      </div>
                      <div className="col-span-2 hidden sm:block text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
                        {formatDate(payment.dueDate)}
                      </div>

                      <div className="col-span-2 flex items-center justify-between sm:justify-end gap-2 w-full">
                        <div className="text-left sm:text-right">
                          <p className="text-xs font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                            ${payment.amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </p>
                          <span className={`status-pill !py-0 !px-2 !text-[10px] mt-0.5 ${badge.cls}`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`} />
                            {badge.label}
                          </span>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          {payment.status === PaymentStatus.REJECTED && (
                            <button
                              onClick={() => onEditPayment(payment)}
                              className="p-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white transition-colors cursor-pointer"
                              title="Corregir pago"
                            >
                              <RefreshCw size={12} />
                            </button>
                          )}
                          {payment.status === PaymentStatus.APPROVED && (
                            <button
                              onClick={() => setPaymentToPay(payment)}
                              className="p-1.5 rounded-lg bg-brand-700 hover:bg-brand-600 text-white transition-colors cursor-pointer"
                              title="Registrar pago"
                            >
                              <Wallet size={12} />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              }}
            </FixedSizeList>
          )}
        </div>

        {hasMore && onLoadMore && (
          <div className="flex justify-center pt-2">
            <button onClick={onLoadMore} disabled={isLoadingMore} className="btn-secondary text-xs">
              {isLoadingMore ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  <span>Cargando...</span>
                </>
              ) : (
                <>
                  <RefreshCw size={14} />
                  <span>Cargar más transacciones</span>
                </>
              )}
            </button>
          </div>
        )}
      </div>

      <StripePaymentModal
        payment={paymentToPay}
        isOpen={!!paymentToPay}
        onClose={() => setPaymentToPay(null)}
        onPaymentSuccess={(id) => {
          onPaymentSuccess(id);
          setPaymentToPay(null);
        }}
      />
    </div>
  );
};
