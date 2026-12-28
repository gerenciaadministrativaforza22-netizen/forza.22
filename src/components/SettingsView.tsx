import React from 'react';
import { Users, Plus, DollarSign, RefreshCw, BellRing, ShieldCheck } from 'lucide-react';
import { Role, Store, SystemSettings, User } from '../types';
import { firestoreService } from '../services/firestoreService';
import { StoreManagement } from './StoreManagement';
import { UserManagement } from './UserManagement';

interface SettingsViewProps {
  currentUser: User | null;
  setCurrentUser: (user: User) => void;
  stores: Store[];
  filteredStores: Store[];
  users: User[];
  settings: SystemSettings | null;
  setSettings: (settings: SystemSettings) => void;
  exchangeRateInput: number;
  setExchangeRateInput: (rate: number) => void;
  setExchangeRate: (rate: number) => void;
  isLoading: boolean;
  setIsLoading: (loading: boolean) => void;
  setNotification: (msg: string | null) => void;
  pushPermission: NotificationPermission;
  onRequestPushPermission: () => void;
  onAddStore: (store: Store) => Promise<void>;
  onUpdateStore: (store: Store) => Promise<void>;
  onDeleteStore: (id: string) => Promise<void>;
  fileToBase64: (file: File) => Promise<string>;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  currentUser,
  setCurrentUser,
  stores,
  filteredStores,
  users,
  settings,
  setSettings,
  exchangeRateInput,
  setExchangeRateInput,
  setExchangeRate,
  isLoading,
  setIsLoading,
  setNotification,
  pushPermission,
  onRequestPushPermission,
  onAddStore,
  onUpdateStore,
  onDeleteStore,
  fileToBase64,
}) => {
  const defaultSettings: SystemSettings = {
    whatsappEnabled: false,
    whatsappPhone: '',
    whatsappGatewayUrl: '',
    daysBeforeWarning: 5,
    daysBeforeCritical: 2,
    emailEnabled: false,
    exchangeRate: 1,
  };

  const handleFetchBCV = async () => {
    setIsLoading(true);
    setNotification('Obteniendo tasa oficial BCV...');
    try {
      const response = await fetch('/api/exchange-rate');
      const data = await response.json();
      if (data.success && data.rate) {
        setExchangeRateInput(data.rate);
        setExchangeRate(data.rate);
        localStorage.setItem('fiscal_exchange_rate', data.rate.toString());

        const currentSettings = (await firestoreService.getSettings()) || defaultSettings;
        await firestoreService.saveSettings({ ...currentSettings, exchangeRate: data.rate });
        await firestoreService.saveExchangeRate(data.rate);

        setNotification(`Tasa BCV actualizada: Bs. ${data.rate} (${data.lastUpdate || 'Hoy'})`);
      } else {
        setNotification('No se pudo obtener la tasa oficial BCV.');
      }
    } catch (err) {
      console.error('Error fetching exchange rate:', err);
      setNotification('Error de conexión al obtener la tasa BCV.');
    } finally {
      setIsLoading(false);
      setTimeout(() => setNotification(null), 5000);
    }
  };

  const handleSaveRate = async () => {
    setIsLoading(true);
    try {
      const currentSettings = (await firestoreService.getSettings()) || defaultSettings;
      await firestoreService.saveSettings({ ...currentSettings, exchangeRate: exchangeRateInput });
      await firestoreService.saveExchangeRate(exchangeRateInput);
      setExchangeRate(exchangeRateInput);
      localStorage.setItem('fiscal_exchange_rate', exchangeRateInput.toString());
      setNotification('Tasa de cambio guardada y actualizada.');
    } catch {
      setNotification('Error actualizando la tasa de cambio.');
    } finally {
      setIsLoading(false);
      setTimeout(() => setNotification(null), 3500);
    }
  };

  const handleToggleChannel = async (field: 'emailEnabled' | 'whatsappEnabled', isChecked: boolean) => {
    if (!settings) return;
    const updated = { ...settings, [field]: isChecked };
    setSettings(updated);
    await firestoreService.saveSettings(updated);
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto space-y-6 pb-24 lg:pb-10">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
          Configuración del sistema
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          Gestiona tu perfil, tasa BCV, sucursales, permisos y canales de notificación.
        </p>
      </div>

      {/* Mi Perfil */}
      <section className="surface-card p-6">
        <h3 className="text-sm font-bold flex items-center gap-2 text-brand-700 dark:text-brand-400 mb-5">
          <Users size={17} /> Mi perfil de usuario
        </h3>

        <div className="flex flex-col md:flex-row gap-6 items-start">
          <div className="relative">
            <div className="w-24 h-24 rounded-full bg-[var(--surface-muted)] border-2 border-[var(--surface-border)] overflow-hidden flex items-center justify-center text-3xl font-bold text-slate-400">
              {currentUser?.avatar ? (
                <img src={currentUser.avatar} alt="Avatar" className="w-full h-full object-cover" />
              ) : (
                currentUser?.name?.charAt(0).toUpperCase()
              )}
            </div>
            <label className="absolute bottom-0 right-0 p-1.5 bg-brand-700 hover:bg-brand-600 text-white rounded-full shadow cursor-pointer transition-colors">
              <Plus size={16} />
              <input
                type="file"
                className="hidden"
                accept="image/*"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (file && currentUser) {
                    setIsLoading(true);
                    try {
                      let avatarUrl: string;
                      try {
                        avatarUrl = await firestoreService.uploadFile(
                          file,
                          `avatars/${currentUser.id}_${Date.now()}`
                        );
                      } catch {
                        avatarUrl = await fileToBase64(file);
                      }
                      const updatedUser = { ...currentUser, avatar: avatarUrl };
                      await firestoreService.updateUser(updatedUser);
                      setCurrentUser(updatedUser);
                      setNotification('Avatar actualizado correctamente.');
                    } catch {
                      setNotification('Error al actualizar avatar.');
                    } finally {
                      setIsLoading(false);
                      setTimeout(() => setNotification(null), 3000);
                    }
                  }
                }}
              />
            </label>
          </div>

          <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-5 w-full">
            <div>
              <span className="label-caps mb-1">Nombre</span>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">{currentUser?.name}</p>
            </div>
            <div>
              <span className="label-caps mb-1">Correo electrónico</span>
              <p className="text-sm text-slate-600 dark:text-slate-300">{currentUser?.email}</p>
            </div>
            <div>
              <span className="label-caps mb-1">Rol asignado</span>
              <span className="status-pill bg-brand-50 dark:bg-brand-950/60 border-brand-200 dark:border-brand-900/60 text-brand-800 dark:text-brand-300">
                {currentUser?.role}
              </span>
            </div>
            <div>
              <span className="label-caps mb-1">Sucursales asignadas</span>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                {currentUser?.storeIds && currentUser.storeIds.length > 0
                  ? currentUser.storeIds.length === 1
                    ? stores.find((s) => s.id === currentUser.storeIds![0])?.name
                    : `${currentUser.storeIds.length} tiendas`
                  : 'Acceso global'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Configuración Financiera */}
      <section className="surface-card p-6">
        <h3 className="text-sm font-bold flex items-center gap-2 text-brand-700 dark:text-brand-400 mb-4">
          <DollarSign size={17} /> Configuración financiera
        </h3>
        <div className="max-w-md space-y-2">
          <label className="label-caps">Tasa de cambio ($ / Bs.)</label>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 dark:text-slate-400 text-xs font-bold">
                Bs.
              </span>
              <input
                type="number"
                step="0.01"
                value={exchangeRateInput}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setExchangeRateInput(val);
                  setExchangeRate(val);
                  localStorage.setItem('fiscal_exchange_rate', val.toString());
                }}
                className="input-field !pl-10 font-mono tabular-nums"
              />
            </div>
            <button
              onClick={handleFetchBCV}
              title="Obtener tasa oficial del BCV"
              className="btn-secondary !px-3"
              disabled={isLoading}
            >
              <RefreshCw size={16} className={isLoading ? 'animate-spin' : ''} />
            </button>
            <button onClick={handleSaveRate} className="btn-primary text-xs" disabled={isLoading}>
              Actualizar
            </button>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Se utiliza para mostrar equivalencias en Bolívares en todo el sistema.
          </p>
        </div>
      </section>

      {currentUser?.role === Role.SUPER_ADMIN && (
        <div className="px-4 py-3 rounded-2xl bg-brand-50 dark:bg-brand-950/40 border border-brand-200 dark:border-brand-900/50 flex items-center gap-3">
          <ShieldCheck size={20} className="text-brand-700 dark:text-brand-400 shrink-0" />
          <div>
            <p className="text-xs font-bold text-brand-900 dark:text-brand-200">Modo Super Usuario activo</p>
            <p className="text-[11px] text-brand-800/80 dark:text-brand-300/80">
              Tienes permisos totales para gestionar sucursales, usuarios y configuraciones avanzadas.
            </p>
          </div>
        </div>
      )}

      {/* Gestión de Tiendas */}
      {(currentUser?.role === Role.SUPER_ADMIN || currentUser?.role === Role.PRESIDENT) && (
        <section className="surface-card p-6">
          <StoreManagement
            stores={filteredStores}
            users={users}
            onAddStore={onAddStore}
            onUpdateStore={onUpdateStore}
            onDeleteStore={onDeleteStore}
            currentUser={currentUser}
          />
        </section>
      )}

      {/* Gestión de Usuarios */}
      {(currentUser?.role === Role.ADMIN || currentUser?.role === Role.SUPER_ADMIN) && (
        <section className="surface-card overflow-hidden p-6">
          <UserManagement currentUser={currentUser} stores={filteredStores} />
        </section>
      )}

      {/* Canales de Notificación */}
      <section className="surface-card p-6 space-y-4">
        <h3 className="text-sm font-bold flex items-center gap-2 text-brand-700 dark:text-brand-400">
          <BellRing size={17} /> Canales de notificación
        </h3>

        <div className="flex items-center justify-between p-4 bg-[var(--surface-muted)] rounded-xl border border-[var(--surface-border)]">
          <div>
            <h4 className="font-semibold text-sm text-slate-900 dark:text-white">Notificaciones por correo</h4>
            <p className="text-xs text-slate-500 dark:text-slate-400">Envío de alertas y recibos vía Email (Resend)</p>
          </div>
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              className="sr-only peer"
              checked={settings?.emailEnabled || false}
              onChange={(e) => handleToggleChannel('emailEnabled', e.target.checked)}
            />
            <div className="w-11 h-6 bg-slate-300 dark:bg-slate-700 rounded-full peer peer-checked:bg-brand-600 peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all" />
          </label>
        </div>

        <div className="flex items-center justify-between p-4 bg-[var(--surface-muted)] rounded-xl border border-[var(--surface-border)]">
          <div>
            <h4 className="font-semibold text-sm text-slate-900 dark:text-white">Notificaciones por WhatsApp</h4>
            <p className="text-xs text-slate-500 dark:text-slate-400">Envío de alertas operativas vía WhatsApp</p>
          </div>
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              className="sr-only peer"
              checked={settings?.whatsappEnabled || false}
              onChange={(e) => handleToggleChannel('whatsappEnabled', e.target.checked)}
            />
            <div className="w-11 h-6 bg-slate-300 dark:bg-slate-700 rounded-full peer peer-checked:bg-emerald-600 peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all" />
          </label>
        </div>

        <div className="flex items-center justify-between p-4 bg-[var(--surface-muted)] rounded-xl border border-[var(--surface-border)]">
          <div>
            <h4 className="font-semibold text-sm text-slate-900 dark:text-white">Notificaciones push locales</h4>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Estado actual: {pushPermission === 'granted' ? 'Activo' : pushPermission === 'denied' ? 'Bloqueado en navegador' : 'Pendiente de permiso'}
            </p>
          </div>
          {pushPermission !== 'granted' && (
            <button onClick={onRequestPushPermission} className="btn-primary text-xs">
              Activar
            </button>
          )}
        </div>
      </section>
    </div>
  );
};
