import React, { useState, useMemo, useEffect } from 'react';
import { Filter, Layers, ArrowRight, ArrowDownToLine, X, Plus, Loader2, Inbox, Edit2, Save, ArrowUpDown, ChevronDown } from 'lucide-react';
import { useRequests, useSystems, useTeams } from '../lib/hooks';
import { format } from 'date-fns';
import { useSearchParams } from 'react-router-dom';

const SYSTEM_COLORS: Record<string, string> = {
  ERP: 'bg-blue-100 text-blue-700',
  CRM: 'bg-purple-100 text-purple-700',
  HRIS: 'bg-orange-100 text-orange-700',
  ITSM: 'bg-teal-100 text-teal-700',
  iPaaS: 'bg-emerald-100 text-emerald-700',
  Other: 'bg-gray-100 text-gray-700',
};

type SortField = 'title' | 'priority' | 'status' | 'created_at';
type SortDir = 'asc' | 'desc';

const PRIORITY_ORDER: Record<string, number> = { Critical: 0, High: 1, Medium: 2, Low: 3 };

export default function Requests() {
  const { requests, loading, createRequest, updateRequest, convertRequestToProject, convertRequestToTask } = useRequests();
  const { systems } = useSystems();
  const [searchParams, setSearchParams] = useSearchParams();

  const urlId = searchParams.get('id');
  const [selectedId, setSelectedId] = useState<string | null>(urlId);
  const [forceEditMode, setForceEditMode] = useState<boolean>(false);

  useEffect(() => {
    if (urlId) {
      setSelectedId(urlId);
    }
  }, [urlId]);

  const handleCloseDrawer = () => {
    setSelectedId(null);
    setForceEditMode(false);
    if (searchParams.has('id')) {
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete('id');
      setSearchParams(nextParams);
    }
  };

  const [showForm, setShowForm] = useState(false);
  const [converting, setConverting] = useState(false);

  // Filters
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterPriority, setFilterPriority] = useState<string>('all');
  const [showFilters, setShowFilters] = useState(false);
  // Sort
  const [sortField, setSortField] = useState<SortField>('created_at');
  const [sortDir, setSortDir] = useState<SortDir>('desc');
  // Group
  const [groupBy, setGroupBy] = useState<'none' | 'status' | 'priority' | 'conversion_status'>('none');

  const toggleSort = (field: SortField) => {
    if (sortField === field) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortField(field); setSortDir('asc'); }
  };

  const filtered = useMemo(() => {
    let list = [...requests];
    if (filterStatus !== 'all') list = list.filter(r => r.status === filterStatus);
    if (filterPriority !== 'all') list = list.filter(r => r.priority === filterPriority);
    list.sort((a, b) => {
      let cmp = 0;
      if (sortField === 'title') cmp = a.title.localeCompare(b.title);
      else if (sortField === 'priority') cmp = (PRIORITY_ORDER[a.priority] ?? 4) - (PRIORITY_ORDER[b.priority] ?? 4);
      else if (sortField === 'status') cmp = a.status.localeCompare(b.status);
      else cmp = new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
      return sortDir === 'desc' ? -cmp : cmp;
    });
    return list;
  }, [requests, filterStatus, filterPriority, sortField, sortDir]);

  const grouped = useMemo(() => {
    if (groupBy === 'none') return [{ key: '', items: filtered }];
    const map: Record<string, typeof filtered> = {};
    filtered.forEach(r => {
      const gk = groupBy === 'conversion_status' ? (r.conversion_status || 'Pending') : (r as any)[groupBy] || 'Unknown';
      if (!map[gk]) map[gk] = [];
      map[gk].push(r);
    });
    return Object.entries(map).map(([key, items]) => ({ key, items }));
  }, [filtered, groupBy]);

  const selected = requests.find((r) => r.id === selectedId) ?? null;

  const handleConvertToProject = async () => {
    if (!selected) return;
    setConverting(true);
    await convertRequestToProject(selected);
    setConverting(false);
    handleCloseDrawer();
  };

  const handleConvertToTask = async () => {
    if (!selected) return;
    setConverting(true);
    await convertRequestToTask(selected);
    setConverting(false);
    handleCloseDrawer();
  };

  const SortHeader = ({ field, children }: { field: SortField; children: React.ReactNode }) => (
    <th className="px-6 py-2.5 font-medium cursor-pointer select-none" onClick={() => toggleSort(field)}>
      <span className="inline-flex items-center gap-1">{children} <ArrowUpDown size={10} style={{ opacity: sortField === field ? 1 : 0.3 }} /></span>
    </th>
  );

  return (
    <div className="h-full flex flex-col relative w-full overflow-hidden">
      {/* Header */}
      <header className="h-[52px] flex items-center justify-between px-6 shrink-0" style={{ borderBottom: '1px solid var(--color-border)', background: 'var(--color-surface)' }}>
        <div className="flex items-center gap-4">
          <h1 className="font-semibold text-base">Intake Requests</h1>
          <div className="h-4 w-[1px] mx-2" style={{ background: 'var(--color-border)' }}></div>
          <span className="text-xs font-medium" style={{ color: 'var(--color-muted-foreground)' }}>{filtered.length} of {requests.length}</span>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setShowFilters(!showFilters)} className={`flex items-center gap-2 text-sm px-2 py-1 rounded transition-colors hover:bg-muted/50 ${showFilters ? 'font-semibold' : ''}`} style={{ color: 'var(--color-muted-foreground)' }}><Filter size={14}/> Filter</button>
          <div className="relative group">
            <button className="flex items-center gap-1 text-sm px-2 py-1 rounded transition-colors hover:bg-muted/50" style={{ color: 'var(--color-muted-foreground)' }}>Group <ChevronDown size={12} /></button>
            <div className="hidden group-hover:block absolute right-0 top-full z-50 py-1 rounded-md min-w-[140px]" style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', boxShadow: 'var(--shadow-premium)' }}>
              {(['none', 'status', 'priority', 'conversion_status'] as const).map(g => (
                <button key={g} onClick={() => setGroupBy(g)} className={`w-full text-left px-3 py-1.5 text-sm transition-colors hover:bg-muted/50 ${groupBy === g ? 'font-semibold' : ''}`}>{g === 'none' ? 'No Grouping' : g === 'conversion_status' ? 'Conversion' : g.charAt(0).toUpperCase() + g.slice(1)}</button>
              ))}
            </div>
          </div>
          <button onClick={() => setShowForm(true)} className="btn-primary py-1 h-7 gap-1"><Plus size={14}/> Submit Request</button>
        </div>
      </header>

      {/* Filter Bar */}
      {showFilters && (
        <div className="flex items-center gap-4 px-6 py-2 text-sm" style={{ borderBottom: '1px solid var(--color-border)', background: 'var(--color-surface-alt)' }}>
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium" style={{ color: 'var(--color-muted-foreground)' }}>Status:</span>
            <select className="input-field h-7 w-auto text-xs" value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
              <option value="all">All</option>
              <option>Open</option><option>Under Review</option><option>Approved</option><option>Rejected</option><option>Completed</option>
            </select>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium" style={{ color: 'var(--color-muted-foreground)' }}>Priority:</span>
            <select className="input-field h-7 w-auto text-xs" value={filterPriority} onChange={e => setFilterPriority(e.target.value)}>
              <option value="all">All</option>
              <option>Low</option><option>Medium</option><option>High</option><option>Critical</option>
            </select>
          </div>
          <button onClick={() => { setFilterStatus('all'); setFilterPriority('all'); }} className="text-xs underline hover:text-foreground" style={{ color: 'var(--color-muted-foreground)' }}>Clear</button>
        </div>
      )}

      {showForm && <CreateRequestForm systems={systems} onClose={() => setShowForm(false)} onCreate={createRequest} />}

      {/* Main */}
      <div className="flex-1 flex min-h-0 relative">
        <div className="flex-1 overflow-auto" style={{ background: 'var(--color-surface)' }}>
          {loading ? (
            <div className="flex items-center justify-center h-full"><Loader2 size={20} className="animate-spin" style={{ color: 'var(--color-muted-foreground)' }} /></div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center p-10">
              <Inbox size={36} className="mb-3" style={{ color: 'var(--color-muted-foreground)', opacity: 0.2 }} />
              <h3 className="font-semibold mb-1">No requests match</h3>
              <p className="text-sm max-w-xs" style={{ color: 'var(--color-muted-foreground)' }}>Adjust your filters or submit a new request.</p>
            </div>
          ) : (
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="text-xs font-medium sticky top-0 z-10" style={{ background: 'var(--color-surface-alt)', color: 'var(--color-muted-foreground)', borderBottom: '1px solid var(--color-border)' }}>
                <tr>
                  <SortHeader field="title">Request Title</SortHeader>
                  <th className="px-6 py-2.5 font-medium">System</th>
                  <SortHeader field="priority">Priority</SortHeader>
                  <SortHeader field="status">Status</SortHeader>
                  <th className="px-6 py-2.5 font-medium">Conversion</th>
                </tr>
              </thead>
              <tbody>
                {grouped.map(group => (
                  <GroupBlock key={group.key} groupKey={group.key}>
                    {group.items.map((r) => {
                      const isConverted = r.conversion_status === 'Converted';
                      return (
                        <tr key={r.id} onClick={() => { setSelectedId(r.id); setForceEditMode(false); }} onDoubleClick={() => { setSelectedId(r.id); setForceEditMode(true); }}
                          className="group cursor-pointer transition-colors hover:opacity-90"
                          style={{
                            background: selectedId === r.id ? 'var(--color-surface-hover)' : 'transparent',
                            opacity: isConverted ? 0.45 : 1,
                          }}
                        >
                          <td className="px-6 py-3">
                            <div className={`font-medium ${isConverted ? 'line-through' : ''}`}>{r.title}</div>
                            <div className="text-xs mt-0.5" style={{ color: 'var(--color-muted-foreground)' }}>{format(new Date(r.created_at), 'MMM d, h:mm a')}</div>
                          </td>
                          <td className="px-6 py-3">
                            {r.system ? (
                              <div className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-medium border border-border/50 ${SYSTEM_COLORS[r.system.type] ?? SYSTEM_COLORS.Other}`}>
                                <Layers size={12}/> {r.system.name}
                              </div>
                            ) : <span className="text-xs" style={{ color: 'var(--color-muted-foreground)' }}>—</span>}
                          </td>
                          <td className="px-6 py-3" onClick={e => e.stopPropagation()}>
                            <select disabled={isConverted} className={`input-field h-7 py-0 text-[11px] w-auto bg-transparent border-transparent hover:border-border cursor-pointer select-none font-medium ${r.priority === 'Critical' ? 'text-red-600 font-bold' : ''}`} value={r.priority} onChange={e => updateRequest(r.id, { priority: e.target.value as any })}>
                              <option>Low</option><option>Medium</option><option>High</option><option>Critical</option>
                            </select>
                          </td>
                          <td className="px-6 py-3" onClick={e => e.stopPropagation()}>
                            <div className="flex items-center relative">
                              <div className={`absolute left-2 w-1.5 h-1.5 rounded-full pointer-events-none ${r.status === 'Open' ? 'bg-blue-500' : r.status === 'Approved' ? 'bg-green-500' : r.status === 'Completed' ? 'bg-gray-400' : 'bg-amber-500'}`} />
                              <select disabled={isConverted} className="input-field h-7 py-0 pl-5 pr-2 text-xs w-auto bg-transparent border-transparent hover:border-border cursor-pointer select-none font-medium text-muted-foreground" value={r.status} onChange={e => updateRequest(r.id, { status: e.target.value as any })}>
                                <option>Open</option><option>Under Review</option><option>Approved</option><option>Rejected</option><option>Completed</option>
                              </select>
                            </div>
                          </td>
                          <td className="px-6 py-3">
                            {isConverted ? (
                              <span className="text-xs text-emerald-600 font-medium flex items-center gap-1">Converted <ArrowRight size={12}/></span>
                            ) : <span className="text-xs opacity-40" style={{ color: 'var(--color-muted-foreground)' }}>—</span>}
                          </td>
                        </tr>
                      );
                    })}
                  </GroupBlock>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {selected && (
          <RequestDrawer
            key={selected.id}
            request={selected}
            systems={systems}
            initiallyEditing={forceEditMode}
            onClose={handleCloseDrawer}
            onConvertTask={handleConvertToTask}
            onConvertProject={handleConvertToProject}
            onUpdate={updateRequest}
            converting={converting}
          />
        )}
      </div>
    </div>
  );
}

function GroupBlock({ groupKey, children }: { groupKey: string; children: React.ReactNode }) {
  if (!groupKey) return <>{children}</>;
  return (
    <>
      <tr><td colSpan={5} className="px-6 py-2 text-xs font-semibold uppercase tracking-wider" style={{ background: 'var(--color-muted)', color: 'var(--color-muted-foreground)' }}>{groupKey}</td></tr>
      {children}
    </>
  );
}

function DetailRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[130px_1fr] items-center text-sm">
      <span className="font-medium text-xs" style={{ color: 'var(--color-muted-foreground)' }}>{label}</span>
      <div className="min-w-0">{value}</div>
    </div>
  );
}

function CreateRequestForm({ systems, onClose, onCreate }: { systems: any[]; onClose: () => void; onCreate: (r: any) => Promise<any> }) {
  const [form, setForm] = useState({ title: '', description: '', priority: 'Medium', system_id: '', request_type: '', business_impact: '', intake_source: '', team_id: '' });
  const [submitting, setSubmitting] = useState(false);
  const { teams } = useTeams();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    setSubmitting(true);
    await onCreate({ ...form, status: 'Open', approval_status: 'Pending', conversion_status: 'Pending', system_id: form.system_id || null, team_id: form.team_id || null });
    setSubmitting(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/30 z-50 flex items-center justify-center" onClick={onClose}>
      <form onClick={(e) => e.stopPropagation()} onSubmit={handleSubmit} className="rounded-xl w-full max-w-lg p-6 space-y-4" style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', boxShadow: 'var(--shadow-premium)' }}>
        <div className="flex items-center justify-between mb-2">
          <h2 className="font-semibold text-base">New Request</h2>
          <button type="button" onClick={onClose} className="p-1 rounded" style={{ color: 'var(--color-muted-foreground)' }}><X size={16}/></button>
        </div>
        <div>
          <label className="block text-xs font-medium mb-1" style={{ color: 'var(--color-muted-foreground)' }}>Title *</label>
          <input className="input-field" value={form.title} onChange={e => setForm({...form, title: e.target.value})} placeholder="Describe the request…" required />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1" style={{ color: 'var(--color-muted-foreground)' }}>Description</label>
          <textarea className="input-field min-h-[80px] resize-y" value={form.description} onChange={e => setForm({...form, description: e.target.value})} placeholder="Context, requirements, business justification…" />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium mb-1" style={{ color: 'var(--color-muted-foreground)' }}>Priority</label>
            <select className="input-field" value={form.priority} onChange={e => setForm({...form, priority: e.target.value})}>
              <option>Low</option><option>Medium</option><option>High</option><option>Critical</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1" style={{ color: 'var(--color-muted-foreground)' }}>System Affected</label>
            <select className="input-field" value={form.system_id} onChange={e => setForm({...form, system_id: e.target.value})}>
              <option value="">None</option>
              {systems.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium mb-1" style={{ color: 'var(--color-muted-foreground)' }}>Routing Target (Team)</label>
            <select className="input-field" value={form.team_id} onChange={e => setForm({...form, team_id: e.target.value})}>
              <option value="">Unassigned</option>
              {teams.map((t: any) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1" style={{ color: 'var(--color-muted-foreground)' }}>Business Impact</label>
            <select className="input-field" value={form.business_impact} onChange={e => setForm({...form, business_impact: e.target.value})}>
              <option value="">Select…</option>
              <option>Low</option><option>Medium</option><option>High</option><option>Critical</option>
            </select>
          </div>
        </div>
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
          <button type="submit" disabled={submitting} className="btn-primary disabled:opacity-50">{submitting ? 'Creating…' : 'Submit Request'}</button>
        </div>
      </form>
    </div>
  );
}

function RequestDrawer({ request, systems, initiallyEditing, onClose, onConvertTask, onConvertProject, onUpdate, converting }: any) {
  const [isEditing, setIsEditing] = useState(initiallyEditing);
  const [form, setForm] = useState(request);
  const [saving, setSaving] = useState(false);
  const { teams } = useTeams();

  const handleSave = async () => {
    setSaving(true);
    await onUpdate(request.id, {
      title: form.title, description: form.description, status: form.status,
      priority: form.priority, system_id: form.system_id || null, team_id: form.team_id || null,
      request_type: form.request_type, business_impact: form.business_impact, target_date: form.target_date,
    });
    setSaving(false);
    setIsEditing(false);
  };

  return (
    <div className="w-[450px] flex flex-col shrink-0 relative z-20 transition-colors" style={{ background: 'var(--color-surface-alt)', borderLeft: '1px solid var(--color-border)' }}>
      <header className="h-[52px] flex items-center justify-between px-5 shrink-0" style={{ borderBottom: '1px solid var(--color-border)', background: 'var(--color-surface)' }}>
        {!isEditing ? (
          <span className="text-xs font-medium" style={{ color: 'var(--color-muted-foreground)' }}>{request.status}</span>
        ) : (
          <select className="input-field py-0 h-7 w-auto text-xs" value={form.status} onChange={e => setForm({...form, status: e.target.value})}>
            <option>Open</option><option>Under Review</option><option>Approved</option><option>Rejected</option><option>Completed</option>
          </select>
        )}
        <div className="flex items-center gap-1">
          {!isEditing ? (
            <button className="p-1 rounded hover:bg-muted" style={{ color: 'var(--color-muted-foreground)' }} onClick={() => setIsEditing(true)}><Edit2 size={14} /></button>
          ) : (
            <button className="text-blue-600 p-1 rounded hover:bg-blue-50" onClick={handleSave} disabled={saving}>
              {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
            </button>
          )}
          <button className="p-1 rounded hover:bg-muted" style={{ color: 'var(--color-muted-foreground)' }} onClick={onClose}><X size={16} /></button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-6 custom-scrollbar">
        {!isEditing ? (
          <h2 className="text-lg font-semibold leading-snug mb-6" onDoubleClick={() => setIsEditing(true)}>{request.title}</h2>
        ) : (
          <input className="input-field text-lg font-semibold mb-6 font-sans" value={form.title} onChange={e => setForm({...form, title: e.target.value})} />
        )}
        
        <div className="p-4 rounded-xl mb-6 space-y-4" style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', boxShadow: 'var(--shadow-soft)' }}>
          <DetailRow label="System" value={
            !isEditing ? (
              request.system ? (
                <div className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-medium border border-border/50 ${SYSTEM_COLORS[request.system.type] ?? SYSTEM_COLORS.Other}`}>
                  <Layers size={10}/> {request.system.name}
                </div>
              ) : <span style={{ color: 'var(--color-muted-foreground)' }}>—</span>
            ) : (
              <select className="input-field h-7 text-xs" value={form.system_id || ''} onChange={e => setForm({...form, system_id: e.target.value})}>
                <option value="">None</option>
                {systems.map((s: any) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            )
          } />
          {isEditing && (
            <DetailRow label="Routing Target" value={
              <select className="input-field h-7 text-xs" value={form.team_id || ''} onChange={e => setForm({...form, team_id: e.target.value})}>
                <option value="">Unassigned</option>
                {teams.map((t: any) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            } />
          )}
          {!isEditing && request.team && (
             <DetailRow label="Routing Target" value={<span className="text-xs font-medium px-2 py-0.5 rounded" style={{ background: 'var(--color-muted)' }}>{request.team.name}</span>} />
          )}
          <DetailRow label="Priority" value={
            !isEditing ? request.priority : (
              <select className="input-field h-7 text-xs" value={form.priority} onChange={e => setForm({...form, priority: e.target.value})}>
                <option>Low</option><option>Medium</option><option>High</option><option>Critical</option>
              </select>
            )
          } />
          <DetailRow label="Business Impact" value={
            !isEditing ? request.business_impact || '—' : (
              <select className="input-field h-7 text-xs" value={form.business_impact || ''} onChange={e => setForm({...form, business_impact: e.target.value})}>
                <option value="">None</option><option>Low</option><option>Medium</option><option>High</option><option>Critical</option>
              </select>
            )
          } />
          <DetailRow label="Request Type" value={
            !isEditing ? request.request_type || '—' : (
              <select className="input-field h-7 text-xs" value={form.request_type || ''} onChange={e => setForm({...form, request_type: e.target.value})}>
                <option value="">None</option><option>Enhancement</option><option>Bug Fix</option><option>New Feature</option><option>Access Request</option><option>Data Change</option><option>Configuration</option><option>Integration</option><option>Report</option>
              </select>
            )
          } />
          <DetailRow label="Target Date" value={
            !isEditing ? (request.target_date ? format(new Date(request.target_date), 'MMM d, yyyy') : '—') : (
              <input type="date" className="input-field h-7 text-xs" value={form.target_date || ''} onChange={e => setForm({...form, target_date: e.target.value})} />
            )
          } />
          <DetailRow label="Source" value={request.intake_source || '—'} />
          <DetailRow label="Created" value={format(new Date(request.created_at), 'MMM d, yyyy h:mm a')} />
        </div>

        <div className="py-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider mb-3" style={{ color: 'var(--color-muted-foreground)' }}>Description</h3>
          {!isEditing ? (
            <p className="text-sm leading-relaxed p-3 rounded-lg min-h-[60px] whitespace-pre-wrap" style={{ background: 'var(--color-muted)', border: '1px solid var(--color-border)' }} onDoubleClick={() => setIsEditing(true)}>
              {request.description || <span style={{ color: 'var(--color-muted-foreground)' }} className="italic">No description provided.</span>}
            </p>
          ) : (
            <textarea className="input-field min-h-[100px] text-sm" value={form.description || ''} onChange={e => setForm({...form, description: e.target.value})} />
          )}
        </div>
      </div>

      {request.conversion_status !== 'Converted' && !isEditing && (
        <div className="p-5 flex flex-col gap-3 sticky bottom-0" style={{ background: 'var(--color-surface)', borderTop: '1px solid var(--color-border)' }}>
          <h3 className="text-[11px] font-semibold uppercase tracking-widest text-center mb-1" style={{ color: 'var(--color-muted-foreground)' }}>Execute</h3>
          <div className="grid grid-cols-2 gap-3">
            <button disabled={converting} onClick={onConvertTask} className="btn-secondary w-full flex items-center justify-center gap-2 py-2 text-sm disabled:opacity-50">
              <ArrowDownToLine size={14} className="text-blue-600"/> To Task
            </button>
            <button disabled={converting} onClick={onConvertProject} className="btn-primary w-full flex items-center justify-center gap-2 py-2 text-sm disabled:opacity-50">
              To Project <ArrowRight size={14}/>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
