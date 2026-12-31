import { useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2, Users, Wrench } from 'lucide-react';
import type { BusinessProfile, Client, ServiceItem } from '../types';
import { formatMoney, generateId } from '../utils/calculations';

interface DirectoryViewProps {
  clients: Client[];
  services: ServiceItem[];
  profile: BusinessProfile;
  onSaveClient: (client: Client) => void;
  onDeleteClient: (id: string) => void;
  onSaveService: (service: ServiceItem) => void;
  onDeleteService: (id: string) => void;
}

export function DirectoryView({
  clients,
  services,
  profile,
  onSaveClient,
  onDeleteClient,
  onSaveService,
  onDeleteService,
}: DirectoryViewProps) {
  const [activeSubTab, setActiveSubTab] = useState<'clients' | 'services'>('clients');
  const [search, setSearch] = useState('');
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [editingService, setEditingService] = useState<ServiceItem | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const currency = profile.currencySymbol || '€';

  const filteredClients = useMemo(() => {
    const q = search.trim().toLowerCase();
    return clients
      .filter((c) => {
        if (!q) return true;
        return (
          c.name.toLowerCase().includes(q) ||
          c.taxId.toLowerCase().includes(q) ||
          c.phone.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => a.name.localeCompare(b.name, 'es'));
  }, [clients, search]);

  const filteredServices = useMemo(() => {
    const q = search.trim().toLowerCase();
    return services
      .filter((s) => {
        if (!q) return true;
        return (
          s.title.toLowerCase().includes(q) ||
          s.description.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => a.title.localeCompare(b.title, 'es'));
  }, [services, search]);

  const startNewClient = () => {
    setEditingClient({
      id: generateId('cli'),
      name: '',
      taxId: '',
      phone: '',
      email: '',
      address: '',
      createdAt: new Date().toISOString(),
    });
  };

  const startNewService = () => {
    setEditingService({
      id: generateId('srv'),
      title: '',
      description: '',
      unitPrice: 0,
      unit: 'ud',
      createdAt: new Date().toISOString(),
    });
  };

  const handleSaveClientForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingClient || !editingClient.name.trim()) return;
    onSaveClient({
      ...editingClient,
      name: editingClient.name.trim(),
      taxId: editingClient.taxId.trim(),
      phone: editingClient.phone.trim(),
      email: editingClient.email.trim(),
      address: editingClient.address.trim(),
    });
    setEditingClient(null);
  };

  const handleSaveServiceForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingService || !editingService.title.trim()) return;
    onSaveService({
      ...editingService,
      title: editingService.title.trim(),
      description: editingService.description.trim() || editingService.title.trim(),
      unit: editingService.unit.trim() || 'ud',
      unitPrice: Number(editingService.unitPrice) || 0,
    });
    setEditingService(null);
  };

  return (
    <div className="space-y-5">
      {/* Sub-navigation + Add CTA */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex items-center p-1 rounded-xl bg-slate-200/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 self-start">
          <button
            type="button"
            onClick={() => {
              setActiveSubTab('clients');
              setEditingService(null);
              setSearch('');
            }}
            className={`min-h-[40px] px-4 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-2 transition-colors whitespace-nowrap ${
              activeSubTab === 'clients'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <Users className="w-4 h-4" aria-hidden="true" />
            <span>Clientes ({clients.length})</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveSubTab('services');
              setEditingClient(null);
              setSearch('');
            }}
            className={`min-h-[40px] px-4 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-2 transition-colors whitespace-nowrap ${
              activeSubTab === 'services'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <Wrench className="w-4 h-4" aria-hidden="true" />
            <span>Conceptos frecuentes ({services.length})</span>
          </button>
        </div>

        <button
          type="button"
          onClick={activeSubTab === 'clients' ? startNewClient : startNewService}
          className="min-h-[46px] px-4 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>{activeSubTab === 'clients' ? 'Nuevo cliente' : 'Nuevo concepto'}</span>
        </button>
      </div>

      {/* Inline Form for Client */}
      {activeSubTab === 'clients' && editingClient && (
        <form
          onSubmit={handleSaveClientForm}
          className="rounded-2xl border border-emerald-200 dark:border-emerald-800 bg-white dark:bg-slate-900 p-4 space-y-3"
        >
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-50">
            {clients.some((c) => c.id === editingClient.id) ? 'Editar cliente' : 'Añadir cliente habitual'}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Nombre o Razón social *
              </label>
              <input
                type="text"
                required
                value={editingClient.name}
                onChange={(e) => setEditingClient({ ...editingClient, name: e.target.value })}
                placeholder="Ej. María López / Reformas Sol S.L."
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                NIF / CIF / DNI
              </label>
              <input
                type="text"
                value={editingClient.taxId}
                onChange={(e) => setEditingClient({ ...editingClient, taxId: e.target.value })}
                placeholder="Ej. 12345678Z"
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Teléfono / WhatsApp
              </label>
              <input
                type="tel"
                value={editingClient.phone}
                onChange={(e) => setEditingClient({ ...editingClient, phone: e.target.value })}
                placeholder="Ej. 612345678 o +34612345678"
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Email (opcional)
              </label>
              <input
                type="email"
                value={editingClient.email}
                onChange={(e) => setEditingClient({ ...editingClient, email: e.target.value })}
                placeholder="cliente@correo.com"
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Dirección fiscal
              </label>
              <input
                type="text"
                value={editingClient.address}
                onChange={(e) => setEditingClient({ ...editingClient, address: e.target.value })}
                placeholder="Calle, número, código postal, ciudad"
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEditingClient(null)}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-5 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-sm font-semibold"
            >
              Guardar cliente
            </button>
          </div>
        </form>
      )}

      {/* Inline Form for Service */}
      {activeSubTab === 'services' && editingService && (
        <form
          onSubmit={handleSaveServiceForm}
          className="rounded-2xl border border-emerald-200 dark:border-emerald-800 bg-white dark:bg-slate-900 p-4 space-y-3"
        >
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-50">
            {services.some((s) => s.id === editingService.id) ? 'Editar concepto' : 'Añadir concepto frecuente'}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Nombre corto (botón rápido) *
              </label>
              <input
                type="text"
                required
                value={editingService.title}
                onChange={(e) => setEditingService({ ...editingService, title: e.target.value })}
                placeholder="Ej. Hora mano de obra"
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Precio unitario ({currency})
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  value={editingService.unitPrice}
                  onChange={(e) =>
                    setEditingService({ ...editingService, unitPrice: parseFloat(e.target.value) || 0 })
                  }
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Unidad
                </label>
                <input
                  type="text"
                  value={editingService.unit}
                  onChange={(e) => setEditingService({ ...editingService, unit: e.target.value })}
                  placeholder="hora / ud / m²"
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Descripción completa que aparecerá en el PDF
              </label>
              <input
                type="text"
                value={editingService.description}
                onChange={(e) => setEditingService({ ...editingService, description: e.target.value })}
                placeholder="Ej. Servicio técnico especializado y desplazamiento incluido"
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEditingService(null)}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-5 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-sm font-semibold"
            >
              Guardar concepto
            </button>
          </div>
        </form>
      )}

      {/* Search */}
      <div className="relative">
        <Search
          className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
          aria-hidden="true"
        />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={
            activeSubTab === 'clients' ? 'Buscar cliente por nombre, NIF o teléfono…' : 'Buscar concepto o servicio…'
          }
          className="w-full min-h-[46px] pl-10 pr-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
        />
      </div>

      {/* Clients List */}
      {activeSubTab === 'clients' && (
        <div className="space-y-2.5">
          {filteredClients.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                No hay clientes guardados todavía
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Guarda tus clientes habituales para rellenar presupuestos y facturas en 1 toque.
              </p>
            </div>
          ) : (
            filteredClients.map((client) => (
              <div
                key={client.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                    {client.name}
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                    {[client.taxId, client.phone, client.address].filter(Boolean).join(' · ') || 'Sin datos adicionales'}
                  </p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => setEditingClient(client)}
                    aria-label={`Editar ${client.name}`}
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <Pencil className="w-4 h-4" aria-hidden="true" />
                  </button>
                  {confirmDeleteId === client.id ? (
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteClient(client.id);
                        setConfirmDeleteId(null);
                      }}
                      className="min-h-[40px] px-3 rounded-xl bg-rose-600 text-white text-xs font-semibold"
                    >
                      Borrar
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(client.id)}
                      aria-label={`Eliminar ${client.name}`}
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Services List */}
      {activeSubTab === 'services' && (
        <div className="space-y-2.5">
          {filteredServices.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                No hay conceptos frecuentes guardados
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Añade tus tarifas habituales (ej. Desplazamiento, Hora técnica, Revisión) para añadirlas con un toque.
              </p>
            </div>
          ) : (
            filteredServices.map((srv) => (
              <div
                key={srv.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                    {srv.title}
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                    {srv.description}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <div className="text-right mr-1">
                    <span className="text-sm font-bold text-slate-900 dark:text-slate-50 tabular-nums">
                      {formatMoney(srv.unitPrice, currency)}
                    </span>
                    <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                      / {srv.unit}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEditingService(srv)}
                    aria-label={`Editar ${srv.title}`}
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <Pencil className="w-4 h-4" aria-hidden="true" />
                  </button>
                  {confirmDeleteId === srv.id ? (
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteService(srv.id);
                        setConfirmDeleteId(null);
                      }}
                      className="min-h-[40px] px-3 rounded-xl bg-rose-600 text-white text-xs font-semibold"
                    >
                      Borrar
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(srv.id)}
                      aria-label={`Eliminar ${srv.title}`}
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
