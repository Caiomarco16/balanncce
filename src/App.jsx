import React, { useState, useEffect, useMemo } from 'react';
import {
  LayoutDashboard, Users, FolderKanban, Plus, Search, X, Pencil, Trash2,
  Phone, Mail, MapPin, Calendar, ChevronRight, Building2, Clock,
  AlertTriangle, Ruler, ArrowLeft, User, Banknote, Filter,
  Receipt, Package, HardHat, Truck, MoreHorizontal
} from 'lucide-react';
import {
  fetchAllData, insertClient, updateClientRow, deleteClientRow,
  insertProject, updateProjectRow, deleteProjectRow,
  insertQuoteItem, updateQuoteItemRow, deleteQuoteItemRow,
  subscribeToChanges,
} from './db.js';

/* ---------------------------------------------------------------------- */
/* Tokens & constants                                                      */
/* ---------------------------------------------------------------------- */

const PHASES = ['Consulta', 'Diseño', 'Aprobación', 'Ejecución', 'Completado'];
const PHASE_COLORS = {
  Consulta: '#8A94A6',
  Diseño: '#A9793C',
  Aprobación: '#C99A3B',
  Ejecución: '#5B7B6B',
  Completado: '#3D4A3F',
};
const CLIENT_STATUS = ['Prospecto', 'Activo', 'Pasado'];
const STATUS_COLORS = { Prospecto: '#8A94A6', Activo: '#5B7B6B', Pasado: '#B0A99C' };
const PROJECT_TYPES = ['Residencial', 'Comercial', 'Hospitality', 'Oficina', 'Otro'];
const PRIORITIES = ['Baja', 'Media', 'Alta'];
const PRIORITY_COLORS = { Baja: '#8A94A6', Media: '#C99A3B', Alta: '#B5493A' };
const SOURCES = ['Referido', 'Instagram', 'Web', 'Feria / evento', 'Otro'];
const QUOTE_CATEGORIES = ['Materiales', 'Mano de obra', 'Transporte', 'Otros'];
const QUOTE_CATEGORY_COLORS = {
  'Materiales': '#A9793C',
  'Mano de obra': '#5B7B6B',
  'Transporte': '#8A94A6',
  'Otros': '#9A8F7A',
};
const QUOTE_CATEGORY_ICONS = {
  'Materiales': Package,
  'Mano de obra': HardHat,
  'Transporte': Truck,
  'Otros': MoreHorizontal,
};

const INK = '#24231F';
const INK_SOFT = '#5C594F';
const STONE = '#EFEBE3';
const CARD = '#FBF9F5';
const LINE = '#DCD5C6';
const BRASS = '#A9793C';

function uid() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}
function fmtCurrency(n) {
  return new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN', maximumFractionDigits: 0 }).format(n || 0);
}
function fmtDate(d) {
  if (!d) return '—';
  return new Date(d + 'T00:00:00').toLocaleDateString('es-PE', { day: '2-digit', month: 'short', year: 'numeric' });
}
function daysUntil(d) {
  if (!d) return null;
  const diff = (new Date(d + 'T00:00:00') - new Date(new Date().toDateString())) / 86400000;
  return Math.round(diff);
}
function initials(name) {
  return (name || '?').split(' ').filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('');
}
/* Suma el detalle de gastos (cotización) de un proyecto. Si aún no tiene
   ítems registrados, usa el campo manual "spent" como respaldo. */
function projectSpent(project, quoteItems) {
  const items = quoteItems.filter(i => i.projectId === project.id);
  if (items.length === 0) return project.spent || 0;
  return items.reduce((s, i) => s + (Number(i.quantity) || 0) * (Number(i.unitCost) || 0), 0);
}

/* ---------------------------------------------------------------------- */
/* Seed data                                                               */
/* ---------------------------------------------------------------------- */

function seedClients() {
  return [
    { id: 'c1', name: 'María Fernanda Solís', email: 'mfsolis@gmail.com', phone: '+51 987 654 321', address: 'Calle Los Alisos 240, San Isidro', status: 'Activo', source: 'Referido', notes: 'Prefiere paletas cálidas y materiales naturales. Muy receptiva a propuestas de mobiliario a medida.', createdAt: '2026-02-10' },
    { id: 'c2', name: 'Carlos Mendoza', email: 'c.mendoza@outlook.com', phone: '+51 998 112 004', address: 'Av. Primavera 1180, Surco', status: 'Activo', source: 'Instagram', notes: 'Departamento nuevo, busca estilo minimalista japandi. Presupuesto flexible.', createdAt: '2026-03-02' },
    { id: 'c3', name: 'Estudio Lúmina SAC', email: 'contacto@lumina.pe', phone: '+51 940 221 887', address: 'Jr. Coronel Andrade 350, Miraflores', status: 'Prospecto', source: 'Feria / evento', notes: 'Oficina co-working, requiere propuesta para 3 ambientes. Pendiente reunión de brief.', createdAt: '2026-07-18' },
    { id: 'c4', name: 'Sofía Ramírez', email: 'sofia.ramirez@yahoo.com', phone: '+51 976 340 552', address: 'Calle Las Camelias 88, La Molina', status: 'Pasado', source: 'Web', notes: 'Proyecto de sala y comedor entregado en 2025. Cliente satisfecha, potencial referido.', createdAt: '2025-09-05' },
  ];
}
function seedProjects() {
  return [
    { id: 'p1', code: 'PY-2026-001', title: 'Remodelación integral departamento', clientId: 'c1', type: 'Residencial', phase: 'Ejecución', priority: 'Alta', budget: 68000, spent: 41200, startDate: '2026-03-01', endDate: '2026-09-10', address: 'Calle Los Alisos 240, San Isidro', notes: 'En obra: cocina y living. Pendiente instalación de iluminación decorativa.' },
    { id: 'p2', code: 'PY-2026-002', title: 'Dormitorio principal + walk-in closet', clientId: 'c1', type: 'Residencial', phase: 'Diseño', priority: 'Media', budget: 22000, spent: 3500, startDate: '2026-06-15', endDate: '2026-10-20', address: 'Calle Los Alisos 240, San Isidro', notes: 'Definiendo moodboard final con la clienta.' },
    { id: 'p3', code: 'PY-2026-003', title: 'Departamento estilo Japandi', clientId: 'c2', type: 'Residencial', phase: 'Aprobación', priority: 'Alta', budget: 45000, spent: 6000, startDate: '2026-05-20', endDate: '2026-08-30', address: 'Av. Primavera 1180, Surco', notes: 'Propuesta enviada, a la espera de aprobación de render final.' },
    { id: 'p4', code: 'PY-2026-004', title: 'Rediseño de oficina co-working', clientId: 'c3', type: 'Oficina', phase: 'Consulta', priority: 'Media', budget: 90000, spent: 0, startDate: '2026-08-25', endDate: '2027-01-15', address: 'Jr. Coronel Andrade 350, Miraflores', notes: 'Reunión de levantamiento de información programada.' },
    { id: 'p5', code: 'PY-2025-011', title: 'Sala y comedor', clientId: 'c4', type: 'Residencial', phase: 'Completado', priority: 'Baja', budget: 31000, spent: 30400, startDate: '2025-05-01', endDate: '2025-08-28', address: 'Calle Las Camelias 88, La Molina', notes: 'Entregado con éxito. Enviar encuesta de satisfacción.' },
    { id: 'p6', code: 'PY-2026-005', title: 'Terraza y zona de parrilla', clientId: 'c2', type: 'Residencial', phase: 'Ejecución', priority: 'Baja', budget: 15000, spent: 9800, startDate: '2026-04-10', endDate: '2026-08-22', address: 'Av. Primavera 1180, Surco', notes: 'Falta instalación de deck de madera.' },
  ];
}
function seedQuoteItems() {
  return [
    { id: 'q1', projectId: 'p1', category: 'Materiales', description: 'Porcelanato para cocina y living', quantity: 85, unit: 'm²', unitCost: 145, date: '2026-04-02', provider: 'Cerámica del Sur', notes: '' },
    { id: 'q2', projectId: 'p1', category: 'Materiales', description: 'Muebles de cocina a medida', quantity: 1, unit: 'proyecto', unitCost: 18500, date: '2026-04-18', provider: 'Carpintería Maderus', notes: 'Incluye instalación' },
    { id: 'q3', projectId: 'p1', category: 'Mano de obra', description: 'Cuadrilla de acabados (3 semanas)', quantity: 3, unit: 'semana', unitCost: 2800, date: '2026-05-05', provider: 'Cuadrilla J. Ramos', notes: '' },
    { id: 'q4', projectId: 'p1', category: 'Transporte', description: 'Flete de materiales y mobiliario', quantity: 4, unit: 'viaje', unitCost: 250, date: '2026-05-10', provider: 'Transportes Vega', notes: '' },
    { id: 'q5', projectId: 'p1', category: 'Otros', description: 'Permisos y trámites municipales', quantity: 1, unit: 'trámite', unitCost: 1200, date: '2026-03-15', provider: '', notes: '' },
    { id: 'q6', projectId: 'p3', category: 'Materiales', description: 'Muestras de tela y maderas para propuesta', quantity: 1, unit: 'set', unitCost: 6000, date: '2026-06-01', provider: 'Showroom Nordic', notes: '' },
  ];
}

