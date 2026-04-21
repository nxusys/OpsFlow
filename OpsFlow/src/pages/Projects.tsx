import React, { useState, useMemo, useEffect } from 'react';
import { LayoutGrid, List, KanbanSquare, Calendar, SlidersHorizontal, Activity, Loader2, Edit2, Save, X, ArrowUpDown, ChevronDown, CheckSquare } from 'lucide-react';
import { useProjects, useTasks } from '../lib/hooks';
import type { Project } from '../lib/types';
import { format } from 'date-fns';
import { useSearchParams, useNavigate } from 'react-router-dom';

type SortField = 'title' | 'status' | 'priority' | 'percent_complete' | 'go_live_date';
type SortDir = 'asc' | 'desc';
const PRIORITY_ORDER: Record<string, number> = { Critical: 0, High: 1, Medium: 2, Low: 3 };

export default function Projects() {
  const [activeView, setActiveView] = useState<'Table' | 'Board' | 'Timeline' | 'Gantt' | 'Calendar' | 'Workload'>('Table');
  const { projects, loading, createProject, updateProject } = useProjects();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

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

  // Filters
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterPriority, setFilterPriority] = useState<string>('all');
  const [showFilters, setShowFilters] = useState(false);
  // Sort
  const [sortField, setSortField] = useState<SortField>('title');
  const [sortDir, setSortDir] = useState<SortDir>('asc');
  // Group
  const [groupBy, setGroupBy] = useState<'none' | 'status' | 'priority'>('none');

  const toggleSort = (field: SortField) => {
    if (sortField === field) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortField(field); setSortDir('asc'); }
  };

  const filtered = useMemo(() => {
    let list = [...projects];
    if (filterStatus !== 'all') list = list.filter(p => p.status === filterStatus);
    if (filterPriority !== 'all') list = list.filter(p => p.priority === filterPriority);
    list.sort((a, b) => {
      let cmp = 0;
      if (sortField === 'title') cmp = a.title.localeCompare(b.title);
      else if (sortField === 'priority') cmp = (PRIORITY_ORDER[a.priority] ?? 4) - (PRIORITY_ORDER[b.priority] ?? 4);
      else if (sortField === 'status') cmp = a.status.localeCompare(b.status);
      else if (sortField === 'percent_complete') cmp = a.percent_complete - b.percent_complete;
      else if (sortField === 'go_live_date') cmp = (a.go_live_date || '').localeCompare(b.go_live_date || '');
      return sortDir === 'desc' ? -cmp : cmp;
    });
    return list;
  }, [projects, filterStatus, filterPriority, sortField, sortDir]);

  const grouped = useMemo(() => {
    if (groupBy === 'none') return [{ key: '', items: filtered }];
    const map: Record<string, typeof filtered> = {};
    filtered.forEach(p => {
      const gk = (p as any)[groupBy] || 'Unknown';
      if (!map[gk]) map[gk] = [];
      map[gk].push(p);
    });
    return Object.entries(map).map(([key, items]) => ({ key, items }));
  }, [filtered, groupBy]);

  const selected = projects.find(p => p.id === selectedId) ?? null;

  const SortHeader = ({ field, children }: { field: SortField; children: React.ReactNode }) => (
    <th className="px-5 py-2.5 font-medium cursor-pointer select-none" onClick={() => toggleSort(field)}>
      <span className="inline-flex items-center gap-1">{children} <ArrowUpDown size={10} style={{ opacity: sortField === field ? 1 : 0.3 }} /></span>
    </th>
  );

  return (
    <div className="h-full flex flex-col relative w-full overflow-hidden">
      <header className="h-[52px] flex items-center justify-between px-6 shrink-0" style={{ borderBottom: '1px solid var(--color-border)', background: 'var(--color-surface)' }}>
        <div className="flex items-center gap-1.5 overflow-x-auto custom-scrollbar">
          <ViewTab active={activeView === 'Table'} onClick={() => setActiveView('Table')} icon={<List size={14}/>} label="Table" />
          <ViewTab active={activeView === 'Board'} onClick={() => setActiveView('Board')} icon={<KanbanSquare size={14}/>} label="Board" />
          <ViewTab active={activeView === 'Timeline'} onClick={() => setActiveView('Timeline')} icon={<Activity size={14}/>} label="Timeline" />
          <ViewTab active={activeView === 'Gantt'} onClick={() => setActiveView('Gantt')} icon={<SlidersHorizontal size={14}/>} label="Gantt" />
          <ViewTab active={activeView === 'Calendar'} onClick={() => setActiveView('Calendar')} icon={<Calendar size={14}/>} label="Calendar" />
          <ViewTab active={activeView === 'Workload'} onClick={() => setActiveView('Workload')} icon={<LayoutGrid size={14}/>} label="Workload" />
        </div>
        <div className="flex items-center gap-2 shrink-0 ml-4">
          <button onClick={() => setShowFilters(!showFilters)} className="text-sm font-medium px-2 py-1 rounded transition-colors hover:bg-muted/50" style={{ color: 'var(--color-muted-foreground)' }}>Filter</button>
          <div className="relative group">
            <button className="flex items-center gap-1 text-sm font-medium px-2 py-1 rounded transition-colors hover:bg-muted/50" style={{ color: 'var(--color-muted-foreground)' }}>Group <ChevronDown size={12} /></button>
            <div className="hidden group-hover:block absolute right-0 top-full z-50 py-1 rounded-md min-w-[130px]" style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', boxShadow: 'var(--shadow-premium)' }}>
              {(['none', 'status', 'priority'] as const).map(g => (
                <button key={g} onClick={() => setGroupBy(g)} className={`w-full text-left px-3 py-1.5 text-sm transition-colors hover:bg-muted/50 ${groupBy === g ? 'font-semibold' : ''}`}>{g === 'none' ? 'No Grouping' : g.charAt(0).toUpperCase() + g.slice(1)}</button>
              ))}
            </div>
          </div>
          <div className="w-px h-4" style={{ background: 'var(--color-border)' }}></div>
          <button onClick={() => setShowForm(true)} className="btn-primary py-1 h-7">New Project</button>
        </div>
      </header>

      {showFilters && (
        <div className="flex items-center gap-4 px-6 py-2 text-sm" style={{ borderBottom: '1px solid var(--color-border)', background: 'var(--color-surface-alt)' }}>
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium" style={{ color: 'var(--color-muted-foreground)' }}>Status:</span>
            <select className="input-field h-7 w-auto text-xs" value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
              <option value="all">All</option>
              <option>Planning</option><option>Active</option><option>On Hold</option><option>Completed</option><option>Archived</option>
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

      {showForm && <CreateProjectForm onClose={() => setShowForm(false)} onCreate={createProject} />}

      <div className="flex-1 flex overflow-hidden" style={{ background: 'var(--color-surface-alt)' }}>
        <div className="flex-1 overflow-auto">
          {loading ? (
            <div className="flex items-center justify-center p-20"><Loader2 size={24} className="animate-spin" style={{ color: 'var(--color-muted-foreground)' }} /></div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-20 text-center">
              <FolderKanbanIcon className="w-10 h-10 mb-3" style={{ color: 'var(--color-muted-foreground)', opacity: 0.3 }} />
              <h3 className="font-semibold mb-1">No Projects Found</h3>
              <p className="text-sm max-w-sm" style={{ color: 'var(--color-muted-foreground)' }}>Create your first project or adjust your filters.</p>
            </div>
          ) : (
            <>
              {activeView === 'Table' && <TableView projects={grouped} onSelect={(id: string, edit: boolean) => { setSelectedId(id); setForceEditMode(edit); }} onUpdate={updateProject} selectedId={selectedId} SortHeader={SortHeader} />}
              {activeView === 'Board' && <BoardView projects={filtered} onSelect={(id, edit) => { setSelectedId(id); setForceEditMode(edit); }} onUpdate={updateProject} selectedId={selectedId} />}
              {['Timeline', 'Gantt', 'Calendar', 'Workload'].includes(activeView) && (
                <div className="h-full flex flex-col items-center justify-center p-10 text-center" style={{ color: 'var(--color-muted-foreground)' }}>
                  <Activity size={32} className="mb-4 opacity-20" />
                  <h3 className="font-semibold mb-1">{activeView} View</h3>
                  <p className="text-sm max-w-[300px]">Coming soon.</p>
                </div>
              )}
            </>
          )}
        </div>

        {selected && (
          <ProjectDrawer
            key={selected.id}
            project={selected}
            initiallyEditing={forceEditMode}
            onClose={handleCloseDrawer}
            onUpdate={updateProject}
            navigate={navigate}
          />
        )}
      </div>
    </div>
  );
}

function ViewTab({ active, onClick, icon, label }: { active: boolean; onClick: () => void; icon: React.ReactNode; label: string }) {
  return (
    <button onClick={onClick} className="flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium transition-colors select-none whitespace-nowrap"
      style={{
        background: active ? 'var(--color-surface)' : 'transparent',
        color: active ? 'var(--color-foreground)' : 'var(--color-muted-foreground)',
        border: active ? '1px solid var(--color-border)' : '1px solid transparent',
        boxShadow: active ? 'var(--shadow-soft)' : 'none',
      }}>
      {icon} {label}
    </button>
  );
}

function TableView({ projects, onSelect, onUpdate, selectedId, SortHeader }: any) {
  return (
    <div className="p-6">
      <div className="card overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="text-xs" style={{ background: 'var(--color-surface-alt)', color: 'var(--color-muted-foreground)', borderBottom: '1px solid var(--color-border)' }}>
            <tr>
              <SortHeader field="title">Project Name</SortHeader>
              <SortHeader field="status">Status</SortHeader>
              <SortHeader field="priority">Priority</SortHeader>
              <SortHeader field="percent_complete">Progress</SortHeader>
              <SortHeader field="go_live_date">Go-Live Date</SortHeader>
            </tr>
          </thead>
          <tbody>
            {projects.map((group: any) => (
              <GroupBlock key={group.key} groupKey={group.key}>
                {group.items.map((p: Project) => (
                  <tr key={p.id} onClick={() => onSelect(p.id, false)} onDoubleClick={() => onSelect(p.id, true)} className="cursor-pointer transition-colors hover:opacity-90" style={{ background: selectedId === p.id ? 'var(--color-surface-hover)' : 'transparent' }}>
                    <td className="px-5 py-3 font-medium">
                      <span className={p.status === 'Completed' || p.status === 'Archived' ? 'line-through opacity-60' : ''}>{p.title}</span>
                      {p.blocked_flag && <span className="ml-2 text-[10px] uppercase font-bold bg-red-100 text-red-700 px-1.5 py-0.5 rounded">Blocked</span>}
                    </td>
                    <td className="px-5 py-3" onClick={e => e.stopPropagation()}>
                      <select className="input-field h-7 py-0 text-xs w-auto bg-transparent border-transparent hover:border-border cursor-pointer select-none font-medium" value={p.status} onChange={e => onUpdate(p.id, { status: e.target.value })}>
                        <option>Planning</option><option>Active</option><option>On Hold</option><option>Completed</option><option>Archived</option>
                      </select>
                    </td>
                    <td className="px-5 py-3" onClick={e => e.stopPropagation()}>
                       <select className={`input-field h-7 py-0 text-xs w-auto bg-transparent border-transparent hover:border-border cursor-pointer select-none font-medium ${p.priority === 'Critical' ? 'text-red-600 font-bold' : ''}`} value={p.priority} onChange={e => onUpdate(p.id, { priority: e.target.value })}>
                          <option>Low</option><option>Medium</option><option>High</option><option>Critical</option>
                       </select>
                    </td>
                    <td className="px-5 py-3" onClick={e => e.stopPropagation()}>
                      <div className="flex items-center gap-2 group/progress">
                        <input type="range" min="0" max="100" className="flex-1 opacity-0 group-hover/progress:opacity-100 transition-opacity absolute w-20 z-10 cursor-pointer" title="Adjust Progress" value={p.percent_complete || 0} onChange={e => onUpdate(p.id, { percent_complete: parseInt(e.target.value) || 0 })} />
                        <div className="flex-1 h-1.5 rounded-full w-20 overflow-hidden relative" style={{ background: 'var(--color-muted)' }}>
                           <div className="h-full bg-blue-500 transition-all" style={{ width: `${p.percent_complete}%` }}/>
                        </div>
                        <span className="text-xs font-mono w-8">{p.percent_complete}%</span>
                      </div>
                    </td>
                    <td className="px-5 py-3 font-medium" onClick={e => e.stopPropagation()}>
                      <input type="date" className="input-field h-7 py-0 text-xs w-auto bg-transparent border-transparent hover:border-border cursor-pointer" style={{ color: 'var(--color-muted-foreground)' }} value={p.go_live_date || ''} onChange={e => onUpdate(p.id, { go_live_date: e.target.value || null })} />
                    </td>
                  </tr>
                ))}
              </GroupBlock>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function GroupBlock({ groupKey, children }: { groupKey: string; children: React.ReactNode }) {
  if (!groupKey) return <>{children}</>;
  return (
    <>
      <tr><td colSpan={5} className="px-5 py-2 text-xs font-semibold uppercase tracking-wider" style={{ background: 'var(--color-muted)', color: 'var(--color-muted-foreground)' }}>{groupKey}</td></tr>
      {children}
    </>
  );
}

function BoardView({ projects, onSelect, onUpdate, selectedId }: { projects: Project[], onSelect: (id: string, edit: boolean) => void, onUpdate: (id: string, fields: any) => Promise<any>, selectedId: string | null }) {
  const statuses = ['Planning', 'Active', 'On Hold', 'Completed', 'Archived'];

  const handleDragStart = (e: React.DragEvent, id: string) => {
    e.dataTransfer.setData('projectId', id);
    e.currentTarget.classList.add('opacity-50');
  };
  const handleDragEnd = (e: React.DragEvent) => {
    e.currentTarget.classList.remove('opacity-50');
  };
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault(); 
  };
  const handleDrop = (e: React.DragEvent, status: string) => {
    const id = e.dataTransfer.getData('projectId');
    if (id) {
      onUpdate(id, { status });
    }
  };

  return (
    <div className="h-full p-6 flex gap-5 overflow-x-auto">
      {statuses.map(status => (
        <KanbanCol key={status} title={status} projects={projects.filter(p => p.status === status)} onSelect={onSelect} onDragOver={handleDragOver} onDrop={(e: React.DragEvent) => handleDrop(e, status)} onDragStart={handleDragStart} onDragEnd={handleDragEnd} selectedId={selectedId} />
      ))}
    </div>
  );
}

function KanbanCol({ title, projects, onSelect, onDragOver, onDrop, onDragStart, onDragEnd, selectedId }: any) {
  return (
    <div className="w-[320px] shrink-0 flex flex-col max-h-full rounded-xl p-2 transition-colors" style={{ background: 'var(--color-surface-alt)' }} onDragOver={onDragOver} onDrop={onDrop}>
      <div className="flex items-center justify-between mb-3 px-2">
        <h3 className="font-semibold text-[13px]">{title} <span className="ml-2 font-normal" style={{ color: 'var(--color-muted-foreground)' }}>{projects.length}</span></h3>
      </div>
      <div className="flex-1 overflow-y-auto space-y-3 pb-2 custom-scrollbar px-1">
        {projects.map((p: Project) => (
          <div key={p.id} draggable onDragStart={(e) => onDragStart(e, p.id)} onDragEnd={onDragEnd} onClick={() => onSelect(p.id, false)} onDoubleClick={() => onSelect(p.id, true)} className="p-3.5 rounded-lg cursor-pointer group transition-all hover:opacity-90 active:cursor-grabbing" style={{
            background: 'var(--color-surface)',
            border: `1px solid ${selectedId === p.id ? 'var(--color-primary)' : 'var(--color-border)'}`,
            boxShadow: 'var(--shadow-soft)',
          }}>
            <div className="flex justify-between items-start mb-2">
              <span className={`text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded ${p.priority === 'Critical' ? 'bg-red-100 text-red-700' : ''}`} style={p.priority !== 'Critical' ? { background: 'var(--color-muted)', color: 'var(--color-muted-foreground)' } : {}}>{p.priority}</span>
              {p.blocked_flag && <div className="w-2 h-2 rounded-full bg-red-500" title="Blocked"></div>}
            </div>
            <h4 className={`font-medium text-[13px] leading-tight mb-3 ${p.status === 'Completed' || p.status === 'Archived' ? 'line-through opacity-60' : ''}`}>{p.title}</h4>
            <div className="flex items-center justify-between">
              <div className="text-xs flex items-center gap-1.5" style={{ color: 'var(--color-muted-foreground)' }}><Calendar size={12}/> {p.go_live_date ? format(new Date(p.go_live_date), 'MMM d') : 'No Date'}</div>
              <div className="text-xs font-mono font-medium">{p.percent_complete}%</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function CreateProjectForm({ onClose, onCreate }: { onClose: () => void; onCreate: (p: any) => Promise<any> }) {
  const [form, setForm] = useState({ title: '', status: 'Planning', priority: 'Medium', description: '' });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    setSubmitting(true);
    await onCreate(form);
    setSubmitting(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/30 z-50 flex items-center justify-center p-4">
      <form onSubmit={handleSubmit} className="rounded-xl w-full max-w-sm p-5 space-y-4" style={{ background: 'var(--color-surface)', boxShadow: 'var(--shadow-premium)' }}>
        <h2 className="font-semibold text-base">New Project</h2>
        <div>
          <label className="block text-xs font-medium mb-1" style={{ color: 'var(--color-muted-foreground)' }}>Project Name</label>
          <input className="input-field" autoFocus value={form.title} onChange={e => setForm({...form, title: e.target.value})} placeholder="Salesforce Migration..." required />
        </div>
        <div className="flex gap-3">
          <button type="button" onClick={onClose} className="btn-secondary flex-1">Cancel</button>
          <button type="submit" disabled={submitting} className="btn-primary flex-1">{submitting ? 'Creating...' : 'Create'}</button>
        </div>
      </form>
    </div>
  );
}

function FolderKanbanIcon(props: any) {
  return <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}><path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-1.2-1.8A2 2 0 0 0 7.55 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z"/><path d="M8 10v4"/><path d="M12 10v2"/><path d="M16 10v6"/></svg>
}

function ProjectDrawer({ project, initiallyEditing, onClose, onUpdate, navigate }: any) {
  const [isEditing, setIsEditing] = useState(initiallyEditing);
  const [form, setForm] = useState(project);
  const [saving, setSaving] = useState(false);
  const { tasks: projectTasks, loading: tasksLoading } = useTasks(project.id);

  const handleSave = async () => {
    setSaving(true);
    await onUpdate(project.id, {
      title: form.title, description: form.description, status: form.status,
      priority: form.priority, percent_complete: parseInt(form.percent_complete) || 0, go_live_date: form.go_live_date,
    });
    setSaving(false);
    setIsEditing(false);
  };

  return (
    <div className="w-[450px] flex flex-col shrink-0 relative z-20 transition-colors" style={{ background: 'var(--color-surface-alt)', borderLeft: '1px solid var(--color-border)' }}>
      <header className="h-[52px] flex items-center justify-between px-5 shrink-0" style={{ borderBottom: '1px solid var(--color-border)', background: 'var(--color-surface)' }}>
        {!isEditing ? (
          <span className="text-xs font-medium" style={{ color: 'var(--color-muted-foreground)' }}>{project.status}</span>
        ) : (
          <select className="input-field py-0 h-7 w-auto text-xs" value={form.status} onChange={e => setForm({...form, status: e.target.value})}>
            <option>Planning</option><option>Active</option><option>On Hold</option><option>Completed</option><option>Archived</option>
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
          <h2 className="text-lg font-semibold leading-snug mb-6" onDoubleClick={() => setIsEditing(true)}>{project.title}</h2>
        ) : (
          <input className="input-field text-lg font-semibold mb-6 font-sans" value={form.title} onChange={e => setForm({...form, title: e.target.value})} />
        )}
        
        <div className="p-4 rounded-xl mb-6 space-y-4" style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', boxShadow: 'var(--shadow-soft)' }}>
          <DetailRow label="Priority" value={
            !isEditing ? project.priority : (
              <select className="input-field h-7 text-xs" value={form.priority} onChange={e => setForm({...form, priority: e.target.value})}>
                <option>Low</option><option>Medium</option><option>High</option><option>Critical</option>
              </select>
            )
          } />
          <DetailRow label="% Complete" value={
            !isEditing ? (
              <div className="flex items-center gap-2">
                <div className="flex-1 h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--color-muted)' }}><div className="h-full bg-blue-500" style={{ width: `${project.percent_complete}%` }}/></div>
                <span className="text-xs font-mono">{project.percent_complete}%</span>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <input type="range" min="0" max="100" className="flex-1 cursor-pointer" value={form.percent_complete || 0} onChange={e => setForm({...form, percent_complete: e.target.value})} />
                <span className="text-xs font-mono w-8">{form.percent_complete || 0}%</span>
              </div>
            )
          } />
          <DetailRow label="Go-Live" value={
            !isEditing ? (project.go_live_date ? format(new Date(project.go_live_date), 'MMM d, yyyy') : '—') : (
              <input type="date" className="input-field h-7 text-xs" value={form.go_live_date || ''} onChange={e => setForm({...form, go_live_date: e.target.value})} />
            )
          } />
          {project.converted_from_type && (
            <DetailRow label="Lineage" value={<span className="text-[10px] px-1 py-0.5 rounded" style={{ border: '1px solid var(--color-border)', color: 'var(--color-muted-foreground)' }}>Converted from {project.converted_from_type}</span>} />
          )}
        </div>

        <div className="py-2 mb-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider mb-3" style={{ color: 'var(--color-muted-foreground)' }}>Description</h3>
          {!isEditing ? (
            <p className="text-sm leading-relaxed p-3 rounded-lg min-h-[60px] whitespace-pre-wrap" style={{ background: 'var(--color-muted)', border: '1px solid var(--color-border)' }} onDoubleClick={() => setIsEditing(true)}>
              {project.description || <span style={{ color: 'var(--color-muted-foreground)' }} className="italic">No description provided.</span>}
            </p>
          ) : (
            <textarea className="input-field min-h-[100px] text-sm" value={form.description || ''} onChange={e => setForm({...form, description: e.target.value})} />
          )}
        </div>

        {/* Related Tasks */}
        <div className="pt-4" style={{ borderTop: '1px solid var(--color-border)' }}>
          <h3 className="text-xs font-semibold uppercase tracking-wider mb-3 flex items-center gap-2" style={{ color: 'var(--color-muted-foreground)' }}>
            <CheckSquare size={12} /> Project Tasks ({tasksLoading ? '…' : projectTasks.length})
          </h3>
          {tasksLoading ? (
            <Loader2 size={14} className="animate-spin" style={{ color: 'var(--color-muted-foreground)' }} />
          ) : projectTasks.length === 0 ? (
            <p className="text-xs italic" style={{ color: 'var(--color-muted-foreground)' }}>No tasks linked to this project.</p>
          ) : (
            <div className="space-y-2">
              {projectTasks.map((t: any) => (
                <button key={t.id} onClick={() => navigate(`/tasks?id=${t.id}`)} className="flex items-center gap-3 p-2 rounded text-sm w-full text-left transition-colors hover:border-blue-300" style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}>
                  <div className={`w-3 h-3 rounded border-2 flex items-center justify-center shrink-0 ${t.status === 'Done' ? 'bg-emerald-500 border-emerald-500' : ''}`} style={t.status !== 'Done' ? { borderColor: 'var(--color-border)' } : {}} />
                  <span className={`flex-1 truncate ${t.status === 'Done' ? 'line-through opacity-60' : ''}`}>{t.title}</span>
                  <span className="text-[10px] font-medium" style={{ color: 'var(--color-muted-foreground)' }}>{t.status}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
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
