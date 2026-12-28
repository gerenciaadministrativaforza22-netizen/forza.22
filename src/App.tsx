
import React, { useState, useEffect, Suspense, lazy } from 'react';
import { Sidebar } from './components/Sidebar';
import { Login } from './components/Login';
import { Dashboard } from './components/Dashboard';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Topbar } from './components/ui/Topbar';
import { ToastProvider } from './components/ui/ToastProvider';
import { ModuleSkeleton } from './components/ui/ModuleSkeleton';
import { CommandPalette } from './components/ui/CommandPalette';
import { StoreFilterProvider } from './contexts/StoreFilterContext';
import { Payment, PaymentStatus, Role, AuditLog, User, Category, PayrollEntry, Employee, BudgetEntry, SystemSettings, Store } from './types';
import { X, RefreshCw, Loader2, BellRing, AlertCircle, ChevronLeft, ChevronRight, Download } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

// Code splitting de módulos pesados
const PresidencyDashboard = lazy(() => import('./components/PresidencyDashboard').then(m => ({ default: m.PresidencyDashboard })));
const PaymentForm = lazy(() => import('./components/PaymentForm').then(m => ({ default: m.PaymentForm })));
const Approvals = lazy(() => import('./components/Approvals').then(m => ({ default: m.Approvals })));
const Reports = lazy(() => import('./components/Reports').then(m => ({ default: m.Reports })));
const StoreStatus = lazy(() => import('./components/StoreStatus').then(m => ({ default: m.StoreStatus })));
const CalendarView = lazy(() => import('./components/CalendarView').then(m => ({ default: m.CalendarView })));
const NotificationsView = lazy(() => import('./components/NotificationsView').then(m => ({ default: m.NotificationsView })));
const PayrollModule = lazy(() => import('./components/PayrollModule').then(m => ({ default: m.PayrollModule })));
const EvaluationModule = lazy(() => import('./components/EvaluationModule').then(m => ({ default: m.EvaluationModule })));
const PredictiveDashboard = lazy(() => import('./components/PredictiveDashboard').then(m => ({ default: m.PredictiveDashboard })));
const InvoicingModule = lazy(() => import('./components/InvoicingModule').then(m => ({ default: m.InvoicingModule })));
const ChatCenter = lazy(() => import('./components/ChatCenter').then(m => ({ default: m.ChatCenter })));
const SettingsView = lazy(() => import('./components/SettingsView').then(m => ({ default: m.SettingsView })));
import { api } from './services/api';
import { authService } from './services/auth';
import { firestoreService } from './services/firestoreService';
import { notificationService } from './services/notificationService';
import { APP_LOGO_URL } from './constants';
import { sendPushNotification, requestNotificationPermission } from './utils/pushNotifications';
import { ExchangeRateProvider } from './contexts/ExchangeRateContext';
import { calculateNextDueDate } from './utils';
import { getTaxConfig } from './taxConfigurations';
import * as pdfjsLib from 'pdfjs-dist';
// Configurar Worker de PDF.js para conversión de PDF a Imagen (CDN sincronizado con la versión de la librería)
const PDF_JS_VERSION = pdfjsLib.version;
pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${PDF_JS_VERSION}/build/pdf.worker.min.mjs`;

interface AppProps {}

function App({}: AppProps = {}) {
  console.log("App Version: 2.2 - Categoría Fiscal Update");
  // --- AUTH STATE ---
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isAuthReady, setIsAuthReady] = useState(false);

  useEffect(() => {
    const unsubscribe = authService.onAuthStateChanged((user) => {
      setCurrentUser(user);
      setIsAuthenticated(!!user);
      setIsAuthReady(true);
    });
    
    return () => unsubscribe();
  }, []);

  // --- APP STATE (sincronizado con URL hash para soportar F5 y Back/Forward) ---
  const [currentView, setCurrentViewState] = useState(() => {
    if (typeof window !== 'undefined') {
      const hashView = window.location.hash.replace(/^#\/?/, '').trim();
      if (hashView) return hashView;
    }
    return 'dashboard';
  });

  const setCurrentView = (view: string) => {
    setCurrentViewState(view);
    if (typeof window !== 'undefined' && window.location.hash !== `#/${view}`) {
      window.location.hash = `#/${view}`;
    }
  };

  useEffect(() => {
    const handleHashChange = () => {
      const hashView = window.location.hash.replace(/^#\/?/, '').trim();
      if (hashView) setCurrentViewState(hashView);
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  // --- MOBILE & PWA STATE ---
  const [payments, setPayments] = useState<Payment[]>([]);
  const [payrollEntries, setPayrollEntries] = useState<PayrollEntry[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [budgets, setBudgets] = useState<BudgetEntry[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [stores, setStores] = useState<Store[]>([]);
  const [settings, setSettings] = useState<SystemSettings | null>(null);
  const [exchangeRate, setExchangeRate] = useState<number>(() => {
    const saved = localStorage.getItem('fiscal_exchange_rate');
    return saved ? Number(saved) : 1;
  });
  const [exchangeRateInput, setExchangeRateInput] = useState<number>(() => {
    const saved = localStorage.getItem('fiscal_exchange_rate');
    return saved ? Number(saved) : 1;
  });
  const [isLoading, setIsLoading] = useState(false);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingPayment, setEditingPayment] = useState<Payment | null>(null);
  const [showRejectedModal, setShowRejectedModal] = useState(false);
  const [notification, setNotification] = useState<string | null>(null);
  const [pushPermission, setPushPermission] = useState<NotificationPermission>('default');
  const [isSyncing, setIsSyncing] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);

  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCommandPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, []);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(() => {
    const saved = localStorage.getItem('sidebar_collapsed');
    return saved === 'true';
  });
  const [installPrompt, setInstallPrompt] = useState<any>(null);
  const [showInstallBanner, setShowInstallBanner] = useState(() => {
    const dismissed = localStorage.getItem('pwa_banner_dismissed');
    return dismissed !== 'true';
  });
  const [hasShownPaymentAlert, setHasShownPaymentAlert] = useState(false);

  // --- PAGINATION STATE ---
  const PAGE_SIZE = 20;
  const [lastVisiblePayment, setLastVisiblePayment] = useState<any>(null);
  const [hasMorePayments, setHasMorePayments] = useState(true);
  const [lastVisiblePayroll, setLastVisiblePayroll] = useState<any>(null);
  const [hasMorePayroll, setHasMorePayroll] = useState(true);
  const [lastVisibleEmployee, setLastVisibleEmployee] = useState<any>(null);
  const [hasMoreEmployees, setHasMoreEmployees] = useState(true);

  // PWA Push Notification on Open
  useEffect(() => {
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches || (window.navigator as any).standalone;
    const hasShownPwaNotification = sessionStorage.getItem('pwa_notification_shown');

    if (isStandalone && !hasShownPwaNotification) {
      if (Notification.permission === 'granted') {
        sendPushNotification('¡Bienvenido a Forza 22!', {
          body: 'Estás usando la aplicación en modo PWA.',
          icon: APP_LOGO_URL
        });
        sessionStorage.setItem('pwa_notification_shown', 'true');
      } else if (Notification.permission !== 'denied') {
        requestNotificationPermission().then(permission => {
          if (permission === 'granted') {
            sendPushNotification('¡Bienvenido a Forza 22!', {
              body: 'Estás usando la aplicación en modo PWA.',
              icon: APP_LOGO_URL
            });
            sessionStorage.setItem('pwa_notification_shown', 'true');
          }
        });
      }
    }
  }, []);

  // PWA Install Prompt Listener
  useEffect(() => {
    const handleBeforeInstallPrompt = (e: any) => {
      // Prevenir que Chrome en Android muestre el prompt automáticamente
      e.preventDefault();
      // Guardar el evento para dispararlo después con el botón
      setInstallPrompt(e);
      console.log("PWA: Evento de instalación capturado");
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    
    const handleAppInstalled = () => {
      setInstallPrompt(null);
      setShowInstallBanner(false);
      localStorage.setItem('pwa_banner_dismissed', 'true');
      console.log("PWA: Aplicación instalada");
    };

    window.addEventListener('appinstalled', handleAppInstalled);
    
    // Check inicial de permisos de notificación
    if ('Notification' in window) {
      setPushPermission(Notification.permission);
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const handleInstallClick = () => {
    if (installPrompt) {
      installPrompt.prompt();
      installPrompt.userChoice.then((choiceResult: any) => {
        if (choiceResult.outcome === 'accepted') {
          console.log('Usuario aceptó la instalación');
          setShowInstallBanner(false);
          localStorage.setItem('pwa_banner_dismissed', 'true');
        } else {
          console.log('Usuario rechazó la instalación');
        }
        setInstallPrompt(null);
      });
    }
  };

  const handleDismissBanner = () => {
    setShowInstallBanner(false);
    localStorage.setItem('pwa_banner_dismissed', 'true');
  };

  const toggleSidebar = () => {
    setIsSidebarCollapsed(prev => {
      const newState = !prev;
      localStorage.setItem('sidebar_collapsed', newState.toString());
      return newState;
    });
  };

  const getInitialView = (role: Role) => {
    switch (role) {
      case Role.SUPER_ADMIN: return 'settings';
      case Role.AUDITOR: return 'approvals';
      case Role.PRESIDENT: return 'reports';
      default: return 'payments';
    }
  };

  useEffect(() => {
    if (isAuthenticated && currentUser) {
      setCurrentView(getInitialView(currentUser.role));
      loadData();
    }
  }, [isAuthenticated, currentUser]);

  useEffect(() => {
    if (payments.length > 0 && settings && !hasShownPaymentAlert && currentUser) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      let overdueCount = 0;
      let nearingCount = 0;

      const isGlobalUser = currentUser.role === Role.SUPER_ADMIN || 
                           currentUser.role === Role.PRESIDENT ||
                           currentUser.role === Role.AUDITOR;
      
      const userStoreIds = isGlobalUser ? [] : currentUser.storeIds || [];
      const relevantPayments = isGlobalUser ? payments : payments.filter(p => userStoreIds.includes(p.storeId));

      relevantPayments.forEach(p => {
        if (p.status === PaymentStatus.PENDING || p.status === PaymentStatus.UPLOADED || p.status === PaymentStatus.OVERDUE) {
          const dueDate = new Date(p.dueDate);
          dueDate.setHours(0, 0, 0, 0);
          
          const diffTime = dueDate.getTime() - today.getTime();
          const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

          if (diffDays < 0) {
            overdueCount++;
          } else if (diffDays <= (settings.daysBeforeWarning || 3)) {
            nearingCount++;
          }
        }
      });

      if (overdueCount > 0 || nearingCount > 0) {
        let msgParts = [];
        if (overdueCount > 0) msgParts.push(`${overdueCount} vencido(s)`);
        if (nearingCount > 0) msgParts.push(`${nearingCount} próximo(s) a vencer`);
        
        setNotification(`⚠️ Atención: Tienes ${msgParts.join(' y ')}.`);
        
        if (pushPermission === 'granted' && 'serviceWorker' in navigator) {
          navigator.serviceWorker.ready.then(registration => {
            if (registration && registration.showNotification) {
              registration.showNotification('Alertas de Pagos', {
                body: `Tienes ${msgParts.join(' y ')}.`,
                icon: APP_LOGO_URL
              });
            }
          }).catch(err => console.error('Error showing push notification:', err));
        }
        
        setHasShownPaymentAlert(true);
      } else if (relevantPayments.length > 0) {
        setHasShownPaymentAlert(true);
      }
    }
  }, [payments, settings, hasShownPaymentAlert, currentUser, pushPermission]);

  // Abrir formulario automáticamente al entrar en Categoría Fiscal
  // Eliminado: El formulario ahora está embebido permanentemente en la vista 'payments'

  const handleLogin = (user: User) => {
    setCurrentUser(user);
    setIsAuthenticated(true);
  };

  const handleAddPayrollEntry = async (entry: Omit<PayrollEntry, 'id' | 'submittedDate'>) => {
    setIsLoading(true);
    const newEntry: PayrollEntry = {
      ...entry,
      id: `PAY-${Date.now()}`,
      submittedDate: new Date().toISOString()
    };
    
    try {
      await firestoreService.createPayrollEntry(newEntry);
      setPayrollEntries([newEntry, ...payrollEntries]);
      
      // Notificar al empleado
      const emp = employees.find(e => e.id === newEntry.employeeId);
      if (emp) {
        notificationService.notifyPayrollReceipt(newEntry, emp, settings);
      }

      setNotification('✅ Nómina cargada exitosamente');
      return newEntry;
    } catch (error) {
      setNotification('❌ Error guardando nómina');
      throw error;
    } finally {
      setIsLoading(false);
      setTimeout(() => setNotification(null), 3000);
    }
  };

  const handleUpdatePayrollEntry = async (entry: PayrollEntry) => {
    setIsLoading(true);
    try {
      await firestoreService.updatePayrollEntry(entry);
      setPayrollEntries(prev => prev.map(e => e.id === entry.id ? entry : e));
      setNotification('✅ Nómina actualizada');
    } catch (error) {
      setNotification('❌ Error actualizando nómina');
    } finally {
      setIsLoading(false);
      setTimeout(() => setNotification(null), 3000);
    }
  };

  const handleDeletePayrollEntry = async (id: string) => {
    setIsLoading(true);
    try {
      await firestoreService.deletePayrollEntry(id);
      setPayrollEntries(payrollEntries.filter(e => e.id !== id));
      setNotification('🗑️ Registro de nómina eliminado');
    } catch (error) {
      setNotification('❌ Error eliminando registro de nómina');
    } finally {
      setIsLoading(false);
      setTimeout(() => setNotification(null), 3000);
    }
  };

  const handleAddEmployee = async (employee: Employee) => {
    setIsLoading(true);
    try {
      await firestoreService.createEmployee(employee);
      setEmployees(prev => [...prev, employee]);
      setNotification('✅ Expediente de empleado creado');
    } catch (error) {
      setNotification('❌ Error guardando expediente');
    } finally {
      setIsLoading(false);
      setTimeout(() => setNotification(null), 3000);
    }
  };

  const handleUpdateEmployee = async (employee: Employee) => {
    setIsLoading(true);
    try {
      await firestoreService.updateEmployee(employee);
      setEmployees(prev => prev.map(e => e.id === employee.id ? employee : e));
      setNotification('✅ Expediente actualizado');
    } catch (error) {
      setNotification('❌ Error actualizando expediente');
    } finally {
      setIsLoading(false);
      setTimeout(() => setNotification(null), 3000);
    }
  };

  const handleDeleteEmployee = async (id: string) => {
    setIsLoading(true);
    try {
      await firestoreService.deleteEmployee(id);
      setEmployees(prev => prev.filter(e => e.id !== id));
      setNotification('🗑️ Expediente eliminado');
    } catch (error) {
      setNotification('❌ Error eliminando expediente');
    } finally {
      setIsLoading(false);
      setTimeout(() => setNotification(null), 3000);
    }
  };

  const handleAddBudget = async (budget: BudgetEntry) => {
    setIsLoading(true);
    try {
      await firestoreService.createBudget(budget);
      setBudgets(prev => [...prev, budget]);
      setNotification('✅ Presupuesto cargado');
    } catch (error) {
      setNotification('❌ Error guardando presupuesto');
    } finally {
      setIsLoading(false);
      setTimeout(() => setNotification(null), 3000);
    }
  };

  const handleDeleteBudget = async (id: string) => {
    setIsLoading(true);
    try {
      await firestoreService.deleteBudget(id);
      setBudgets(prev => prev.filter(b => b.id !== id));
      setNotification('🗑️ Presupuesto eliminado');
    } catch (error) {
      setNotification('❌ Error eliminando presupuesto');
    } finally {
      setIsLoading(false);
      setTimeout(() => setNotification(null), 3000);
    }
  };

  const handleAddStore = async (store: Store) => {
    setIsLoading(true);
    try {
      await firestoreService.createStore(store);
      setStores(prev => [...prev, store]);
      setNotification('✅ Tienda creada exitosamente');
    } catch (error) {
      setNotification('❌ Error guardando tienda');
    } finally {
      setIsLoading(false);
      setTimeout(() => setNotification(null), 3000);
    }
  };

  const handleUpdateStore = async (store: Store) => {
    setIsLoading(true);
    try {
      await firestoreService.updateStore(store);
      setStores(prev => prev.map(s => s.id === store.id ? store : s));
      setNotification('✅ Tienda actualizada');
    } catch (error) {
      setNotification('❌ Error actualizando tienda');
    } finally {
      setIsLoading(false);
      setTimeout(() => setNotification(null), 3000);
    }
  };

  const handleDeleteStore = async (id: string) => {
    setIsLoading(true);
    try {
      await firestoreService.deleteStore(id);
      setStores(prev => prev.filter(s => s.id !== id));
      setNotification('🗑️ Tienda eliminada');
    } catch (error) {
      setNotification('❌ Error eliminando tienda');
    } finally {
      setIsLoading(false);
      setTimeout(() => setNotification(null), 3000);
    }
  };

  const handleLogout = async () => {
    await authService.logout();
    setCurrentUser(null);
    setIsAuthenticated(false);
    setPayments([]);
  };

  const loadData = async () => {
    if (isLoading) return;
    setIsLoading(true);
    
    // Check if we already have data to avoid redundant reloads during navigation
    const hasData = payments.length > 0 && budgets.length > 0;
    const lastLoadTime = sessionStorage.getItem('last_data_load');
    const now = Date.now();
    
    // Only fetch if no data or data is older than 2 minutes
    if (hasData && lastLoadTime && (now - parseInt(lastLoadTime)) < 120000) {
      console.log("Using fresh local data, skipping Firestore fetch");
      setIsLoading(false);
      return;
    }

    try {
      // Only bootstrap ONCE per session
      if (!sessionStorage.getItem('app_bootstrapped')) {
        await firestoreService.bootstrap();
        sessionStorage.setItem('app_bootstrapped', 'true');
      }

      console.log("Loading data for user:", currentUser?.email, "with role:", currentUser?.role);
      const canManageUsers = currentUser.role === Role.SUPER_ADMIN || 
                            currentUser.role === Role.ADMIN || 
                            currentUser.role === Role.AUDITOR ||
                            currentUser.role === Role.PRESIDENT;
      
      const isGlobalUser = currentUser.role === Role.SUPER_ADMIN || 
                           currentUser.role === Role.PRESIDENT ||
                           currentUser.role === Role.AUDITOR;

      const [paymentsRes, employeesRes, payrollRes, budgetsData, settingsData, usersData, storesData] = await Promise.all([
        firestoreService.getPayments(PAGE_SIZE),
        firestoreService.getEmployees(PAGE_SIZE),
        firestoreService.getPayrollEntries(PAGE_SIZE),
        firestoreService.getBudgets(),
        firestoreService.getSettings(),
        canManageUsers ? firestoreService.getUsers() : Promise.resolve([]),
        firestoreService.getStores()
      ]);

      console.log("Payments fetched:", paymentsRes.payments.length);
      console.log("Budgets fetched:", budgetsData.length);
      console.log("Stores fetched:", storesData.length);
      console.log("Users fetched:", usersData.length);
      console.log("Settings fetched:", !!settingsData);

      setPayments(paymentsRes.payments);
      setLastVisiblePayment(paymentsRes.lastVisible);
      setHasMorePayments(paymentsRes.payments.length === PAGE_SIZE);

      setEmployees(employeesRes.employees);
      setLastVisibleEmployee(employeesRes.lastVisible);
      setHasMoreEmployees(employeesRes.employees.length === PAGE_SIZE);

      setPayrollEntries(payrollRes.entries);
      setLastVisiblePayroll(payrollRes.lastVisible);
      setHasMorePayroll(payrollRes.entries.length === PAGE_SIZE);

      setBudgets(budgetsData);
      setSettings(settingsData);
      setUsers(usersData);
      if (storesData) {
        setStores(storesData);
      }

      if (settingsData && settingsData.exchangeRate) {
        setExchangeRate(settingsData.exchangeRate);
        setExchangeRateInput(settingsData.exchangeRate);
        localStorage.setItem('fiscal_exchange_rate', settingsData.exchangeRate.toString());
      }
      
      sessionStorage.setItem('last_data_load', Date.now().toString());
    } catch (error: any) {
      console.error('Error loading data:', error);
      let errorMsg = '❌ Error conectando con Firestore';
      
      try {
        const message = error.message || "";
        if (message.startsWith('{"error":')) {
          const firestoreInfo = JSON.parse(message);
          errorMsg = `❌ Error Firestore (${firestoreInfo.operationType}) en ${firestoreInfo.path || 'desconocido'}: ${firestoreInfo.error}`;
        } else if (message.includes('permission-denied')) {
          errorMsg = '❌ Error de permisos en Firestore. Verifique las reglas de seguridad.';
        }
      } catch (e) {
        // Not a JSON error
      }
      
      setNotification(errorMsg);
    } finally {
      setIsLoading(false);
    }
  };

  const loadMorePayments = async () => {
    if (!hasMorePayments || isLoading) return;
    setIsLoading(true);
    try {
      const res = await firestoreService.getPayments(PAGE_SIZE, lastVisiblePayment);
      setPayments(prev => [...prev, ...res.payments]);
      setLastVisiblePayment(res.lastVisible);
      setHasMorePayments(res.payments.length === PAGE_SIZE);
    } catch (error) {
      setNotification('❌ Error cargando más pagos');
    } finally {
      setIsLoading(false);
    }
  };

  const loadMoreEmployees = async () => {
    if (!hasMoreEmployees || isLoading) return;
    setIsLoading(true);
    try {
      const res = await firestoreService.getEmployees(PAGE_SIZE, lastVisibleEmployee);
      setEmployees(prev => [...prev, ...res.employees]);
      setLastVisibleEmployee(res.lastVisible);
      setHasMoreEmployees(res.employees.length === PAGE_SIZE);
    } catch (error) {
      setNotification('❌ Error cargando más empleados');
    } finally {
      setIsLoading(false);
    }
  };

  const loadMorePayroll = async () => {
    if (!hasMorePayroll || isLoading) return;
    setIsLoading(true);
    try {
      const res = await firestoreService.getPayrollEntries(PAGE_SIZE, lastVisiblePayroll);
      setPayrollEntries(prev => [...prev, ...res.entries]);
      setLastVisiblePayroll(res.lastVisible);
      setHasMorePayroll(res.entries.length === PAGE_SIZE);
    } catch (error) {
      setNotification('❌ Error cargando más nóminas');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSetupDatabase = () => {
    setNotification('✅ Base de datos configurada (Firebase)');
  };

  const requestPermission = () => {
    requestNotificationPermission().then(permission => {
      setPushPermission(permission);
      if (permission === 'granted') {
        sendPushNotification("¡Notificaciones Activadas!", {
          body: "Ahora recibirás alertas importantes de Forza 22.",
          icon: APP_LOGO_URL
        });
      }
    });
  };

  const processImageFromDataUrl = (dataUrl: string): Promise<string> => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.src = dataUrl;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_WIDTH = 1200;
        const MAX_HEIGHT = 1600;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_WIDTH) { height *= MAX_WIDTH / width; width = MAX_WIDTH; }
        } else {
          if (height > MAX_HEIGHT) { width *= MAX_HEIGHT / height; height = MAX_HEIGHT; }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, 0, 0, width, height);
        }
        
        // Optimización agresiva para Firestore (Base64)
        const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.7);
        resolve(compressedDataUrl);
      };
      img.onerror = error => reject(error);
    });
  };

  const fileToBase64 = async (file: File): Promise<string> => {
    let pdfConversionError = '';
    console.log(`📂 Procesando archivo: ${file.name} (${file.type}) - Tamaño: ${(file.size / 1024).toFixed(2)}KB`);

    // Detección más inclusiva para PDFs
    const isPDF = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');

    // Si es un PDF y es grande (>750KB), intentamos convertirlo a imagen para optimizarlo
    if (isPDF && file.size > 750000) {
      try {
        console.log("📄 Iniciando optimización de PDF pesado via renderizado de imagen...");
        const arrayBuffer = await file.arrayBuffer();
        
        // Cargar documento PDF (Uint8Array es más compatible)
        const loadingTask = pdfjsLib.getDocument({ 
          data: new Uint8Array(arrayBuffer)
        });
        
        const pdf = await loadingTask.promise;
        console.log(`✅ PDF cargado. Páginas: ${pdf.numPages}`);
        
        const page = await pdf.getPage(1); // Primera página como comprobante
        
        // Escalar para que el ancho sea ~1200px para mantener consistencia con el optimizador de imágenes
        const originalViewport = page.getViewport({ scale: 1.0 });
        const scale = 1200 / originalViewport.width;
        const viewport = page.getViewport({ scale });
        
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        if (!context) throw new Error("No se pudo obtener el contexto del canvas");
        
        canvas.height = viewport.height;
        canvas.width = viewport.width;
        
        console.log(`🖌️ Renderizando página PDF a canvas (${canvas.width}x${canvas.height})...`);
        const renderContext = {
          canvasContext: context,
          viewport: viewport,
        };
        
        await page.render(renderContext).promise;
        
        // Convertir a JPEG y procesar con el optimizador estándar para garantizar el tamaño final
        const pdfImageAsDataUrl = canvas.toDataURL('image/jpeg', 0.85);
        
        console.log("✨ Conversión de PDF a imagen completada. Optimizando resultado final...");
        return await processImageFromDataUrl(pdfImageAsDataUrl);
      } catch (err: any) {
        console.error("❌ Fallo crítico en la conversión de PDF a imagen:", err);
        pdfConversionError = err?.message || String(err);
        // Continuamos al flujo normal que fallará con el error de tamaño si sigue siendo PDF
      }
    }

    return new Promise((resolve, reject) => {
      if (!file.type.startsWith('image/')) {
        // Límite estricto para PDFs crudos
        const SAFE_LIMIT = 750000;
        if (file.size > SAFE_LIMIT) {
           const errMsg = pdfConversionError 
              ? `El archivo PDF es demasiado grande (${(file.size / 1024).toFixed(0)}KB). Intentamos optimizarlo pero ocurrió un error técnico (${pdfConversionError}). Sube un archivo menos pesado.`
              : `El archivo PDF es demasiado grande (${(file.size / 1024).toFixed(0)}KB). Se intentó optimizar pero falló. Por favor, suba un PDF menor a 750KB o una imagen.`;
          reject(new Error(errMsg));
          return;
        }
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = error => reject(error);
        return;
      }

      // Procesamiento estándar de imágenes
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = async (event) => {
        try {
          const processed = await processImageFromDataUrl(event.target?.result as string);
          resolve(processed);
        } catch (err) {
          reject(err);
        }
      };
      reader.onerror = error => reject(error);
    });
  };

  const handleNewPayment = async (paymentData: any) => {
    setIsLoading(true);
    console.log("🚀 Iniciando proceso de guardado de pago (Base64)...", paymentData.id ? "(Actualización)" : "(Nuevo)");
    
    try {
        const isUpdate = !!paymentData.id;
        const originalPayment = isUpdate ? payments.find(p => p.id === paymentData.id) : null;
        
        const log: AuditLog = {
          date: new Date().toISOString(),
          action: isUpdate ? 'CORRECCION' : 'CREACION',
          actorName: currentUser?.name || 'Usuario', 
          role: currentUser?.role || Role.ADMIN,
          note: isUpdate ? 'Pago corregido tras devolución' : undefined
        };

        let attachments: string[] = paymentData.attachments || [];
        
        const paymentId = paymentData.id || `PAG-${Math.floor(Math.random() * 10000)}`;

        if (paymentData.files && paymentData.files.length > 0) {
            console.log(`📂 Subiendo ${paymentData.files.length} archivos nuevos a Firebase Storage...`);
            const newAttachments = await Promise.all(
                paymentData.files.map(async (file: File, idx: number) => {
                    try {
                        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
                        const storagePath = `payments/${paymentId}/${Date.now()}_${idx}_${safeName}`;
                        return await firestoreService.uploadFile(file, storagePath);
                    } catch (storageErr) {
                        console.warn(`⚠️ Storage falló para ${file.name}, usando fallback Base64:`, storageErr);
                        try {
                            return await fileToBase64(file);
                        } catch (e: any) {
                            console.error(`❌ Error processing file ${idx + 1}:`, e);
                            throw new Error(`Error en archivo ${file.name}: ${e.message}`);
                        }
                    }
                })
            );
            attachments = [...attachments, ...newAttachments];
            console.log("✅ Archivos procesados y enlazados.");
        }

        // Determine status based on attachments
        const newStatus = (attachments.length > 0) ? PaymentStatus.UPLOADED : PaymentStatus.PENDING;
        
        // If it's a correction or a new submission with attachments, we update the submission date
        // to start the auditor's review timer.
        const shouldUpdateSubmittedDate = !isUpdate || 
            (isUpdate && originalPayment?.status === PaymentStatus.REJECTED) || 
            (isUpdate && originalPayment?.status === PaymentStatus.PENDING && newStatus === PaymentStatus.UPLOADED);

        // Create the payment object
        const paymentToSave: Payment = {
          ...(originalPayment || {}),
          ...paymentData,
          id: paymentId,
          storeName: stores.find(s => s.id === paymentData.storeId)?.name || originalPayment?.storeName || 'Tienda Desconocida',
          userId: currentUser?.id || originalPayment?.userId || 'U-UNK',
          status: newStatus,
          rejectionReason: '',
          submittedDate: shouldUpdateSubmittedDate ? new Date().toISOString() : (originalPayment?.submittedDate || new Date().toISOString()),
          history: isUpdate 
            ? [...(originalPayment?.history || []), log]
            : [log],
          attachments: attachments,
          // Mantener legacy fields por compatibilidad
          receiptUrl: attachments[0] || undefined,
          receiptUrl2: attachments[1] || undefined,
        };
        
        if ((paymentToSave as any).file) delete (paymentToSave as any).file;
        if ((paymentToSave as any).file2) delete (paymentToSave as any).file2;
        if ((paymentToSave as any).files) delete (paymentToSave as any).files;

        console.log("💾 Guardando pago en Firestore...");
        if (isUpdate) {
            await firestoreService.updatePayment(paymentToSave);
            setPayments(prev => prev.map(p => p.id === paymentToSave.id ? paymentToSave : p));
            setNotification('✅ Pago corregido y enviado a revisión.');
        } else {
            await firestoreService.createPayment(paymentToSave);
            setPayments(prev => [paymentToSave, ...prev]);
            setNotification('✅ Pago guardado con éxito.');
            
            // Background notification
            notificationService.notifyNewPayment(paymentToSave, users, settings);
        }
        console.log("✨ Proceso completado exitosamente.");
    } catch (error) {
        console.error('❌ Error en handleNewPayment:', error);
        setNotification(`❌ Error guardando el pago: ${error instanceof Error ? error.message : 'Error desconocido'}`);
        throw error; 
    } finally {
        setIsLoading(false);
        setTimeout(() => setNotification(null), 5000);
    }
  };

  const handleApprove = async (id: string, newDueDate?: string, newBudgetAmount?: number, checklist?: Payment['checklist']) => {
      setIsLoading(true);
      const paymentToUpdate = payments.find(p => p.id === id);
      if (paymentToUpdate) {
        let actionNote = undefined;
        let actionType: 'APROBACION' | 'ACTUALIZACION' = 'APROBACION';
        const notes = [];

        let newDaysToExpire = paymentToUpdate.daysToExpire;

        if (newDueDate && newDueDate !== paymentToUpdate.dueDate) {
            notes.push(`Fecha Vencimiento: ${paymentToUpdate.dueDate} ➔ ${newDueDate}`);
            
            // Recalcular daysToExpire si cambia la fecha de vencimiento
            if (paymentToUpdate.paymentDate) {
                const d1 = new Date(paymentToUpdate.paymentDate);
                const d2 = new Date(newDueDate);
                const diffTime = d2.getTime() - d1.getTime();
                newDaysToExpire = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                if (newDaysToExpire !== paymentToUpdate.daysToExpire) {
                    notes.push(`Días a Vencer: ${paymentToUpdate.daysToExpire || 0} ➔ ${newDaysToExpire}`);
                }
            }
        }

        if (newBudgetAmount !== undefined && newBudgetAmount !== paymentToUpdate.amount) {
            notes.push(`Monto: ${paymentToUpdate.amount || 'N/A'} ➔ ${newBudgetAmount}`);
        }

        if (notes.length > 0) {
            actionNote = notes.join(' | ');
        }

        const log: AuditLog = {
            date: new Date().toISOString(),
            action: actionType,
            actorName: currentUser?.name || 'Auditor',
            role: currentUser?.role || Role.AUDITOR,
            note: actionNote
        };

        const updatedPayment: Payment = {
            ...paymentToUpdate,
            status: PaymentStatus.APPROVED,
            dueDate: newDueDate || paymentToUpdate.dueDate,
            daysToExpire: newDaysToExpire,
            amount: newBudgetAmount !== undefined ? newBudgetAmount : paymentToUpdate.amount,
            history: paymentToUpdate.history ? [...paymentToUpdate.history, log] : [log],
            checklist: checklist || paymentToUpdate.checklist
        };

        if (updatedPayment.originalBudget !== undefined) {
            updatedPayment.isOverBudget = updatedPayment.amount > updatedPayment.originalBudget;
        }

        try {
            await firestoreService.updatePayment(updatedPayment);
            setPayments(prev => prev.map(p => p.id === id ? updatedPayment : p));
            setNotification(`Pago ${id} Aprobado y Sincronizado`);

            // Notificar al creador del pago
            notificationService.notifyPaymentApproved(updatedPayment, users, settings);
        } catch (error) {
            console.error('Error en handleApprove:', error);
            setNotification('❌ Error sincronizando aprobación.');
        } finally {
            setIsLoading(false);
            setTimeout(() => setNotification(null), 3000);
        }
      }
  };

  const handleUpdatePayment = async (updatedPayment: Payment) => {
    try {
      await firestoreService.updatePayment(updatedPayment);
      setPayments(prev => prev.map(p => p.id === updatedPayment.id ? updatedPayment : p));
    } catch (error) {
      console.error('Error updating payment:', error);
      setNotification('Error al actualizar el pago');
    }
  };

  const handleApproveAll = async () => {
      setIsLoading(true);
      const pendingPayments = filteredPayments.filter(p => 
          p.status === PaymentStatus.PENDING || 
          p.status === PaymentStatus.UPLOADED || 
          p.status === PaymentStatus.OVERDUE
      );
      
      if (pendingPayments.length === 0) {
          setIsLoading(false);
          setNotification('No hay pagos pendientes para aprobar.');
          setTimeout(() => setNotification(null), 3000);
          return;
      }

      const log: AuditLog = {
          date: new Date().toISOString(),
          action: 'APROBACION_MASIVA',
          actorName: currentUser?.name || 'Auditor',
          role: currentUser?.role || Role.AUDITOR,
          note: `Aprobación masiva de ${pendingPayments.length} pagos`
      };

      const updatedPayments = pendingPayments.map(p => ({
          ...p,
          status: PaymentStatus.APPROVED,
          history: p.history ? [...p.history, log] : [log]
      }));

      try {
          for (const p of updatedPayments) {
              await firestoreService.updatePayment(p);
          }
          setPayments(prev => prev.map(p => {
              const updated = updatedPayments.find(up => up.id === p.id);
              return updated ? updated : p;
          }));
          setNotification(`✅ ${pendingPayments.length} pagos aprobados.`);
      } catch (error) {
          setNotification('❌ Error en aprobación masiva.');
      } finally {
          setIsLoading(false);
          setTimeout(() => setNotification(null), 3000);
      }
  };

  const handleReject = async (id: string, reason: string, newDueDate?: string, newBudgetAmount?: number, checklist?: Payment['checklist']) => {
      setIsLoading(true);
      const paymentToUpdate = payments.find(p => p.id === id);
      
      if (paymentToUpdate) {
          let newDaysToExpire = paymentToUpdate.daysToExpire;
          let rejectionNote = reason;

          if (newDueDate && newDueDate !== paymentToUpdate.dueDate) {
              rejectionNote += ` | Sugerencia Vencimiento: ${newDueDate}`;
              if (paymentToUpdate.paymentDate) {
                  const d1 = new Date(paymentToUpdate.paymentDate);
                  const d2 = new Date(newDueDate);
                  const diffTime = d2.getTime() - d1.getTime();
                  newDaysToExpire = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
              }
          }

          if (newBudgetAmount !== undefined && newBudgetAmount !== paymentToUpdate.originalBudget) {
              rejectionNote += ` | Sugerencia Presupuesto: $${newBudgetAmount.toLocaleString()}`;
          }

          const log: AuditLog = {
            date: new Date().toISOString(),
            action: 'RECHAZO',
            actorName: currentUser?.name || 'Auditor',
            role: currentUser?.role || Role.AUDITOR,
            note: rejectionNote
          };

          const updatedPayment: Payment = {
            ...paymentToUpdate,
            status: PaymentStatus.REJECTED,
            rejectionReason: reason,
            dueDate: newDueDate || paymentToUpdate.dueDate,
            daysToExpire: newDaysToExpire,
            originalBudget: newBudgetAmount !== undefined ? newBudgetAmount : paymentToUpdate.originalBudget,
            history: paymentToUpdate.history ? [...paymentToUpdate.history, log] : [log],
            checklist: checklist || paymentToUpdate.checklist
          };

          try {
            await firestoreService.updatePayment(updatedPayment);
            setPayments(prev => prev.map(p => p.id === id ? updatedPayment : p));
            setNotification(`Pago ${id} Rechazado y Sincronizado`);

            // Notificar al creador del pago
            notificationService.notifyPaymentRejected(updatedPayment, reason, users, settings);

            // Enviar Notificación Push
            if (pushPermission === 'granted' && 'serviceWorker' in navigator) {
              const title = `⚠️ Pago Devuelto para Corrección`;
              const options = {
                body: `El pago ${id} (${paymentToUpdate.storeName}) fue devuelto por el auditor. Razón: ${reason}`,
                icon: '/icons/icon-192x192.png', // Asegúrate que este ícono exista en /public
                badge: '/icons/badge.png',
                vibrate: [200, 100, 200],
                tag: `payment-rejected-${id}`,
              };
              navigator.serviceWorker.ready.then(registration => {
                if (registration && registration.showNotification) {
                  registration.showNotification(title, options);
                }
              }).catch(err => console.error('Error showing push notification:', err));
            }

          } catch (error) {
             console.error('Error en handleReject:', error);
             setNotification('❌ Error sincronizando rechazo.');
          } finally {
             setIsLoading(false);
             setTimeout(() => setNotification(null), 3000);
          }
      }
  };

  const handleManageNotification = (paymentId: string) => {
    if (currentUser?.role === Role.AUDITOR || currentUser?.role === Role.SUPER_ADMIN) {
      setCurrentView('approvals');
    } else {
      setCurrentView('payments');
    }
    setNotification(`Gestionando pago ${paymentId}...`);
    setTimeout(() => setNotification(null), 2000);
  };

  const handlePaymentSuccess = async (paymentId: string) => {
    setIsLoading(true);
    try {
      const payment = payments.find(p => p.id === paymentId);
      if (payment) {
        const updatedPayment = { ...payment, status: PaymentStatus.PAID };
        await firestoreService.updatePayment(updatedPayment);
        
        // Generate next payment if it has a frequency
        if (payment.frequency && payment.frequency !== 'Único') {
          const nextDueDate = calculateNextDueDate(payment.dueDate, payment.frequency);
          const nextPayment: Payment = {
            ...payment,
            id: `PAY-${Math.random().toString(36).substr(2, 9)}`,
            dueDate: nextDueDate,
            status: PaymentStatus.PENDING,
            paymentDate: undefined,
            receiptUrl: undefined,
            notes: '',
            rejectionReason: undefined,
            submittedDate: new Date().toISOString(),
            history: [{
              date: new Date().toISOString(),
              action: 'CREACION',
              actorName: 'Sistema (Renovación Automática)',
              role: Role.SUPER_ADMIN,
              note: `Generado automáticamente a partir del pago ${payment.id}`
            }]
          };
          await firestoreService.createPayment(nextPayment);
          setPayments(prev => [...prev.map(p => p.id === paymentId ? updatedPayment : p), nextPayment]);
        } else {
          setPayments(prev => prev.map(p => p.id === paymentId ? updatedPayment : p));
        }
        
        setNotification('✅ Pago procesado exitosamente');
      }
    } catch (error) {
      console.error('Error updating payment status:', error);
      setNotification('❌ Error al actualizar el estado del pago');
    } finally {
      setIsLoading(false);
      setTimeout(() => setNotification(null), 3000);
    }
  };

  // Filter data based on user's assigned stores
  const isGlobalUser = currentUser?.role === Role.SUPER_ADMIN || currentUser?.role === Role.PRESIDENT;
  const userStoreIds = isGlobalUser ? [] : currentUser?.storeIds || [];
  
  const filteredPayments = payments.filter(p => {
    // Filter by store
    if (userStoreIds.length > 0 && !userStoreIds.includes(p.storeId)) return false;
    
    // Filter by fiscal permissions if not a global user
    if (!isGlobalUser) {
      const hasAllowedCategories = currentUser?.allowedCategories && currentUser.allowedCategories.length > 0;
      const hasAllowedTaxGroups = currentUser?.allowedTaxGroups && currentUser.allowedTaxGroups.length > 0;
      const hasAllowedTaxItems = currentUser?.allowedTaxItems && currentUser.allowedTaxItems.length > 0;

      if (hasAllowedCategories && !currentUser.allowedCategories.includes(p.category)) return false;
      
      const itemCode = p.specificType.split(' - ')[0];

      if (hasAllowedTaxGroups) {
        const config = getTaxConfig(p.category);
        if (config) {
          const groupKey = Object.entries(config).find(([_, group]) => 
            group.items.some(item => item.code === itemCode)
          )?.[0];
          
          if (groupKey && !currentUser.allowedTaxGroups.includes(groupKey)) return false;
        }
      }
      
      if (hasAllowedTaxItems) {
        if (!currentUser.allowedTaxItems.includes(itemCode)) return false;
      }
    }
    
    return true;
  });
  const filteredPayrollEntries = userStoreIds.length > 0 ? payrollEntries.filter(p => userStoreIds.includes(p.storeId)) : payrollEntries;
  const filteredEmployees = userStoreIds.length > 0 ? employees.filter(e => userStoreIds.includes(e.storeId)) : employees;
  const filteredBudgets = userStoreIds.length > 0 ? budgets.filter(b => userStoreIds.includes(b.storeId)) : budgets;
  const filteredStores = userStoreIds.length > 0 ? stores.filter(s => userStoreIds.includes(s.id)) : stores;

  const renderContent = () => {
    if (!isAuthenticated) return null;

    if (isLoading && payments.length === 0) {
        return (
            <div className="h-full flex flex-col items-center justify-center text-slate-500">
                <Loader2 size={48} className="animate-spin mb-4 text-blue-500" />
                <p>Conectando con Servidor Fiscal...</p>
            </div>
        );
    }

    switch (currentView) {
      case 'dashboard':
        return (
          <Dashboard 
            payments={filteredPayments}
            budgets={filteredBudgets}
            payrollEntries={filteredPayrollEntries}
            onNewPayment={() => setCurrentView('payments')}
            onEditPayment={(payment) => {
              setEditingPayment(payment);
              setCurrentView('payments');
            }}
            onPaymentSuccess={handlePaymentSuccess}
            currentUser={currentUser}
            stores={filteredStores}
            onLoadMore={loadMorePayments}
            hasMore={hasMorePayments}
            isLoadingMore={isLoading}
          />
        );
      case 'payments':
        const rejectedPayments = filteredPayments.filter(p => p.status === PaymentStatus.REJECTED);
        return (
          <div className="flex-1 h-full overflow-y-auto bg-white dark:bg-slate-900 custom-scrollbar">
            {rejectedPayments.length > 0 && (
              <div className="p-4 bg-pink-50 dark:bg-pink-900/20 border-b border-pink-100 dark:border-pink-900/30">
                <div className="max-w-7xl mx-auto flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-pink-100 dark:bg-pink-900/40 rounded-full flex items-center justify-center text-pink-600 dark:text-pink-400">
                      <AlertCircle size={20} />
                    </div>
                    <div>
                      <h3 className="font-bold text-pink-900 dark:text-pink-100">Pagos Devueltos ({rejectedPayments.length})</h3>
                      <p className="text-xs text-pink-700 dark:text-pink-300">Tienes pagos que requieren corrección según el auditor.</p>
                    </div>
                  </div>
                  <button 
                    onClick={() => setShowRejectedModal(true)}
                    className="bg-pink-600 hover:bg-pink-700 text-white px-4 py-2 rounded-lg text-sm font-bold transition-colors shadow-sm"
                  >
                    Ver y Corregir
                  </button>
                </div>
              </div>
            )}
            
            <PaymentForm 
              initialData={editingPayment}
              payments={filteredPayments}
              onSubmit={handleNewPayment} 
              onCancel={() => {
                setEditingPayment(null);
                setIsFormOpen(false);
              }} 
              isEmbedded={true}
              currentUser={currentUser}
              stores={filteredStores}
              budgets={filteredBudgets}
            />
            
            {/* Modal for Rejected Payments */}
            {showRejectedModal && (
              <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
                <div className="bg-white dark:bg-slate-900 w-full max-w-[95vw] xl:max-w-[1600px] max-h-[95vh] rounded-3xl shadow-2xl overflow-hidden flex flex-col border border-slate-200 dark:border-slate-800 animate-in zoom-in-95 duration-300">
                  <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-800/50">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-pink-100 dark:bg-pink-900/40 rounded-full flex items-center justify-center text-pink-600 dark:text-pink-400">
                        <RefreshCw size={20} />
                      </div>
                      <div>
                        <h2 className="text-xl font-bold text-slate-900 dark:text-white">Corrección de Pagos Devueltos</h2>
                        <p className="text-sm text-slate-500 dark:text-slate-400">Selecciona un pago para editar y reenviar al auditor.</p>
                      </div>
                    </div>
                    <button 
                      onClick={() => {
                        setShowRejectedModal(false);
                        setEditingPayment(null);
                      }}
                      className="p-2 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-full transition-colors"
                    >
                      <X size={20} />
                    </button>
                  </div>
                  
                  <div className="flex-1 overflow-y-auto p-6 custom-scrollbar">
                    {editingPayment && editingPayment.status === PaymentStatus.REJECTED ? (
                      <div className="space-y-4">
                        <button 
                          onClick={() => setEditingPayment(null)}
                          className="flex items-center gap-2 text-blue-600 font-bold text-sm hover:underline mb-4"
                        >
                          <ChevronLeft size={16} />
                          Volver a la lista
                        </button>
                        <PaymentForm 
                          initialData={editingPayment}
                          payments={filteredPayments}
                          onSubmit={async (data) => {
                            await handleNewPayment(data);
                            // Eliminamos el setEditingPayment(null) inmediato para dejar que 
                            // PaymentForm muestre su mensaje de éxito y se cierre solo
                            
                            // Si era el último pago rechazado, cerramos el modal después de un delay
                            if (rejectedPayments.length <= 1) {
                              setTimeout(() => setShowRejectedModal(false), 3000);
                            }
                          }}
                          onCancel={() => setEditingPayment(null)}
                          isEmbedded={true}
                          currentUser={currentUser}
                          stores={filteredStores}
                          budgets={filteredBudgets}
                        />
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {rejectedPayments.map(payment => (
                          <div 
                            key={payment.id}
                            onClick={() => setEditingPayment(payment)}
                            className="p-4 bg-pink-50 dark:bg-pink-900/10 border border-pink-100 dark:border-pink-900/30 rounded-2xl hover:border-pink-500 dark:hover:border-pink-500 cursor-pointer transition-all group"
                          >
                            <div className="flex justify-between items-start mb-3">
                              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{payment.category}</span>
                              <span className="bg-pink-100 text-pink-700 dark:bg-pink-900/30 dark:text-pink-400 text-[10px] font-bold px-2 py-0.5 rounded-full">Devuelto</span>
                            </div>
                            <h4 className="font-bold text-slate-900 dark:text-white mb-1 group-hover:text-pink-600 transition-colors">{payment.specificType}</h4>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">{payment.storeName} • {payment.dueDate}</p>
                            
                            <div className="p-2 bg-pink-50 dark:bg-pink-900/10 rounded-lg border border-pink-100 dark:border-pink-900/20 mb-3">
                              <p className="text-[10px] text-pink-700 dark:text-pink-300 italic">
                                <span className="font-bold">Motivo:</span> {payment.rejectionReason || 'No especificado'}
                              </p>
                            </div>
                            
                            <div className="flex items-center justify-between mt-auto">
                              <span className="font-bold text-slate-900 dark:text-white">${payment.amount.toLocaleString()}</span>
                              <div className="flex items-center gap-1 text-pink-600 font-bold text-xs">
                                Corregir <ChevronRight size={14} />
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        );
      case 'approvals':
        return (
          <Approvals 
            payments={filteredPayments} 
            onApprove={handleApprove} 
            onReject={handleReject} 
            onUpdatePayment={handleUpdatePayment}
            currentUser={currentUser} 
            onApproveAll={handleApproveAll}
            onLoadMore={loadMorePayments}
            hasMore={hasMorePayments}
          />
        );
      case 'reports':
        return <Reports payments={filteredPayments} currentUser={currentUser} budgets={filteredBudgets} payrollEntries={filteredPayrollEntries} employees={filteredEmployees} stores={filteredStores} />;
      case 'presidency':
        return <PresidencyDashboard payments={filteredPayments} payrollEntries={filteredPayrollEntries} budgets={filteredBudgets} currentUser={currentUser} onApproveAll={handleApproveAll} stores={filteredStores} />;
      case 'network':
        return <StoreStatus payments={filteredPayments} budgets={filteredBudgets} userStoreIds={userStoreIds} stores={filteredStores} />;
      case 'calendar':
        return <CalendarView 
          payments={filteredPayments} 
          payrollEntries={filteredPayrollEntries} 
          budgets={filteredBudgets} 
          onAddBudget={handleAddBudget} 
          onDeleteBudget={handleDeleteBudget} 
          onUpdatePayment={handlePaymentSuccess}
          currentUser={currentUser} 
          stores={filteredStores}
        />;
      case 'payroll':
        return (
          <PayrollModule 
            entries={filteredPayrollEntries} 
            employees={filteredEmployees}
            onAddEntry={handleAddPayrollEntry} 
            onUpdateEntry={handleUpdatePayrollEntry}
            onDeleteEntry={handleDeletePayrollEntry} 
            onAddEmployee={handleAddEmployee}
            onUpdateEmployee={handleUpdateEmployee}
            onDeleteEmployee={handleDeleteEmployee}
            currentUser={currentUser}
            settings={settings}
            onLoadMorePayroll={loadMorePayroll}
            hasMorePayroll={hasMorePayroll}
            onLoadMoreEmployees={loadMoreEmployees}
            hasMoreEmployees={hasMoreEmployees}
            stores={filteredStores}
          />
        );
      case 'invoices':
        return <InvoicingModule currentUser={currentUser} stores={filteredStores} />;
      case 'evaluation':
        return <EvaluationModule payments={filteredPayments} />;
      case 'notifications':
        return (
          <NotificationsView 
            onBack={() => setCurrentView('payments')} 
            payments={filteredPayments}
            onManage={handleManageNotification}
            onRefresh={loadData}
            users={users}
            settings={settings}
            currentUser={currentUser}
            stores={filteredStores}
          />
        );
      case 'predictive':
        return <PredictiveDashboard payments={filteredPayments} />;
      case 'chat':
        return currentUser ? <ChatCenter currentUser={currentUser} /> : null;
      case 'settings':
        return (
          <SettingsView
            currentUser={currentUser}
            setCurrentUser={setCurrentUser}
            stores={stores}
            filteredStores={filteredStores}
            users={users}
            settings={settings}
            setSettings={setSettings}
            exchangeRateInput={exchangeRateInput}
            setExchangeRateInput={setExchangeRateInput}
            setExchangeRate={setExchangeRate}
            isLoading={isLoading}
            setIsLoading={setIsLoading}
            setNotification={setNotification}
            pushPermission={pushPermission}
            onRequestPushPermission={requestPermission}
            onAddStore={handleAddStore}
            onUpdateStore={handleUpdateStore}
            onDeleteStore={handleDeleteStore}
            fileToBase64={fileToBase64}
          />
        );
      default:
        return <div className="p-10 text-white">Vista no encontrada.</div>;
    }
  };

  useEffect(() => {
    if (!currentUser) return;
    const allViews = ['dashboard', 'payments', 'network', 'calendar', 'notifications', 'settings', 'approvals', 'reports', 'payroll', 'invoices', 'presidency', 'evaluation', 'predictive', 'chat'];
    const allowedViews: Record<Role, string[]> = {
      [Role.SUPER_ADMIN]: allViews,
      [Role.ADMIN]: ['dashboard', 'payments', 'network', 'calendar', 'notifications', 'settings', 'payroll', 'invoices', 'reports', 'evaluation', 'chat'],
      [Role.AUDITOR]: ['dashboard', 'approvals', 'calendar', 'notifications', 'settings', 'evaluation', 'predictive', 'chat'],
      [Role.PRESIDENT]: ['dashboard', 'reports', 'network', 'notifications', 'settings', 'payroll', 'invoices', 'presidency', 'predictive', 'chat']
    };
    if (!allowedViews[currentUser.role].includes(currentView)) {
      setCurrentView(getInitialView(currentUser.role));
    }
  }, [currentView, currentUser]);

  if (!isAuthReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--surface-canvas)]">
        <Loader2 className="w-10 h-10 text-brand-600 animate-spin" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Login onLoginSuccess={handleLogin} />;
  }

  const pendingApprovalsCount = filteredPayments.filter(
    p => p.status === PaymentStatus.PENDING || p.status === PaymentStatus.UPLOADED || p.status === PaymentStatus.OVERDUE
  ).length;
  const rejectedBadgeCount = filteredPayments.filter(p => p.status === PaymentStatus.REJECTED).length;
  const overdueBadgeCount = filteredPayments.filter(p => p.status === PaymentStatus.OVERDUE).length;

  return (
    <ErrorBoundary>
      <ToastProvider>
      <StoreFilterProvider initialStoreId={currentUser?.storeIds && currentUser.storeIds.length === 1 ? currentUser.storeIds[0] : 'all'}>
      <ExchangeRateProvider exchangeRate={exchangeRate}>
        <div className="flex bg-[var(--surface-canvas)] min-h-screen font-sans overflow-hidden">
          
          {/* Sidebar Responsive */}
          <Sidebar 
            currentView={currentView} 
            setCurrentView={setCurrentView} 
            currentRole={currentUser?.role || Role.ADMIN}
            currentUser={currentUser}
            onChangeRole={() => {}} 
            onLogout={handleLogout}
            isMobileOpen={isMobileMenuOpen}
            closeMobileMenu={() => setIsMobileMenuOpen(false)}
            installPrompt={installPrompt}
            onInstallClick={handleInstallClick}
            isCollapsed={isSidebarCollapsed}
            onToggleCollapse={toggleSidebar}
            badges={{
              approvals: pendingApprovalsCount,
              payments: rejectedBadgeCount,
              notifications: overdueBadgeCount + rejectedBadgeCount,
            }}
            onPaymentsClick={() => {
              setEditingPayment(null);
              setIsFormOpen(false);
            }}
          />
          
          {/* Contenedor Principal */}
          <main className={`flex-1 relative transition-all duration-200 flex flex-col h-screen overflow-hidden ${isSidebarCollapsed ? 'lg:ml-[76px]' : 'lg:ml-64'}`}>
            
            {/* PWA Install Banner */}
            <AnimatePresence>
              {installPrompt && showInstallBanner && (
                <motion.div 
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="bg-brand-700 text-white overflow-hidden z-40 shrink-0"
                >
                  <div className="px-4 py-2 flex items-center justify-between max-w-7xl mx-auto w-full">
                    <div className="flex items-center gap-3">
                      <Download size={16} />
                      <p className="text-xs font-semibold">Instala Forza 22 para acceso rápido y notificaciones en tiempo real.</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button 
                        onClick={handleInstallClick}
                        className="bg-white text-brand-800 px-3 py-1 rounded-lg text-xs font-bold hover:bg-brand-50 transition-colors cursor-pointer"
                      >
                        Instalar
                      </button>
                      <button 
                        onClick={handleDismissBanner}
                        className="p-1 hover:bg-white/15 rounded-lg transition-colors cursor-pointer"
                      >
                        <X size={15} />
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Push Notification Permission Banner */}
            {pushPermission === 'default' && (
              <div className="bg-[var(--surface-muted)] border-b border-[var(--surface-border)] text-slate-700 dark:text-slate-200 px-4 py-2 flex items-center justify-between z-40 shrink-0">
                <div className="flex items-center gap-2.5 text-xs">
                  <BellRing size={14} className="text-brand-600 dark:text-brand-400" />
                  <span className="font-medium">Activa las notificaciones push para recibir alertas sobre aprobaciones y vencimientos.</span>
                </div>
                <button 
                  onClick={requestPermission}
                  className="btn-primary !py-1 !px-3 text-xs shrink-0"
                >
                  Permitir
                </button>
              </div>
            )}

            {/* Topbar Unificado (Desktop + Móvil) */}
            <Topbar
              currentView={currentView}
              onOpenMobileMenu={() => setIsMobileMenuOpen(true)}
              exchangeRate={exchangeRate}
              alertCount={overdueBadgeCount + rejectedBadgeCount}
              onOpenNotifications={() => setCurrentView('notifications')}
              onNewPayment={() => {
                setEditingPayment(null);
                setCurrentView('payments');
              }}
              onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
              currentRole={currentUser?.role}
              isLoading={isLoading}
            />

            {/* Notificaciones Toast */}
            {notification && (
              <div className="fixed top-16 right-4 lg:right-6 z-[60] animate-in slide-in-from-right-10 fade-in duration-200">
                 <div className="surface-card border-l-4 border-l-brand-600 px-4 py-3 shadow-lg flex items-center gap-3">
                    <span className="text-sm font-medium text-slate-800 dark:text-slate-100">{notification}</span>
                    <button onClick={() => setNotification(null)} className="text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"><X size={16} /></button>
                 </div>
              </div>
            )}

            {/* Modal Formulario */}
            {isFormOpen && currentView !== 'payments' && (
               <div className="fixed inset-0 z-[60] bg-slate-900/50 dark:bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-200">
                <div className="surface-card w-full max-w-[1600px] h-[90vh] sm:h-auto sm:max-h-[90vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl shadow-2xl">
                  <Suspense fallback={<ModuleSkeleton />}>
                      <PaymentForm 
                        initialData={editingPayment}
                        payments={filteredPayments}
                        onSubmit={handleNewPayment} 
                        onCancel={() => {
                          setIsFormOpen(false);
                          setEditingPayment(null);
                        }} 
                        currentUser={currentUser}
                        stores={filteredStores}
                        budgets={filteredBudgets}
                      />
                  </Suspense>
                  </div>
               </div>
            )}

            {/* Contenido Scrollable con transición sutil entre vistas */}
            <div className="flex-1 overflow-y-auto custom-scrollbar relative">
               <Suspense fallback={<ModuleSkeleton />}>
                 <motion.div
                   key={currentView}
                   initial={{ opacity: 0, y: 4 }}
                   animate={{ opacity: 1, y: 0 }}
                   transition={{ duration: 0.16, ease: 'easeOut' }}
                   className="min-h-full"
                 >
                   {renderContent()}
                 </motion.div>
               </Suspense>
            </div>
          </main>

          <CommandPalette
            isOpen={isCommandPaletteOpen}
            onClose={() => setIsCommandPaletteOpen(false)}
            currentRole={currentUser?.role || Role.ADMIN}
            onNavigate={setCurrentView}
            onNewPayment={() => {
              setEditingPayment(null);
              setCurrentView('payments');
            }}
            payments={filteredPayments}
            stores={filteredStores}
            onEditPayment={(payment) => {
              setEditingPayment(payment);
              setCurrentView('payments');
            }}
          />
        </div>
      </ExchangeRateProvider>
      </StoreFilterProvider>
      </ToastProvider>
    </ErrorBoundary>
  );
}

export default App;