/* ---------------------------------------------------------------------- */
/* Small UI atoms                                                          */
/* ---------------------------------------------------------------------- */

function Dot({ color }) {
  return <span className="inline-block w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: color }} />;
}

function Badge({ label, color }) {
  return (
    <span
      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium tracking-wide"
      style={{ backgroundColor: color + '1A', color: color }}
    >
      <Dot color={color} />
      {label}
    </span>
  );
}

function FieldLabel({ children }) {
  return <label className="block text-[11px] font-semibold uppercase tracking-wider mb-1.5" style={{ color: INK_SOFT }}>{children}</label>;
}

function TextInput(props) {
  return (
    <input
      {...props}
      className="w-full px-3 py-2 rounded-md text-sm outline-none transition-colors"
      style={{ backgroundColor: '#fff', border: `1px solid ${LINE}`, color: INK }}
      onFocus={e => e.target.style.borderColor = BRASS}
      onBlur={e => e.target.style.borderColor = LINE}
    />
  );
}

function Select(props) {
  return (
    <select
      {...props}
      className="w-full px-3 py-2 rounded-md text-sm outline-none transition-colors"
      style={{ backgroundColor: '#fff', border: `1px solid ${LINE}`, color: INK }}
      onFocus={e => e.target.style.borderColor = BRASS}
      onBlur={e => e.target.style.borderColor = LINE}
    >
      {props.children}
    </select>
  );
}

function TextArea(props) {
  return (
    <textarea
      {...props}
      className="w-full px-3 py-2 rounded-md text-sm outline-none transition-colors resize-none"
      style={{ backgroundColor: '#fff', border: `1px solid ${LINE}`, color: INK }}
      onFocus={e => e.target.style.borderColor = BRASS}
      onBlur={e => e.target.style.borderColor = LINE}
    />
  );
}

