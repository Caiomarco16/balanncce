import { supabase } from './supabaseClient.js';

/* ---------------------------------------------------------------------- */
/* Conversión entre el formato de la app (camelCase) y las tablas         */
/* de Postgres (snake_case)                                                */
/* ---------------------------------------------------------------------- */

function rowToClient(r) {
  return {
    id: r.id,
    name: r.name,
    email: r.email || '',
    phone: r.phone || '',
    address: r.address || '',
    status: r.status,
    source: r.source || '',
    notes: r.notes || '',
    createdAt: r.created_at ? r.created_at.slice(0, 10) : '',
  };
}
function clientToRow(c) {
  return {
    id: c.id,
    name: c.name,
    email: c.email || null,
    phone: c.phone || null,
    address: c.address || null,
    status: c.status,
    source: c.source || null,
    notes: c.notes || null,
  };
}

function rowToProject(r) {
  return {
    id: r.id,
    code: r.code,
    title: r.title,
    clientId: r.client_id,
    type: r.type,
    phase: r.phase,
    priority: r.priority,
    budget: Number(r.budget) || 0,
    spent: Number(r.spent) || 0,
    startDate: r.start_date || '',
    endDate: r.end_date || '',
    address: r.address || '',
    notes: r.notes || '',
  };
}
function projectToRow(p) {
  return {
    id: p.id,
    code: p.code,
    title: p.title,
    client_id: p.clientId || null,
    type: p.type,
    phase: p.phase,
    priority: p.priority,
    budget: Number(p.budget) || 0,
    spent: Number(p.spent) || 0,
    start_date: p.startDate || null,
    end_date: p.endDate || null,
    address: p.address || null,
    notes: p.notes || null,
  };
}

function rowToQuoteItem(r) {
  return {
    id: r.id,
    projectId: r.project_id,
    category: r.category,
    description: r.description,
    quantity: Number(r.quantity) || 0,
    unit: r.unit || '',
    unitCost: Number(r.unit_cost) || 0,
    date: r.date || '',
    provider: r.provider || '',
    notes: r.notes || '',
  };
}
function quoteItemToRow(q) {
  return {
    id: q.id,
    project_id: q.projectId,
    category: q.category,
    description: q.description,
    quantity: Number(q.quantity) || 0,
    unit: q.unit || null,
    unit_cost: Number(q.unitCost) || 0,
    date: q.date || null,
    provider: q.provider || null,
    notes: q.notes || null,
  };
}

/* ---------------------------------------------------------------------- */
/* Lectura                                                                  */
/* ---------------------------------------------------------------------- */

export async function fetchAllData() {
  const [clientsRes, projectsRes, itemsRes] = await Promise.all([
    supabase.from('clients').select('*').order('created_at', { ascending: false }),
    supabase.from('projects').select('*').order('created_at', { ascending: false }),
    supabase.from('quote_items').select('*').order('date', { ascending: false }),
  ]);
  if (clientsRes.error) throw clientsRes.error;
  if (projectsRes.error) throw projectsRes.error;
  if (itemsRes.error) throw itemsRes.error;

  return {
    clients: (clientsRes.data || []).map(rowToClient),
    projects: (projectsRes.data || []).map(rowToProject),
    quoteItems: (itemsRes.data || []).map(rowToQuoteItem),
  };
}

/* ---------------------------------------------------------------------- */
/* Clientes                                                                 */
/* ---------------------------------------------------------------------- */

export async function insertClient(client) {
  const { error } = await supabase.from('clients').insert(clientToRow(client));
  if (error) throw error;
}
export async function updateClientRow(client) {
  const { error } = await supabase.from('clients').update(clientToRow(client)).eq('id', client.id);
  if (error) throw error;
}
export async function deleteClientRow(id) {
  const { error } = await supabase.from('clients').delete().eq('id', id);
  if (error) throw error;
}

/* ---------------------------------------------------------------------- */
/* Proyectos                                                                */
/* ---------------------------------------------------------------------- */

export async function insertProject(project) {
  const { error } = await supabase.from('projects').insert(projectToRow(project));
  if (error) throw error;
}
export async function updateProjectRow(project) {
  const { error } = await supabase.from('projects').update(projectToRow(project)).eq('id', project.id);
  if (error) throw error;
}
export async function deleteProjectRow(id) {
  // Los gastos (quote_items) del proyecto se eliminan en cascada en la base de datos.
  const { error } = await supabase.from('projects').delete().eq('id', id);
  if (error) throw error;
}

/* ---------------------------------------------------------------------- */
/* Ítems de cotización (gastos)                                            */
/* ---------------------------------------------------------------------- */

export async function insertQuoteItem(item) {
  const { error } = await supabase.from('quote_items').insert(quoteItemToRow(item));
  if (error) throw error;
}
export async function updateQuoteItemRow(item) {
  const { error } = await supabase.from('quote_items').update(quoteItemToRow(item)).eq('id', item.id);
  if (error) throw error;
}
export async function deleteQuoteItemRow(id) {
  const { error } = await supabase.from('quote_items').delete().eq('id', id);
  if (error) throw error;
}

/* ---------------------------------------------------------------------- */
/* Tiempo real: notifica cuando cualquier usuario cambia datos             */
/* ---------------------------------------------------------------------- */

export function subscribeToChanges(onChange) {
  const channel = supabase
    .channel('crm-changes')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'clients' }, onChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'projects' }, onChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'quote_items' }, onChange)
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}