function Button({ variant = 'primary', className = '', ...props }) {
  const styles = {
    primary: { backgroundColor: INK, color: STONE },
    ghost: { backgroundColor: 'transparent', color: INK_SOFT, border: `1px solid ${LINE}` },
    danger: { backgroundColor: 'transparent', color: '#B5493A', border: '1px solid #B5493A33' },
  };
  return (
    <button
      {...props}
      className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-md text-sm font-medium transition-opacity hover:opacity-80 ${className}`}
      style={styles[variant]}
    />
  );
}

function Modal({ title, onClose, children, wide }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ backgroundColor: '#1A1912B3' }} onClick={onClose}>
      <div
        className={`w-full ${wide ? 'max-w-2xl' : 'max-w-lg'} max-h-[88vh] overflow-y-auto rounded-lg shadow-2xl`}
        style={{ backgroundColor: CARD }}
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 sticky top-0 z-10" style={{ backgroundColor: CARD, borderBottom: `1px solid ${LINE}` }}>
          <h3 className="text-base font-semibold" style={{ color: INK, fontFamily: "'Fraunces', serif" }}>{title}</h3>
          <button onClick={onClose} className="p-1 rounded hover:opacity-60" style={{ color: INK_SOFT }}>
            <X size={18} />
          </button>
        </div>
        <div className="px-6 py-5">{children}</div>
      </div>
    </div>
  );
}

/* Thin dimension-line divider — a nod to floor-plan drafting */
function RuleDivider({ label }) {
  return (
    <div className="flex items-center gap-3 my-5">
      <div className="flex-1 h-px" style={{ backgroundColor: LINE }} />
      {label && <span className="text-[10px] uppercase tracking-widest" style={{ color: INK_SOFT }}>{label}</span>}
      <div className="flex-1 h-px" style={{ backgroundColor: LINE }} />
    </div>
  );
}

/* ---------------------------------------------------------------------- */
/* Client form                                                             */
/* ---------------------------------------------------------------------- */

function ClientForm({ initial, onSave, onClose }) {
  const [form, setForm] = useState(initial || {
    name: '', email: '', phone: '', address: '', status: 'Prospecto', source: 'Referido', notes: ''
  });
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  return (
    <Modal title={initial ? 'Editar cliente' : 'Nuevo cliente'} onClose={onClose}>
      <form onSubmit={e => { e.preventDefault(); if (!form.name.trim()) return; onSave(form); }} className="space-y-4">
        <div>
          <FieldLabel>Nombre completo / razón social</FieldLabel>
          <TextInput required value={form.name} onChange={e => set('name', e.target.value)} placeholder="Ej. Ana Torres Villanueva" />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <FieldLabel>Correo</FieldLabel>
            <TextInput type="email" value={form.email} onChange={e => set('email', e.target.value)} placeholder="correo@ejemplo.com" />
          </div>
          <div>
            <FieldLabel>Teléfono</FieldLabel>
            <TextInput value={form.phone} onChange={e => set('phone', e.target.value)} placeholder="+51 9xx xxx xxx" />
          </div>
        </div>
        <div>
          <FieldLabel>Dirección</FieldLabel>
          <TextInput value={form.address} onChange={e => set('address', e.target.value)} placeholder="Calle, distrito" />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <FieldLabel>Estado</FieldLabel>
            <Select value={form.status} onChange={e => set('status', e.target.value)}>
              {CLIENT_STATUS.map(s => <option key={s} value={s}>{s}</option>)}
            </Select>
          </div>
          <div>
            <FieldLabel>Origen del contacto</FieldLabel>
            <Select value={form.source} onChange={e => set('source', e.target.value)}>
              {SOURCES.map(s => <option key={s} value={s}>{s}</option>)}
            </Select>
          </div>
        </div>
        <div>
          <FieldLabel>Notas</FieldLabel>
          <TextArea rows={3} value={form.notes} onChange={e => set('notes', e.target.value)} placeholder="Preferencias, contexto, seguimiento..." />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" type="button" onClick={onClose}>Cancelar</Button>
          <Button variant="primary" type="submit">Guardar cliente</Button>
        </div>
      </form>
    </Modal>
  );
}

/* ---------------------------------------------------------------------- */
/* Project form                                                            */
/* ---------------------------------------------------------------------- */

function ProjectForm({ initial, clients, defaultClientId, onSave, onClose }) {
  const [form, setForm] = useState(initial || {
    title: '', clientId: defaultClientId || (clients[0] && clients[0].id) || '', type: 'Residencial',
    phase: 'Consulta', priority: 'Media', budget: '', spent: '', startDate: '', endDate: '', address: '', notes: ''
  });
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  return (
    <Modal title={initial ? 'Editar proyecto' : 'Nuevo proyecto'} onClose={onClose} wide>
      <form onSubmit={e => {
        e.preventDefault();
        if (!form.title.trim() || !form.clientId) return;
        onSave({ ...form, budget: Number(form.budget) || 0, spent: Number(form.spent) || 0 });
      }} className="space-y-4">
        <div>
          <FieldLabel>Nombre del proyecto</FieldLabel>
          <TextInput required value={form.title} onChange={e => set('title', e.target.value)} placeholder="Ej. Remodelación de sala y comedor" />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <FieldLabel>Cliente</FieldLabel>
            <Select required value={form.clientId} onChange={e => set('clientId', e.target.value)}>
              <option value="" disabled>Selecciona un cliente</option>
              {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
          </div>
          <div>
            <FieldLabel>Tipo de proyecto</FieldLabel>
            <Select value={form.type} onChange={e => set('type', e.target.value)}>
              {PROJECT_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
            </Select>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <FieldLabel>Fase actual</FieldLabel>
            <Select value={form.phase} onChange={e => set('phase', e.target.value)}>
              {PHASES.map(p => <option key={p} value={p}>{p}</option>)}
            </Select>
          </div>
          <div>
            <FieldLabel>Prioridad</FieldLabel>
            <Select value={form.priority} onChange={e => set('priority', e.target.value)}>
              {PRIORITIES.map(p => <option key={p} value={p}>{p}</option>)}
            </Select>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <FieldLabel>Presupuesto (S/)</FieldLabel>
            <TextInput type="number" min="0" value={form.budget} onChange={e => set('budget', e.target.value)} placeholder="0" />
          </div>
          <div>
            <FieldLabel>Gastado a la fecha (S/)</FieldLabel>
            <TextInput type="number" min="0" value={form.spent} onChange={e => set('spent', e.target.value)} placeholder="0" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <FieldLabel>Fecha de inicio</FieldLabel>
            <TextInput type="date" value={form.startDate} onChange={e => set('startDate', e.target.value)} />
          </div>
          <div>
            <FieldLabel>Fecha de entrega</FieldLabel>
            <TextInput type="date" value={form.endDate} onChange={e => set('endDate', e.target.value)} />
          </div>
        </div>
        <div>
          <FieldLabel>Dirección del proyecto</FieldLabel>
          <TextInput value={form.address} onChange={e => set('address', e.target.value)} placeholder="Ubicación de la obra" />
        </div>
        <div>
          <FieldLabel>Notas</FieldLabel>
          <TextArea rows={3} value={form.notes} onChange={e => set('notes', e.target.value)} placeholder="Estado, pendientes, decisiones tomadas..." />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" type="button" onClick={onClose}>Cancelar</Button>
          <Button variant="primary" type="submit">Guardar proyecto</Button>
        </div>
      </form>
    </Modal>
  );
}

/* ---------------------------------------------------------------------- */
/* Project card (kanban)                                                   */
/* ---------------------------------------------------------------------- */

function ProjectCard({ project, client, quoteItems = [], onClick }) {
  const d = daysUntil(project.endDate);
  const overdue = d !== null && d < 0 && project.phase !== 'Completado';
  const soon = d !== null && d >= 0 && d <= 14 && project.phase !== 'Completado';
  const spent = projectSpent(project, quoteItems);
  const pct = project.budget ? Math.min(100, Math.round((spent / project.budget) * 100)) : 0;

  return (
    <button
      onClick={onClick}
      className="w-full text-left rounded-md overflow-hidden hover:-translate-y-0.5 transition-transform shadow-sm hover:shadow-md"
      style={{ backgroundColor: CARD, border: `1px solid ${LINE}` }}
    >
      <div className="flex">
        <div className="w-1.5 shrink-0" style={{ backgroundColor: PHASE_COLORS[project.phase] }} />
        <div className="flex-1 px-3.5 py-3">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[10px] font-mono tracking-wide" style={{ color: INK_SOFT }}>{project.code}</span>
            <Badge label={project.priority} color={PRIORITY_COLORS[project.priority]} />
          </div>
          <div className="text-sm font-semibold leading-snug mb-1" style={{ color: INK, fontFamily: "'Fraunces', serif" }}>
            {project.title}
          </div>
          <div className="text-xs mb-2.5 truncate" style={{ color: INK_SOFT }}>{client ? client.name : 'Sin cliente'}</div>

          <div className="h-1 rounded-full overflow-hidden mb-2" style={{ backgroundColor: LINE }}>
            <div className="h-full rounded-full" style={{ width: pct + '%', backgroundColor: spent > project.budget ? '#B5493A' : BRASS }} />
          </div>
          <div className="flex items-center justify-between text-[11px]" style={{ color: INK_SOFT }}>
            <span>{fmtCurrency(spent)} / {fmtCurrency(project.budget)}</span>
            <span className={`flex items-center gap-1 ${overdue ? 'font-semibold' : ''}`} style={{ color: overdue ? '#B5493A' : soon ? '#C99A3B' : INK_SOFT }}>
              {(overdue || soon) && <AlertTriangle size={11} />}
              {fmtDate(project.endDate)}
            </span>
          </div>
        </div>
      </div>
    </button>
  );
}

/* ---------------------------------------------------------------------- */
/* Client detail drawer                                                    */
/* ---------------------------------------------------------------------- */

function ClientDrawer({ client, projects, quoteItems, onClose, onEdit, onDelete, onAddProject, onOpenProject }) {
  const clientProjects = projects.filter(p => p.clientId === client.id);
  const totalValue = clientProjects.reduce((s, p) => s + (p.budget || 0), 0);

  return (
    <div className="fixed inset-0 z-40 flex justify-end">
      <div className="absolute inset-0" style={{ backgroundColor: '#1A1912B3' }} onClick={onClose} />
      <div className="relative w-full max-w-md h-full overflow-y-auto shadow-2xl" style={{ backgroundColor: CARD }}>
        <div className="sticky top-0 z-10 px-6 py-4 flex items-center justify-between" style={{ backgroundColor: CARD, borderBottom: `1px solid ${LINE}` }}>
          <button onClick={onClose} className="flex items-center gap-1.5 text-sm hover:opacity-70" style={{ color: INK_SOFT }}>
            <ArrowLeft size={16} /> Cerrar
          </button>
          <div className="flex gap-2">
            <button onClick={() => onEdit(client)} className="p-1.5 rounded hover:opacity-60" style={{ color: INK_SOFT }}><Pencil size={16} /></button>
            <button onClick={() => onDelete(client.id)} className="p-1.5 rounded hover:opacity-60" style={{ color: '#B5493A' }}><Trash2 size={16} /></button>
          </div>
        </div>

        <div className="px-6 py-6">
          <div className="flex items-center gap-4 mb-4">
            <div
              className="w-14 h-14 rounded-full flex items-center justify-center text-lg font-semibold shrink-0"
              style={{ backgroundColor: INK, color: STONE, fontFamily: "'Fraunces', serif" }}
            >
              {initials(client.name)}
            </div>
            <div>
              <div className="text-lg font-semibold" style={{ color: INK, fontFamily: "'Fraunces', serif" }}>{client.name}</div>
              <Badge label={client.status} color={STATUS_COLORS[client.status]} />
            </div>
          </div>

          <div className="space-y-2.5 text-sm mb-5" style={{ color: INK_SOFT }}>
            {client.email && <div className="flex items-center gap-2.5"><Mail size={14} /> {client.email}</div>}
            {client.phone && <div className="flex items-center gap-2.5"><Phone size={14} /> {client.phone}</div>}
            {client.address && <div className="flex items-center gap-2.5"><MapPin size={14} /> {client.address}</div>}
            <div className="flex items-center gap-2.5"><Calendar size={14} /> Cliente desde {fmtDate(client.createdAt)}</div>
          </div>

          <RuleDivider label="Cartera" />
          <div className="grid grid-cols-2 gap-3 mb-5">
            <div className="rounded-md px-3.5 py-3" style={{ backgroundColor: STONE }}>
              <div className="text-[11px] uppercase tracking-wide mb-1" style={{ color: INK_SOFT }}>Proyectos</div>
              <div className="text-xl font-semibold" style={{ color: INK, fontFamily: "'Fraunces', serif" }}>{clientProjects.length}</div>
            </div>
            <div className="rounded-md px-3.5 py-3" style={{ backgroundColor: STONE }}>
              <div className="text-[11px] uppercase tracking-wide mb-1" style={{ color: INK_SOFT }}>Valor total</div>
              <div className="text-xl font-semibold" style={{ color: INK, fontFamily: "'Fraunces', serif" }}>{fmtCurrency(totalValue)}</div>
            </div>
          </div>

          {client.notes && (
            <>
              <RuleDivider label="Notas" />
              <p className="text-sm leading-relaxed mb-5" style={{ color: INK_SOFT }}>{client.notes}</p>
            </>
          )}

          <RuleDivider label="Proyectos vinculados" />
          <div className="space-y-2.5 mb-4">
            {clientProjects.length === 0 && (
              <p className="text-sm italic" style={{ color: INK_SOFT }}>Aún no hay proyectos para este cliente.</p>
            )}
            {clientProjects.map(p => (
              <ProjectCard key={p.id} project={p} client={client} quoteItems={quoteItems} onClick={() => onOpenProject(p)} />
            ))}
          </div>
          <Button variant="ghost" className="w-full" onClick={() => onAddProject(client.id)}>
            <Plus size={15} /> Añadir proyecto para {client.name.split(' ')[0]}
          </Button>
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------------- */
/* Dashboard                                                               */
/* ---------------------------------------------------------------------- */

function KpiCard({ icon: Icon, label, value, accent }) {
  return (
    <div className="rounded-lg px-5 py-4" style={{ backgroundColor: CARD, border: `1px solid ${LINE}` }}>
      <div className="flex items-center justify-between mb-3">
        <div className="w-8 h-8 rounded-md flex items-center justify-center" style={{ backgroundColor: (accent || BRASS) + '1A' }}>
          <Icon size={16} style={{ color: accent || BRASS }} />
        </div>
      </div>
      <div className="text-2xl font-semibold mb-0.5" style={{ color: INK, fontFamily: "'Fraunces', serif" }}>{value}</div>
      <div className="text-xs" style={{ color: INK_SOFT }}>{label}</div>
    </div>
  );
}

function Dashboard({ clients, projects, onOpenProject, onOpenClient }) {
  const activeClients = clients.filter(c => c.status === 'Activo').length;
  const inProgress = projects.filter(p => p.phase !== 'Completado');
  const portfolioValue = inProgress.reduce((s, p) => s + (p.budget || 0), 0);
  const upcoming = inProgress
    .filter(p => p.endDate)
    .map(p => ({ ...p, d: daysUntil(p.endDate) }))
    .filter(p => p.d <= 30)
    .sort((a, b) => a.d - b.d)
    .slice(0, 5);
  const recentClients = [...clients].sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || '')).slice(0, 4);
  const maxPhaseCount = Math.max(1, ...PHASES.map(ph => projects.filter(p => p.phase === ph).length));

  return (
    <div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <KpiCard icon={Users} label="Clientes activos" value={activeClients} />
        <KpiCard icon={FolderKanban} label="Proyectos en curso" value={inProgress.length} accent="#5B7B6B" />
        <KpiCard icon={Banknote} label="Valor de cartera activa" value={fmtCurrency(portfolioValue)} accent="#C99A3B" />
        <KpiCard icon={AlertTriangle} label="Entregas en 30 días" value={upcoming.length} accent="#B5493A" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <div className="lg:col-span-3 rounded-lg p-5" style={{ backgroundColor: CARD, border: `1px solid ${LINE}` }}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold" style={{ color: INK, fontFamily: "'Fraunces', serif" }}>Distribución por fase</h3>
            <Ruler size={15} style={{ color: INK_SOFT }} />
          </div>
          <div className="space-y-3">
            {PHASES.map(ph => {
              const count = projects.filter(p => p.phase === ph).length;
              return (
                <div key={ph} className="flex items-center gap-3">
                  <span className="w-24 text-xs shrink-0" style={{ color: INK_SOFT }}>{ph}</span>
                  <div className="flex-1 h-2.5 rounded-full overflow-hidden" style={{ backgroundColor: STONE }}>
                    <div className="h-full rounded-full transition-all" style={{ width: `${(count / maxPhaseCount) * 100}%`, backgroundColor: PHASE_COLORS[ph] }} />
                  </div>
                  <span className="w-5 text-xs text-right font-medium" style={{ color: INK }}>{count}</span>
                </div>
              );
            })}
          </div>

          <RuleDivider label="Próximas entregas" />
          <div className="space-y-2">
            {upcoming.length === 0 && <p className="text-sm italic" style={{ color: INK_SOFT }}>No hay entregas próximas en los próximos 30 días.</p>}
            {upcoming.map(p => (
              <button key={p.id} onClick={() => onOpenProject(p)} className="w-full flex items-center justify-between px-3 py-2.5 rounded-md hover:opacity-80 text-left" style={{ backgroundColor: STONE }}>
                <div className="flex items-center gap-2.5 min-w-0">
                  <Dot color={PHASE_COLORS[p.phase]} />
                  <span className="text-sm font-medium truncate" style={{ color: INK }}>{p.title}</span>
                </div>
                <span className="text-xs shrink-0 ml-2 font-medium" style={{ color: p.d < 0 ? '#B5493A' : p.d <= 7 ? '#C99A3B' : INK_SOFT }}>
                  {p.d < 0 ? `${Math.abs(p.d)} d vencido` : p.d === 0 ? 'Hoy' : `en ${p.d} d`}
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-2 rounded-lg p-5" style={{ backgroundColor: CARD, border: `1px solid ${LINE}` }}>
          <h3 className="text-sm font-semibold mb-4" style={{ color: INK, fontFamily: "'Fraunces', serif" }}>Clientes recientes</h3>
          <div className="space-y-2.5">
            {recentClients.map(c => (
              <button key={c.id} onClick={() => onOpenClient(c)} className="w-full flex items-center gap-3 px-2.5 py-2 rounded-md hover:opacity-80 text-left" style={{ backgroundColor: STONE }}>
                <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold shrink-0" style={{ backgroundColor: INK, color: STONE, fontFamily: "'Fraunces', serif" }}>
                  {initials(c.name)}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium truncate" style={{ color: INK }}>{c.name}</div>
                  <div className="text-[11px]" style={{ color: INK_SOFT }}>{fmtDate(c.createdAt)}</div>
                </div>
                <Badge label={c.status} color={STATUS_COLORS[c.status]} />
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------------- */
/* Clients view                                                            */
/* ---------------------------------------------------------------------- */

function ClientsView({ clients, projects, onOpenClient, onNewClient }) {
  const [query, setQuery] = useState('');
  const filtered = clients.filter(c =>
    c.name.toLowerCase().includes(query.toLowerCase()) ||
    (c.email || '').toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div>
      <div className="flex flex-col sm:flex-row gap-3 sm:items-center justify-between mb-6">
        <div className="relative w-full sm:w-72">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: INK_SOFT }} />
          <input
            value={query} onChange={e => setQuery(e.target.value)}
            placeholder="Buscar cliente por nombre o correo..."
            className="w-full pl-9 pr-3 py-2 rounded-md text-sm outline-none"
            style={{ backgroundColor: CARD, border: `1px solid ${LINE}`, color: INK }}
          />
        </div>
        <Button variant="primary" onClick={onNewClient}><Plus size={15} /> Nuevo cliente</Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map(c => {
          const clientProjects = projects.filter(p => p.clientId === c.id);
          const value = clientProjects.reduce((s, p) => s + (p.budget || 0), 0);
          return (
            <button key={c.id} onClick={() => onOpenClient(c)} className="text-left rounded-lg p-4 hover:-translate-y-0.5 transition-transform shadow-sm hover:shadow-md" style={{ backgroundColor: CARD, border: `1px solid ${LINE}` }}>
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-semibold shrink-0" style={{ backgroundColor: INK, color: STONE, fontFamily: "'Fraunces', serif" }}>
                    {initials(c.name)}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold truncate" style={{ color: INK }}>{c.name}</div>
                    <div className="text-[11px] truncate" style={{ color: INK_SOFT }}>{c.email || 'Sin correo'}</div>
                  </div>
                </div>
                <ChevronRight size={16} style={{ color: INK_SOFT }} className="shrink-0" />
              </div>
              <div className="flex items-center justify-between">
                <Badge label={c.status} color={STATUS_COLORS[c.status]} />
                <span className="text-xs" style={{ color: INK_SOFT }}>{clientProjects.length} proy. · {fmtCurrency(value)}</span>
              </div>
            </button>
          );
        })}
        {filtered.length === 0 && (
          <div className="col-span-full text-center py-16 rounded-lg" style={{ backgroundColor: CARD, border: `1px dashed ${LINE}` }}>
            <p className="text-sm" style={{ color: INK_SOFT }}>No se encontraron clientes con ese criterio.</p>
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------------- */
/* Projects view (kanban)                                                  */
/* ---------------------------------------------------------------------- */

function ProjectsView({ projects, clients, quoteItems, onOpenProject, onNewProject }) {
  const [query, setQuery] = useState('');
  const [clientFilter, setClientFilter] = useState('');
  const clientById = useMemo(() => Object.fromEntries(clients.map(c => [c.id, c])), [clients]);

  const filtered = projects.filter(p => {
    const c = clientById[p.clientId];
    const matchesQuery = p.title.toLowerCase().includes(query.toLowerCase()) ||
      p.code.toLowerCase().includes(query.toLowerCase()) ||
      (c && c.name.toLowerCase().includes(query.toLowerCase()));
    const matchesClient = !clientFilter || p.clientId === clientFilter;
    return matchesQuery && matchesClient;
  });

  return (
    <div>
      <div className="flex flex-col sm:flex-row gap-3 sm:items-center justify-between mb-6">
        <div className="flex flex-col sm:flex-row gap-3 flex-1">
          <div className="relative w-full sm:w-64">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: INK_SOFT }} />
            <input
              value={query} onChange={e => setQuery(e.target.value)}
              placeholder="Buscar proyecto, código o cliente..."
              className="w-full pl-9 pr-3 py-2 rounded-md text-sm outline-none"
              style={{ backgroundColor: CARD, border: `1px solid ${LINE}`, color: INK }}
            />
          </div>
          <div className="relative w-full sm:w-52">
            <Filter size={14} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: INK_SOFT }} />
            <select
              value={clientFilter} onChange={e => setClientFilter(e.target.value)}
              className="w-full pl-9 pr-3 py-2 rounded-md text-sm outline-none appearance-none"
              style={{ backgroundColor: CARD, border: `1px solid ${LINE}`, color: INK }}
            >
              <option value="">Todos los clientes</option>
              {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
        </div>
        <Button variant="primary" onClick={onNewProject}><Plus size={15} /> Nuevo proyecto</Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-5 gap-4 items-start">
        {PHASES.map(phase => {
          const items = filtered.filter(p => p.phase === phase);
          return (
            <div key={phase} className="rounded-lg" style={{ backgroundColor: '#00000005' }}>
              <div className="flex items-center gap-2 px-1 py-2 mb-2">
                <Dot color={PHASE_COLORS[phase]} />
                <span className="text-xs font-semibold uppercase tracking-wide" style={{ color: INK }}>{phase}</span>
                <span className="text-[11px] ml-auto" style={{ color: INK_SOFT }}>{items.length}</span>
              </div>
              <div className="space-y-2.5 min-h-[60px]">
                {items.map(p => (
                  <ProjectCard key={p.id} project={p} client={clientById[p.clientId]} quoteItems={quoteItems} onClick={() => onOpenProject(p)} />
                ))}
                {items.length === 0 && (
                  <div className="rounded-md py-6 text-center" style={{ border: `1px dashed ${LINE}` }}>
                    <span className="text-[11px]" style={{ color: INK_SOFT }}>Sin proyectos</span>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------------- */
/* Quote item form (gasto: material, mano de obra, transporte, otros)      */
/* ---------------------------------------------------------------------- */

function QuoteItemForm({ initial, projects, defaultProjectId, onSave, onClose }) {
  const [form, setForm] = useState(initial || {
    projectId: defaultProjectId || (projects[0] && projects[0].id) || '',
    category: 'Materiales', description: '', quantity: 1, unit: '', unitCost: '',
    date: new Date().toISOString().slice(0, 10), provider: '', notes: ''
  });
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const total = (Number(form.quantity) || 0) * (Number(form.unitCost) || 0);

  return (
    <Modal title={initial ? 'Editar gasto' : 'Registrar gasto'} onClose={onClose}>
      <form onSubmit={e => {
        e.preventDefault();
        if (!form.description.trim() || !form.projectId) return;
        onSave({ ...form, quantity: Number(form.quantity) || 0, unitCost: Number(form.unitCost) || 0 });
      }} className="space-y-4">
        {!defaultProjectId && !initial && (
          <div>
            <FieldLabel>Proyecto</FieldLabel>
            <Select required value={form.projectId} onChange={e => set('projectId', e.target.value)}>
              <option value="" disabled>Selecciona un proyecto</option>
              {projects.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}
            </Select>
          </div>
        )}
        <div>
          <FieldLabel>Categoría</FieldLabel>
          <div className="grid grid-cols-4 gap-2">
            {QUOTE_CATEGORIES.map(cat => {
              const Icon = QUOTE_CATEGORY_ICONS[cat];
              const active = form.category === cat;
              return (
                <button
                  type="button" key={cat} onClick={() => set('category', cat)}
                  className="flex flex-col items-center gap-1.5 py-2.5 rounded-md text-[11px] font-medium transition-colors"
                  style={{
                    backgroundColor: active ? QUOTE_CATEGORY_COLORS[cat] + '1A' : '#fff',
                    color: active ? QUOTE_CATEGORY_COLORS[cat] : INK_SOFT,
                    border: `1px solid ${active ? QUOTE_CATEGORY_COLORS[cat] : LINE}`,
                  }}
                >
                  <Icon size={16} /> {cat}
                </button>
              );
            })}
          </div>
        </div>
        <div>
          <FieldLabel>Descripción</FieldLabel>
          <TextInput required value={form.description} onChange={e => set('description', e.target.value)} placeholder="Ej. Porcelanato para cocina" />
        </div>
        <div className="grid grid-cols-3 gap-4">
          <div>
            <FieldLabel>Cantidad</FieldLabel>
            <TextInput type="number" min="0" step="any" value={form.quantity} onChange={e => set('quantity', e.target.value)} />
          </div>
          <div>
            <FieldLabel>Unidad</FieldLabel>
            <TextInput value={form.unit} onChange={e => set('unit', e.target.value)} placeholder="m², und, h..." />
          </div>
          <div>
            <FieldLabel>Costo unitario (S/)</FieldLabel>
            <TextInput type="number" min="0" value={form.unitCost} onChange={e => set('unitCost', e.target.value)} placeholder="0" />
          </div>
        </div>
        <div className="flex items-center justify-between px-3.5 py-2.5 rounded-md" style={{ backgroundColor: STONE }}>
          <span className="text-xs" style={{ color: INK_SOFT }}>Total del ítem</span>
          <span className="text-sm font-semibold" style={{ color: INK, fontFamily: "'Fraunces', serif" }}>{fmtCurrency(total)}</span>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <FieldLabel>Fecha</FieldLabel>
            <TextInput type="date" value={form.date} onChange={e => set('date', e.target.value)} />
          </div>
          <div>
            <FieldLabel>Proveedor (opcional)</FieldLabel>
            <TextInput value={form.provider} onChange={e => set('provider', e.target.value)} placeholder="Nombre del proveedor" />
          </div>
        </div>
        <div>
          <FieldLabel>Notas</FieldLabel>
          <TextArea rows={2} value={form.notes} onChange={e => set('notes', e.target.value)} placeholder="Detalles adicionales..." />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" type="button" onClick={onClose}>Cancelar</Button>
          <Button variant="primary" type="submit">Guardar gasto</Button>
        </div>
      </form>
    </Modal>
  );
}

/* ---------------------------------------------------------------------- */
/* Quote drawer — desglose de cotización de un proyecto                    */
/* ---------------------------------------------------------------------- */

function QuoteDrawer({ project, client, quoteItems, onClose, onAddItem, onEditItem, onDeleteItem }) {
  const items = quoteItems.filter(i => i.projectId === project.id);
  const total = items.reduce((s, i) => s + i.quantity * i.unitCost, 0);
  const overBudget = project.budget > 0 && total > project.budget;
  const pct = project.budget ? Math.min(100, Math.round((total / project.budget) * 100)) : 0;

  return (
    <div className="fixed inset-0 z-40 flex justify-end">
      <div className="absolute inset-0" style={{ backgroundColor: '#1A1912B3' }} onClick={onClose} />
      <div className="relative w-full max-w-xl h-full overflow-y-auto shadow-2xl" style={{ backgroundColor: CARD }}>
        <div className="sticky top-0 z-10 px-6 py-4 flex items-center justify-between" style={{ backgroundColor: CARD, borderBottom: `1px solid ${LINE}` }}>
          <button onClick={onClose} className="flex items-center gap-1.5 text-sm hover:opacity-70" style={{ color: INK_SOFT }}>
            <ArrowLeft size={16} /> Cerrar
          </button>
          <Button variant="primary" onClick={() => onAddItem(project.id)}><Plus size={15} /> Registrar gasto</Button>
        </div>

        <div className="px-6 py-6">
          <div className="text-[11px] font-mono tracking-wide mb-1" style={{ color: INK_SOFT }}>{project.code}</div>
          <div className="text-lg font-semibold mb-1" style={{ color: INK, fontFamily: "'Fraunces', serif" }}>{project.title}</div>
          <div className="text-sm mb-5" style={{ color: INK_SOFT }}>{client ? client.name : 'Sin cliente'}</div>

          <div className="grid grid-cols-3 gap-3 mb-2">
            <div className="rounded-md px-3.5 py-3" style={{ backgroundColor: STONE }}>
              <div className="text-[11px] uppercase tracking-wide mb-1" style={{ color: INK_SOFT }}>Presupuestado</div>
              <div className="text-lg font-semibold" style={{ color: INK, fontFamily: "'Fraunces', serif" }}>{fmtCurrency(project.budget)}</div>
            </div>
            <div className="rounded-md px-3.5 py-3" style={{ backgroundColor: STONE }}>
              <div className="text-[11px] uppercase tracking-wide mb-1" style={{ color: INK_SOFT }}>Cotizado</div>
              <div className="text-lg font-semibold" style={{ color: overBudget ? '#B5493A' : INK, fontFamily: "'Fraunces', serif" }}>{fmtCurrency(total)}</div>
            </div>
            <div className="rounded-md px-3.5 py-3" style={{ backgroundColor: STONE }}>
              <div className="text-[11px] uppercase tracking-wide mb-1" style={{ color: INK_SOFT }}>Diferencia</div>
              <div className="text-lg font-semibold" style={{ color: overBudget ? '#B5493A' : '#5B7B6B', fontFamily: "'Fraunces', serif" }}>
                {overBudget ? '−' : '+'}{fmtCurrency(Math.abs(project.budget - total))}
              </div>
            </div>
          </div>
          <div className="h-2 rounded-full overflow-hidden mb-6" style={{ backgroundColor: STONE }}>
            <div className="h-full rounded-full" style={{ width: pct + '%', backgroundColor: overBudget ? '#B5493A' : BRASS }} />
          </div>

          {overBudget && (
            <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-md mb-6 text-xs font-medium" style={{ backgroundColor: '#B5493A1A', color: '#B5493A' }}>
              <AlertTriangle size={14} /> Este proyecto superó el presupuesto asignado.
            </div>
          )}

          {QUOTE_CATEGORIES.map(cat => {
            const catItems = items.filter(i => i.category === cat);
            const subtotal = catItems.reduce((s, i) => s + i.quantity * i.unitCost, 0);
            const Icon = QUOTE_CATEGORY_ICONS[cat];
            return (
              <div key={cat} className="mb-6">
                <div className="flex items-center justify-between mb-2.5">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded flex items-center justify-center" style={{ backgroundColor: QUOTE_CATEGORY_COLORS[cat] + '1A' }}>
                      <Icon size={13} style={{ color: QUOTE_CATEGORY_COLORS[cat] }} />
                    </div>
                    <span className="text-sm font-semibold" style={{ color: INK, fontFamily: "'Fraunces', serif" }}>{cat}</span>
                  </div>
                  <span className="text-sm font-medium" style={{ color: INK_SOFT }}>{fmtCurrency(subtotal)}</span>
                </div>
                <div className="space-y-2">
                  {catItems.length === 0 && (
                    <div className="rounded-md py-4 text-center" style={{ border: `1px dashed ${LINE}` }}>
                      <span className="text-[11px]" style={{ color: INK_SOFT }}>Sin gastos registrados</span>
                    </div>
                  )}
                  {catItems.map(item => (
                    <div key={item.id} className="flex items-start justify-between gap-3 px-3.5 py-3 rounded-md" style={{ backgroundColor: CARD, border: `1px solid ${LINE}` }}>
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-medium truncate" style={{ color: INK }}>{item.description}</div>
                        <div className="text-[11px] mt-0.5" style={{ color: INK_SOFT }}>
                          {item.quantity} {item.unit || 'und'} × {fmtCurrency(item.unitCost)}
                          {item.provider && ` · ${item.provider}`} · {fmtDate(item.date)}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-sm font-semibold" style={{ color: INK, fontFamily: "'Fraunces', serif" }}>{fmtCurrency(item.quantity * item.unitCost)}</span>
                        <button onClick={() => onEditItem(item)} className="p-1 rounded hover:opacity-60" style={{ color: INK_SOFT }}><Pencil size={13} /></button>
                        <button onClick={() => onDeleteItem(item.id)} className="p-1 rounded hover:opacity-60" style={{ color: '#B5493A' }}><Trash2 size={13} /></button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------------- */
/* Quotes view — resumen de gastos de todos los proyectos                  */
/* ---------------------------------------------------------------------- */

function QuotesView({ projects, clients, quoteItems, onOpenQuote }) {
  const [query, setQuery] = useState('');
  const clientById = useMemo(() => Object.fromEntries(clients.map(c => [c.id, c])), [clients]);

  const categoryTotals = QUOTE_CATEGORIES.map(cat => ({
    cat,
    total: quoteItems.filter(i => i.category === cat).reduce((s, i) => s + i.quantity * i.unitCost, 0),
  }));

  const filtered = projects.filter(p => {
    const c = clientById[p.clientId];
    return p.title.toLowerCase().includes(query.toLowerCase()) ||
      p.code.toLowerCase().includes(query.toLowerCase()) ||
      (c && c.name.toLowerCase().includes(query.toLowerCase()));
  });

  return (
    <div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        {categoryTotals.map(({ cat, total }) => {
          const Icon = QUOTE_CATEGORY_ICONS[cat];
          return (
            <div key={cat} className="rounded-lg px-5 py-4" style={{ backgroundColor: CARD, border: `1px solid ${LINE}` }}>
              <div className="w-8 h-8 rounded-md flex items-center justify-center mb-3" style={{ backgroundColor: QUOTE_CATEGORY_COLORS[cat] + '1A' }}>
                <Icon size={16} style={{ color: QUOTE_CATEGORY_COLORS[cat] }} />
              </div>
              <div className="text-xl font-semibold mb-0.5" style={{ color: INK, fontFamily: "'Fraunces', serif" }}>{fmtCurrency(total)}</div>
              <div className="text-xs" style={{ color: INK_SOFT }}>{cat}</div>
            </div>
          );
        })}
      </div>

      <div className="relative w-full sm:w-72 mb-5">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: INK_SOFT }} />
        <input
          value={query} onChange={e => setQuery(e.target.value)}
          placeholder="Buscar proyecto, código o cliente..."
          className="w-full pl-9 pr-3 py-2 rounded-md text-sm outline-none"
          style={{ backgroundColor: CARD, border: `1px solid ${LINE}`, color: INK }}
        />
      </div>

      <div className="rounded-lg overflow-hidden" style={{ backgroundColor: CARD, border: `1px solid ${LINE}` }}>
        {filtered.map((p, idx) => {
          const items = quoteItems.filter(i => i.projectId === p.id);
          const total = items.reduce((s, i) => s + i.quantity * i.unitCost, 0);
          const over = p.budget > 0 && total > p.budget;
          const pct = p.budget ? Math.min(100, Math.round((total / p.budget) * 100)) : 0;
          const c = clientById[p.clientId];
          return (
            <button
              key={p.id} onClick={() => onOpenQuote(p)}
              className="w-full text-left px-5 py-4 hover:bg-black/[0.02] transition-colors"
              style={{ borderTop: idx === 0 ? 'none' : `1px solid ${LINE}` }}
            >
              <div className="flex items-center justify-between gap-4 mb-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono" style={{ color: INK_SOFT }}>{p.code}</span>
                    <Badge label={p.phase} color={PHASE_COLORS[p.phase]} />
                  </div>
                  <div className="text-sm font-semibold mt-1 truncate" style={{ color: INK, fontFamily: "'Fraunces', serif" }}>{p.title}</div>
                  <div className="text-xs truncate" style={{ color: INK_SOFT }}>{c ? c.name : 'Sin cliente'} · {items.length} ítem{items.length !== 1 ? 's' : ''}</div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-sm font-semibold" style={{ color: over ? '#B5493A' : INK, fontFamily: "'Fraunces', serif" }}>{fmtCurrency(total)}</div>
                  <div className="text-[11px]" style={{ color: INK_SOFT }}>de {fmtCurrency(p.budget)}</div>
                </div>
              </div>
              <div className="h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: STONE }}>
                <div className="h-full rounded-full" style={{ width: pct + '%', backgroundColor: over ? '#B5493A' : BRASS }} />
              </div>
            </button>
          );
        })}
        {filtered.length === 0 && (
          <div className="text-center py-16">
            <p className="text-sm" style={{ color: INK_SOFT }}>No se encontraron proyectos con ese criterio.</p>
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------------- */
/* Project detail modal                                                    */
/* ---------------------------------------------------------------------- */

function ProjectDetail({ project, client, quoteItems, onClose, onEdit, onDelete, onOpenQuote }) {
  const spent = projectSpent(project, quoteItems);
  const pct = project.budget ? Math.min(100, Math.round((spent / project.budget) * 100)) : 0;
  const itemCount = quoteItems.filter(i => i.projectId === project.id).length;
  return (
    <Modal title={project.title} onClose={onClose} wide>
      <div className="flex items-center gap-2 mb-4">
        <span className="text-xs font-mono" style={{ color: INK_SOFT }}>{project.code}</span>
        <Badge label={project.phase} color={PHASE_COLORS[project.phase]} />
        <Badge label={project.priority} color={PRIORITY_COLORS[project.priority]} />
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
        <div className="rounded-md px-3 py-2.5" style={{ backgroundColor: STONE }}>
          <div className="text-[10px] uppercase tracking-wide mb-0.5" style={{ color: INK_SOFT }}>Cliente</div>
          <div className="text-sm font-medium truncate" style={{ color: INK }}>{client ? client.name : '—'}</div>
        </div>
        <div className="rounded-md px-3 py-2.5" style={{ backgroundColor: STONE }}>
          <div className="text-[10px] uppercase tracking-wide mb-0.5" style={{ color: INK_SOFT }}>Tipo</div>
          <div className="text-sm font-medium" style={{ color: INK }}>{project.type}</div>
        </div>
        <div className="rounded-md px-3 py-2.5" style={{ backgroundColor: STONE }}>
          <div className="text-[10px] uppercase tracking-wide mb-0.5" style={{ color: INK_SOFT }}>Inicio</div>
          <div className="text-sm font-medium" style={{ color: INK }}>{fmtDate(project.startDate)}</div>
        </div>
        <div className="rounded-md px-3 py-2.5" style={{ backgroundColor: STONE }}>
          <div className="text-[10px] uppercase tracking-wide mb-0.5" style={{ color: INK_SOFT }}>Entrega</div>
          <div className="text-sm font-medium" style={{ color: INK }}>{fmtDate(project.endDate)}</div>
        </div>
      </div>

      <div className="mb-5">
        <div className="flex justify-between text-xs mb-1.5" style={{ color: INK_SOFT }}>
          <span>Presupuesto ejecutado</span>
          <span className="font-medium" style={{ color: spent > project.budget ? '#B5493A' : INK }}>{fmtCurrency(spent)} / {fmtCurrency(project.budget)} ({pct}%)</span>
        </div>
        <div className="h-2 rounded-full overflow-hidden" style={{ backgroundColor: STONE }}>
          <div className="h-full rounded-full" style={{ width: pct + '%', backgroundColor: spent > project.budget ? '#B5493A' : BRASS }} />
        </div>
      </div>

      <button
        onClick={() => onOpenQuote(project)}
        className="w-full flex items-center justify-between px-3.5 py-3 rounded-md mb-5 hover:opacity-80"
        style={{ backgroundColor: STONE }}
      >
        <span className="flex items-center gap-2 text-sm font-medium" style={{ color: INK }}>
          <Receipt size={15} /> Ver desglose de cotización
        </span>
        <span className="flex items-center gap-1 text-xs" style={{ color: INK_SOFT }}>
          {itemCount} ítem{itemCount !== 1 ? 's' : ''} <ChevronRight size={14} />
        </span>
      </button>

      {project.address && (
        <div className="flex items-center gap-2 text-sm mb-5" style={{ color: INK_SOFT }}>
          <MapPin size={14} /> {project.address}
        </div>
      )}

      {project.notes && (
        <>
          <RuleDivider label="Notas" />
          <p className="text-sm leading-relaxed mb-5" style={{ color: INK_SOFT }}>{project.notes}</p>
        </>
      )}

      <div className="flex justify-end gap-2 pt-1">
        <Button variant="danger" onClick={() => onDelete(project.id)}><Trash2 size={14} /> Eliminar</Button>
        <Button variant="ghost" onClick={onClose}>Cerrar</Button>
        <Button variant="primary" onClick={() => onEdit(project)}><Pencil size={14} /> Editar</Button>
      </div>
    </Modal>
  );
}

/* ---------------------------------------------------------------------- */
/* App                                                                      */
/* ---------------------------------------------------------------------- */

export default function App() {
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [clients, setClients] = useState([]);
  const [projects, setProjects] = useState([]);
  const [quoteItems, setQuoteItems] = useState([]);
  const [tab, setTab] = useState('dashboard');

  const [viewingClient, setViewingClient] = useState(null);
  const [viewingProject, setViewingProject] = useState(null);
  const [viewingQuoteProject, setViewingQuoteProject] = useState(null);
  const [clientModal, setClientModal] = useState(null); // {mode:'add'|'edit', data}
  const [projectModal, setProjectModal] = useState(null); // {mode:'add'|'edit', data, defaultClientId}
  const [itemModal, setItemModal] = useState(null); // {mode:'add'|'edit', data, defaultProjectId}

  async function reload() {
    const { clients: c, projects: p, quoteItems: q } = await fetchAllData();
    setClients(c);
    setProjects(p);
    setQuoteItems(q);
  }

  useEffect(() => {
    (async () => {
      try {
        await reload();
      } catch (err) {
        console.error('Error cargando datos de Supabase', err);
        setLoadError(true);
      } finally {
        setLoading(false);
      }
    })();

    const unsubscribe = subscribeToChanges(() => {
      reload().catch(err => console.error('Error sincronizando datos', err));
    });
    return unsubscribe;
  }, []);

  const clientById = useMemo(() => Object.fromEntries(clients.map(c => [c.id, c])), [clients]);

  async function saveClient(data) {
    try {
      if (clientModal.mode === 'edit') {
        setClients(cs => cs.map(c => c.id === data.id ? { ...c, ...data } : c));
        if (viewingClient && viewingClient.id === data.id) setViewingClient(v => ({ ...v, ...data }));
        await updateClientRow(data);
      } else {
        const newClient = { ...data, id: uid(), createdAt: new Date().toISOString().slice(0, 10) };
        setClients(cs => [newClient, ...cs]);
        await insertClient(newClient);
      }
      setClientModal(null);
    } catch (err) {
      console.error(err);
      alert('No se pudo guardar el cliente. Revisa tu conexión con la base de datos.');
    }
  }
  async function deleteClient(id) {
    if (!confirm('¿Eliminar este cliente y desvincular sus proyectos?')) return;
    setClients(cs => cs.filter(c => c.id !== id));
    setViewingClient(null);
    try {
      await deleteClientRow(id);
    } catch (err) {
      console.error(err);
      alert('No se pudo eliminar el cliente en el servidor.');
    }
  }

  function nextProjectCode() {
    const year = new Date().getFullYear();
    const seq = projects.filter(p => p.code.includes(String(year))).length + 1;
    return `PY-${year}-${String(seq).padStart(3, '0')}`;
  }
  async function saveProject(data) {
    try {
      if (projectModal.mode === 'edit') {
        setProjects(ps => ps.map(p => p.id === data.id ? { ...p, ...data } : p));
        if (viewingProject && viewingProject.id === data.id) setViewingProject(v => ({ ...v, ...data }));
        await updateProjectRow(data);
      } else {
        const newProject = { ...data, id: uid(), code: nextProjectCode() };
        setProjects(ps => [newProject, ...ps]);
        await insertProject(newProject);
      }
      setProjectModal(null);
    } catch (err) {
      console.error(err);
      alert('No se pudo guardar el proyecto. Revisa tu conexión con la base de datos.');
    }
  }
  async function deleteProject(id) {
    if (!confirm('¿Eliminar este proyecto? También se eliminará su cotización.')) return;
    setProjects(ps => ps.filter(p => p.id !== id));
    setQuoteItems(qs => qs.filter(q => q.projectId !== id));
    setViewingProject(null);
    try {
      await deleteProjectRow(id); // los gastos vinculados se borran en cascada en la base de datos
    } catch (err) {
      console.error(err);
      alert('No se pudo eliminar el proyecto en el servidor.');
    }
  }

  async function saveQuoteItem(data) {
    try {
      if (itemModal.mode === 'edit') {
        setQuoteItems(qs => qs.map(q => q.id === data.id ? { ...q, ...data } : q));
        await updateQuoteItemRow(data);
      } else {
        const newItem = { ...data, id: uid() };
        setQuoteItems(qs => [newItem, ...qs]);
        await insertQuoteItem(newItem);
      }
      setItemModal(null);
    } catch (err) {
      console.error(err);
      alert('No se pudo guardar el gasto. Revisa tu conexión con la base de datos.');
    }
  }
  async function deleteQuoteItem(id) {
    if (!confirm('¿Eliminar este gasto?')) return;
    setQuoteItems(qs => qs.filter(q => q.id !== id));
    try {
      await deleteQuoteItemRow(id);
    } catch (err) {
      console.error(err);
      alert('No se pudo eliminar el gasto en el servidor.');
    }
  }

  if (loadError) {
    return (
      <div className="w-full min-h-screen flex items-center justify-center px-6" style={{ backgroundColor: STONE }}>
        <div className="max-w-sm text-center">
          <div className="text-sm font-semibold mb-2" style={{ color: INK, fontFamily: "'Fraunces', serif" }}>No se pudo conectar con la base de datos</div>
          <p className="text-sm" style={{ color: INK_SOFT }}>
            Revisa que las variables <code>VITE_SUPABASE_URL</code> y <code>VITE_SUPABASE_ANON_KEY</code> estén
            configuradas correctamente (en tu archivo <code>.env</code> local, o en las variables de entorno del sitio en Netlify).
          </p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="w-full h-full flex items-center justify-center" style={{ backgroundColor: STONE, minHeight: 500 }}>
        <div className="text-sm animate-pulse" style={{ color: INK_SOFT, fontFamily: "'Fraunces', serif" }}>Preparando tu estudio…</div>
      </div>
    );
  }

  const NAV = [
    { id: 'dashboard', label: 'Panel', icon: LayoutDashboard },
    { id: 'clients', label: 'Clientes', icon: Users },
    { id: 'projects', label: 'Proyectos', icon: FolderKanban },
    { id: 'quotes', label: 'Cotizaciones', icon: Receipt },
  ];

  return (
    <div className="w-full min-h-screen flex" style={{ backgroundColor: STONE, fontFamily: "'Inter', sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Fraunces:ital,wght@0,400;0,500;0,600;1,400&family=Inter:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500&display=swap');
      `}</style>

      {/* Sidebar */}
      <div className="w-16 md:w-56 shrink-0 flex flex-col" style={{ backgroundColor: INK }}>
        <div className="px-4 md:px-6 py-6 flex items-center gap-2.5 border-b" style={{ borderColor: '#ffffff14' }}>
          <div className="w-7 h-7 rounded flex items-center justify-center shrink-0" style={{ backgroundColor: BRASS }}>
            <Ruler size={14} color={INK} />
          </div>
          <div className="hidden md:block leading-tight">
            <div className="text-sm font-semibold" style={{ color: STONE, fontFamily: "'Fraunces', serif" }}>Estudio Andina</div>
            <div className="text-[10px] tracking-wider uppercase" style={{ color: '#ffffff70' }}>Diseño de interiores</div>
          </div>
        </div>
        <nav className="flex-1 px-2 md:px-3 py-5 space-y-1">
          {NAV.map(item => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors"
                style={{ backgroundColor: active ? '#ffffff14' : 'transparent', color: active ? STONE : '#ffffff90' }}
              >
                <Icon size={17} className="shrink-0" />
                <span className="hidden md:inline">{item.label}</span>
              </button>
            );
          })}
        </nav>
        <div className="hidden md:block px-6 py-5 border-t" style={{ borderColor: '#ffffff14' }}>
          <div className="text-[11px] leading-relaxed" style={{ color: '#ffffff55' }}>
            {clients.length} clientes<br />{projects.length} proyectos registrados
          </div>
        </div>
      </div>

      {/* Main */}
      <div className="flex-1 min-w-0 px-5 md:px-10 py-8">
        <div className="mb-7">
          <h1 className="text-2xl font-semibold" style={{ color: INK, fontFamily: "'Fraunces', serif" }}>
            {tab === 'dashboard' && 'Panel general'}
            {tab === 'clients' && 'Clientes'}
            {tab === 'projects' && 'Proyectos'}
            {tab === 'quotes' && 'Cotizaciones'}
          </h1>
          <p className="text-sm mt-0.5" style={{ color: INK_SOFT }}>
            {tab === 'dashboard' && 'Resumen del estudio, en un vistazo.'}
            {tab === 'clients' && 'Historial y datos de contacto de cada cliente.'}
            {tab === 'projects' && 'Seguimiento de cada proyecto por fase de trabajo.'}
            {tab === 'quotes' && 'Materiales, mano de obra, transporte y otros gastos por proyecto.'}
          </p>
        </div>

        {tab === 'dashboard' && (
          <Dashboard
            clients={clients} projects={projects}
            onOpenProject={setViewingProject}
            onOpenClient={setViewingClient}
          />
        )}
        {tab === 'clients' && (
          <ClientsView
            clients={clients} projects={projects}
            onOpenClient={setViewingClient}
            onNewClient={() => setClientModal({ mode: 'add' })}
          />
        )}
        {tab === 'projects' && (
          <ProjectsView
            projects={projects} clients={clients} quoteItems={quoteItems}
            onOpenProject={setViewingProject}
            onNewProject={() => setProjectModal({ mode: 'add' })}
          />
        )}
        {tab === 'quotes' && (
          <QuotesView
            projects={projects} clients={clients} quoteItems={quoteItems}
            onOpenQuote={setViewingQuoteProject}
          />
        )}
      </div>

      {/* Client drawer */}
      {viewingClient && (
        <ClientDrawer
          client={viewingClient}
          projects={projects}
          quoteItems={quoteItems}
          onClose={() => setViewingClient(null)}
          onEdit={(c) => setClientModal({ mode: 'edit', data: c })}
          onDelete={deleteClient}
          onAddProject={(clientId) => setProjectModal({ mode: 'add', defaultClientId: clientId })}
          onOpenProject={setViewingProject}
        />
      )}

      {/* Project detail */}
      {viewingProject && (
        <ProjectDetail
          project={viewingProject}
          client={clientById[viewingProject.clientId]}
          quoteItems={quoteItems}
          onClose={() => setViewingProject(null)}
          onEdit={(p) => setProjectModal({ mode: 'edit', data: p })}
          onDelete={deleteProject}
          onOpenQuote={(p) => { setViewingProject(null); setViewingQuoteProject(p); }}
        />
      )}

      {/* Quote drawer */}
      {viewingQuoteProject && (
        <QuoteDrawer
          project={viewingQuoteProject}
          client={clientById[viewingQuoteProject.clientId]}
          quoteItems={quoteItems}
          onClose={() => setViewingQuoteProject(null)}
          onAddItem={(projectId) => setItemModal({ mode: 'add', defaultProjectId: projectId })}
          onEditItem={(item) => setItemModal({ mode: 'edit', data: item })}
          onDeleteItem={deleteQuoteItem}
        />
      )}

      {/* Client form modal */}
      {clientModal && (
        <ClientForm
          initial={clientModal.mode === 'edit' ? clientModal.data : null}
          onSave={saveClient}
          onClose={() => setClientModal(null)}
        />
      )}

      {/* Project form modal */}
      {projectModal && (
        <ProjectForm
          initial={projectModal.mode === 'edit' ? projectModal.data : null}
          clients={clients}
          defaultClientId={projectModal.defaultClientId}
          onSave={saveProject}
          onClose={() => setProjectModal(null)}
        />
      )}

      {/* Quote item form modal */}
      {itemModal && (
        <QuoteItemForm
          initial={itemModal.mode === 'edit' ? itemModal.data : null}
          projects={projects}
          defaultProjectId={itemModal.defaultProjectId}
          onSave={saveQuoteItem}
          onClose={() => setItemModal(null)}
        />
      )}
    </div>
  );
}
