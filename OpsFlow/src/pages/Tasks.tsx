import React, { useState, useMemo, useEffect } from 'react';
import { List, KanbanSquare, ArrowRight, CornerDownRight, Plus, MapPin, Clock, Activity, X, Loader2, FolderKanban, Edit2, Save, ArrowUpDown, ChevronDown, Filter } from 'lucide-react';
import { useTasks, useProjects, useTeams } from '../lib/hooks';
import { format } from 'date-fns';
import { useSearchParams, useNavigate } from 'react-router-dom';

type SortField = 'title' | 'status' | 'priority' | 'due_date';
type SortDir = 'asc' | 'desc';
const PRIORITY_ORDER: Record<string, number> = { Critical: 0, High: 1, Medium: 2, Low: 3 };

export default function Tasks() {
  const [activeView, setActiveView] = useState<'Table' | 'Board'>('Table');
  const { tasks, loading, convertTaskToProject, createTask, updateTask } = useTasks();
  const { projects } = useProjects();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const urlId = searchParams.get('id');
  const [selectedId, setSelectedId] = useState<string | null>(urlId);
  const [forceEditMode, setForceEditMode] = useState<boolean>(false);

  useEffect(() => {
    if (urlId) {
      setSelectedId(urlId);
    }
  }, [urlId]);

  const [converting, setConverting] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [subtaskParentId, setSubtaskParentId] = useState<string | null>(null);

  // Filters
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterPriority, setFilterPriority] = useState<string>('all');
  const [showFilters, setShowFilters] = useState(false);
  // Sort
  const [sortField, setSortField] = useState<SortField>('title');
  const [sortDir, setSortDir] = useState<SortDir>('asc');
  // Group
  const [groupBy, setGroupBy] = useState<'project' | 'status' | 'priority' | 'none'>('project');

  const toggleSort = (field: SortField) => {
    if (sortField === field) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortField(field); setSortDir('asc'); }
  };

  const selected = React.useMemo(() => {
    if (!selectedId) return null;
    let found = tasks.find(t => t.id === selectedId);
    if (!found) {
      for (const t of tasks) {
        found = t.subtasks?.find(s => s.id === selectedId);
        if (found) break;
      }
    }
    return found || null;
  }, [tasks, selectedId]);

  const handleConvert = async () => {
    if (!selected) return;
    setConverting(true);
    await convertTaskToProject(selected);
    setConverting(false);
    handleCloseDrawer();
  };

  const handleCloseDrawer = () => {
    setSelectedId(null);
    setForceEditMode(false);
    if (searchParams.has('id')) {
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete('id');
      setSearchParams(nextParams);
    }
  };

  const filtered = useMemo(() => {
    let list = [...tasks];
    if (filterStatus !== 'all') list = list.filter(t => t.status === filterStatus);
    if (filterPriority !== 'all') list = list.filter(t => t.priority === filterPriority);
    list.sort((a, b) => {
      let cmp = 0;
      if (sortField === 'title') cmp = a.title.localeCompare(b.title);
      else if (sortField === 'priority') cmp = (PRIORITY_ORDER[a.priority] ?? 4) - (PRIORITY_ORDER[b.priority] ?? 4);
      else if (sortField === 'status') cmp = a.status.localeCompare(b.status);
      else if (sortField === 'due_date') cmp = (a.due_date || '').localeCompare(b.due_date || '');
      return sortDir === 'desc' ? -cmp : cmp;
    });
    return list;
  }, [tasks, filterStatus, filterPriority, sortField, sortDir]);

  const grouped = useMemo(() => {
    if (groupBy === 'none') return [{ key: '', items: filtered }];
    const map: Record<string, typeof filtered> = {};
    filtered.forEach(t => {
      let gk = '';
      if (groupBy === 'project') gk = t.project?.title || 'No Project';
      else if (groupBy === 'status') gk = t.status;
      else if (groupBy === 'priority') gk = t.priority;
      if (!map[gk]) map[gk] = [];
      map[gk].push(t);
    });
    return Object.entries(map).sort(([a], [b]) => a.localeCompare(b)).map(([key, items]) => ({ key, items }));
  }, [filtered, groupBy]);

  const SortHeader = ({ field, children }: { field: SortField; children: React.ReactNode }) => (
    <th className="px-5 py-2.5 font-medium cursor-pointer select-none" onClick={() => toggleSort(field)}>
      <span className="inline-flex items-center gap-1">{children} <ArrowUpDown size={10} style={{ opacity: sortField === field ? 1 : 0.3 }} /></span>
    </th>
  );

  return (
    <div className="h-full flex flex-col relative w-full overflow-hidden">
      <header className="h-[52px] flex items-center justify-between px-6 shrink-0" style={{ borderBottom: '1px solid var(--color-border)', background: 'var(--color-surface)' }}>
        <div className="flex items-center gap-4">
          <h1 className="font-semibold text-base whitespace-nowrap">My Tasks</h1>
          <div className="h-4 w-[1px] mx-2" style={{ background: 'var(--color-border)' }}></div>
          <div className="flex items-center gap-1.5 overflow-x-auto custom-scrollbar">
            <ViewTab active={activeView === 'Table'} onClick={() => setActiveView('Table')} icon={<List size={14}/>} label="List" />
            <ViewTab active={activeView === 'Board'} onClick={() => setActiveView('Board')} icon={<KanbanSquare size={14}/>} label="Board" />
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0 ml-4">
          <button onClick={() => setShowFilters(!showFilters)} className="flex items-center gap-1 text-sm px-2 py-1 rounded transition-colors hover:bg-muted/50" style={{ color: 'var(--color-muted-foreground)' }}><Filter size={14} /> Filter</button>
          <div className="relative group">
            <button className="flex items-center gap-1 text-sm px-2 py-1 rounded transition-colors hover:bg-muted/50" style={{ color: 'var(--color-muted-foreground)' }}>Group <ChevronDown size={12} /></button>
            <div className="hidden group-hover:block absolute right-0 top-full z-50 py-1 rounded-md min-w-[130px]" style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', boxShadow: 'var(--shadow-premium)' }}>
              {(['project', 'status', 'priority', 'none'] as const).map(g => (
                <button key={g} onClick={() => setGroupBy(g)} className={`w-full text-left px-3 py-1.5 text-sm hover:bg-muted/50 ${groupBy === g ? 'font-semibold' : ''}`}>{g === 'none' ? 'No Grouping' : g.charAt(0).toUpperCase() + g.slice(1)}</button>
              ))}
            </div>
          </div>
          <button onClick={() => setShowForm(true)} className="btn-primary py-1 h-7">Add Task <Plus size={14} className="ml-1"/></button>
        </div>
      </header>

      {showFilters && (
        <div className="flex items-center gap-4 px-6 py-2 text-sm" style={{ borderBottom: '1px solid var(--color-border)', background: 'var(--color-surface-alt)' }}>
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium" style={{ color: 'var(--color-muted-foreground)' }}>Status:</span>
            <select className="input-field h-7 w-auto text-xs" value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
              <option value="all">All</option>
              <option>Todo</option><option>In Progress</option><option>Review</option><option>Blocked</option><option>Done</option>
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

      {(showForm || subtaskParentId) && (
        <CreateTaskForm
          projects={projects}
          parentId={subtaskParentId}
          onClose={() => { setShowForm(false); setSubtaskParentId(null); }}
          onCreate={createTask}
        />
      )}

      <div className="flex-1 flex overflow-hidden" style={{ background: 'var(--color-surface-alt)' }}>
        <div className="flex-1 p-6 overflow-auto">
          {loading ? (
            <div className="flex justify-center p-10"><Loader2 className="animate-spin" style={{ color: 'var(--color-muted-foreground)' }} /></div>
          ) : filtered.length === 0 ? (
            <div className="text-center p-20" style={{ color: 'var(--color-muted-foreground)' }}>No tasks match your filters.</div>
          ) : activeView === 'Table' ? (
            <div className="card overflow-hidden">
              <table className="w-full text-left text-sm">
                <thead className="text-xs font-medium" style={{ background: 'var(--color-surface-alt)', color: 'var(--color-muted-foreground)', borderBottom: '1px solid var(--color-border)' }}>
                  <tr>
                    <SortHeader field="title">Task Name</SortHeader>
                    <th className="px-5 py-2.5 font-medium">Project</th>
                    <SortHeader field="status">Status</SortHeader>
                    <SortHeader field="priority">Priority</SortHeader>
                    <SortHeader field="due_date">Due Date</SortHeader>
                    <th className="px-5 py-2.5 font-medium w-[60px]"></th>
                  </tr>
                </thead>
                <tbody>
                  {grouped.map(group => (
                    <React.Fragment key={group.key}>
                      {group.key && (
                        <tr><td colSpan={6} className="px-5 py-2 text-xs font-semibold uppercase tracking-wider" style={{ background: 'var(--color-muted)', color: 'var(--color-muted-foreground)' }}>
                          <FolderKanban size={12} className="inline mr-1.5 align-text-bottom opacity-60" /> {group.key}
                        </td></tr>
                      )}
                      {group.items.map(t => (
                        <React.Fragment key={t.id}>
                          <tr className="group cursor-pointer transition-colors hover:opacity-90"
                              style={{ background: selectedId === t.id ? 'var(--color-surface-hover)' : 'transparent' }}
                              onClick={() => { setSelectedId(t.id); setForceEditMode(false); }}
                              onDoubleClick={() => { setSelectedId(t.id); setForceEditMode(true); }}>
                            <td className="px-5 py-3 font-medium flex items-center gap-2 pl-8">
                              <button onClick={(e) => { e.stopPropagation(); updateTask(t.id, { status: t.status === 'Done' ? 'Todo' : 'Done' }); }} className="shrink-0 flex items-center justify-center w-4 h-4 rounded-full border-2 transition-colors" style={t.status === 'Done' ? { borderColor: '#10b981', background: '#10b981' } : { borderColor: 'var(--color-border)' }}>
                                {t.status === 'Done' && <div className="w-1.5 h-1.5 bg-white rounded-sm shrink-0" />}
                              </button>
                              <span className={t.status === 'Done' ? 'line-through opacity-60' : ''}>{t.title}</span>
                            </td>
                            <td className="px-5 py-3 text-xs">
                              {t.project ? (
                                <button onClick={(e) => { e.stopPropagation(); navigate(`/projects?id=${t.project?.id}`); }} className="hover:underline hover:text-blue-500 italic" style={{ color: 'var(--color-muted-foreground)' }}>
                                  {t.project.title}
                                </button>
                              ) : <span className="italic" style={{ color: 'var(--color-muted-foreground)' }}>—</span>}
                            </td>
                            <td className="px-5 py-3 text-xs" onClick={(e) => e.stopPropagation()}>
                              <select className="input-field h-7 py-0 text-xs w-auto bg-transparent border-transparent hover:border-border cursor-pointer select-none" value={t.status} onChange={e => updateTask(t.id, { status: e.target.value as any })}>
                                <option>Todo</option><option>In Progress</option><option>Review</option><option>Blocked</option><option>Done</option>
                              </select>
                            </td>
                            <td className="px-5 py-3 text-xs" onClick={(e) => e.stopPropagation()}>
                              <select className={`input-field h-7 py-0 text-xs w-auto bg-transparent border-transparent hover:border-border cursor-pointer select-none ${t.priority === 'Critical' ? 'text-red-600 font-bold' : ''}`} value={t.priority} onChange={e => updateTask(t.id, { priority: e.target.value as any })}>
                                <option>Low</option><option>Medium</option><option>High</option><option>Critical</option>
                              </select>
                            </td>
                            <td className="px-5 py-3 text-xs font-medium" onClick={(e) => e.stopPropagation()}>
                              <input type="date" className={`input-field h-7 py-0 text-xs w-auto bg-transparent border-transparent hover:border-border cursor-pointer ${(t.due_date && new Date(t.due_date) < new Date() && t.status !== 'Done') ? 'text-red-500' : ''}`} style={!(t.due_date && new Date(t.due_date) < new Date() && t.status !== 'Done') ? { color: 'var(--color-muted-foreground)' } : {}} value={t.due_date || ''} onChange={e => updateTask(t.id, { due_date: e.target.value || null })} />
                            </td>
                            <td className="px-5 py-3">
                              {t.status !== 'Done' && (
                                <button onClick={(e) => { e.stopPropagation(); setSubtaskParentId(t.id); }} className="opacity-0 group-hover:opacity-100 p-1 text-xs rounded transition-all hover:bg-muted" style={{ color: 'var(--color-muted-foreground)' }}>
                                  <Plus size={14}/>
                                </button>
                              )}
                            </td>
                          </tr>
                          {t.subtasks?.map(s => (
                            <tr key={s.id}
                                className="cursor-pointer transition-colors hover:opacity-90"
                                style={{ background: selectedId === s.id ? 'var(--color-surface-hover)' : 'var(--color-surface-alt)' }}
                                onClick={() => { setSelectedId(s.id); setForceEditMode(false); }}
                                onDoubleClick={() => { setSelectedId(s.id); setForceEditMode(true); }}>
                              <td className="px-5 py-2 pl-14 flex items-center gap-2 text-[13px]" style={{ color: 'var(--color-muted-foreground)' }}>
                                <CornerDownRight size={14} className="opacity-40 shrink-0" />
                                <button onClick={(e) => { e.stopPropagation(); updateTask(s.id, { status: s.status === 'Done' ? 'Todo' : 'Done' }); }} className="shrink-0 flex items-center justify-center w-3 h-3 rounded-sm border transition-colors" style={s.status === 'Done' ? { borderColor: '#10b981', background: '#10b981' } : { borderColor: 'var(--color-border)' }}>
                                </button>
                                <span className={`truncate ${s.status === 'Done' ? 'line-through opacity-60' : ''}`}>{s.title}</span>
                              </td>
                              <td className="px-5 py-2"></td>
                              <td className="px-5 py-2 text-xs" onClick={(e) => e.stopPropagation()}>
                                <select className="input-field h-7 py-0 text-xs w-auto bg-transparent border-transparent hover:border-border cursor-pointer select-none" value={s.status} onChange={e => updateTask(s.id, { status: e.target.value as any })}>
                                  <option>Todo</option><option>In Progress</option><option>Review</option><option>Blocked</option><option>Done</option>
                                </select>
                              </td>
                              <td className="px-5 py-2 text-xs" onClick={(e) => e.stopPropagation()}>
                                <select className="input-field h-7 py-0 text-xs w-auto bg-transparent border-transparent hover:border-border cursor-pointer select-none" value={s.priority} onChange={e => updateTask(s.id, { priority: e.target.value as any })}>
                                  <option>Low</option><option>Medium</option><option>High</option><option>Critical</option>
                                </select>
                              </td>
                              <td className="px-5 py-2 text-xs" style={{ color: 'var(--color-muted-foreground)' }}>—</td>
                              <td></td>
                            </tr>
                          ))}
                        </React.Fragment>
                      ))}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <BoardView tasks={filtered} selectedId={selectedId} onSelect={(id, edit) => { setSelectedId(id); setForceEditMode(edit); }} onUpdate={updateTask} />
          )}
        </div>

        {selected && (
          <TaskDrawer
            key={selected.id}
            task={selected}
            initiallyEditing={forceEditMode}
            onClose={handleCloseDrawer}
            onUpdate={updateTask}
            onConvert={handleConvert}
            converting={converting}
          />
        )}
      </div>
    </div>
  );
}

function BoardView({ tasks, selectedId, onSelect, onUpdate }: { tasks: any[]; selectedId: string | null; onSelect: (id: string, edit: boolean) => void; onUpdate: (id: string, fields: any) => Promise<any> }) {
  const statuses = ['Todo', 'In Progress', 'Review', 'Blocked', 'Done'];

  const handleDragStart = (e: React.DragEvent, id: string) => {
    e.dataTransfer.setData('taskId', id);
    e.currentTarget.classList.add('opacity-50');
  };
  const handleDragEnd = (e: React.DragEvent) => {
    e.currentTarget.classList.remove('opacity-50');
  };
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault(); // Necessary to allow dropping
  };
  const handleDrop = (e: React.DragEvent, status: string) => {
    const id = e.dataTransfer.getData('taskId');
    if (id) {
      onUpdate(id, { status });
    }
  };

  return (
    <div className="flex gap-4 overflow-x-auto pb-4 h-full">
      {statuses.map(status => {
        const items = tasks.filter(t => t.status === status);
        return (
          <div key={status} className="w-[280px] shrink-0 flex flex-col rounded-xl p-2 transition-colors" style={{ background: 'var(--color-surface-alt)' }} onDragOver={handleDragOver} onDrop={(e) => handleDrop(e, status)}>
            <div className="mb-3 px-2 flex items-center justify-between">
              <h3 className="text-[13px] font-semibold">{status} <span className="font-normal" style={{ color: 'var(--color-muted-foreground)' }}>{items.length}</span></h3>
            </div>
            <div className="flex-1 space-y-2 overflow-y-auto custom-scrollbar px-1">
              {items.map(t => (
                <div key={t.id}
                     draggable
                     onDragStart={(e) => handleDragStart(e, t.id)}
                     onDragEnd={handleDragEnd}
                     onClick={() => onSelect(t.id, false)}
                     onDoubleClick={() => onSelect(t.id, true)}
                     className="p-3 rounded-lg cursor-pointer transition-all hover:opacity-90 active:cursor-grabbing" style={{
                  background: 'var(--color-surface)',
                  border: `1px solid ${selectedId === t.id ? 'var(--color-primary)' : 'var(--color-border)'}`,
                  boxShadow: 'var(--shadow-soft)',
                }}>
                  <div className="flex justify-between items-start mb-1.5">
                    <span className={`text-[10px] uppercase font-bold px-1.5 py-0.5 rounded ${t.priority === 'Critical' ? 'bg-red-100 text-red-700' : ''}`} style={t.priority !== 'Critical' ? { background: 'var(--color-muted)', color: 'var(--color-muted-foreground)' } : {}}>{t.priority}</span>
                    {t.team && <span className="text-[10px] truncate max-w-[80px]" style={{ color: 'var(--color-muted-foreground)' }}>{t.team.name}</span>}
                  </div>
                  <p className={`text-sm font-medium leading-tight mb-2 ${t.status === 'Done' ? 'line-through opacity-60' : ''}`}>{t.title}</p>
                  <div className="text-xs flex items-center justify-between" style={{ color: 'var(--color-muted-foreground)' }}>
                    <span>{t.project ? t.project.title : '—'}</span>
                    <span className={t.due_date && new Date(t.due_date) < new Date() && t.status !== 'Done' ? 'text-red-500 font-medium' : ''}>{t.due_date ? format(new Date(t.due_date), 'MMM d') : 'No due date'}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function ViewTab({ active, onClick, icon, label }: any) {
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

function CreateTaskForm({ projects, parentId, onClose, onCreate }: any) {
  const [form, setForm] = useState({ title: '', status: 'Todo', priority: 'Medium', parent_project_id: '', team_id: '' });
  const [submitting, setSubmitting] = useState(false);
  const { teams } = useTeams();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    setSubmitting(true);
    await onCreate({ ...form, parent_task_id: parentId, parent_project_id: form.parent_project_id || null, team_id: form.team_id || null });
    setSubmitting(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/30 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <form onClick={e => e.stopPropagation()} onSubmit={handleSubmit} className="rounded-xl w-full max-w-sm p-6 space-y-4" style={{ background: 'var(--color-surface)', boxShadow: 'var(--shadow-premium)' }}>
        <h2 className="font-semibold text-base">{parentId ? 'New Subtask' : 'New Task'}</h2>
        <div>
          <label className="block text-xs font-medium mb-1" style={{ color: 'var(--color-muted-foreground)' }}>Title</label>
          <input className="input-field" autoFocus value={form.title} onChange={e => setForm({...form, title: e.target.value})} placeholder="Define schema..." required />
        </div>
        {!parentId && (
          <div>
            <label className="block text-xs font-medium mb-1" style={{ color: 'var(--color-muted-foreground)' }}>Associated Project</label>
            <select className="input-field" value={form.parent_project_id} onChange={e => setForm({...form, parent_project_id: e.target.value})}>
              <option value="">No Project</option>
              {projects.map((p: any) => <option key={p.id} value={p.id}>{p.title}</option>)}
            </select>
          </div>
        )}
        <div>
          <label className="block text-xs font-medium mb-1" style={{ color: 'var(--color-muted-foreground)' }}>Assigned Team</label>
          <select className="input-field" value={form.team_id} onChange={e => setForm({...form, team_id: e.target.value})}>
            <option value="">Specific User</option>
            {teams.map((t: any) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </div>
        <div className="flex gap-3 pt-2">
          <button type="button" onClick={onClose} className="btn-secondary flex-1">Cancel</button>
          <button type="submit" disabled={submitting} className="btn-primary flex-1">{submitting ? 'Creating...' : 'Create'}</button>
        </div>
      </form>
    </div>
  );
}

function TaskDrawer({ task, initiallyEditing, onClose, onUpdate, onConvert, converting }: any) {
  const [isEditing, setIsEditing] = useState(initiallyEditing);
  const [form, setForm] = useState(task);
  const [saving, setSaving] = useState(false);
  const { projects } = useProjects();
  const { teams } = useTeams();
  const navigate = useNavigate();

  const handleSave = async () => {
    setSaving(true);
    await onUpdate(task.id, {
      title: form.title, description: form.description, status: form.status,
      priority: form.priority, due_date: form.due_date, parent_project_id: form.parent_project_id || null, team_id: form.team_id || null
    });
    setSaving(false);
    setIsEditing(false);
  };

  return (
    <div className="w-[450px] flex flex-col shrink-0 relative z-20 transition-colors" style={{ background: 'var(--color-surface)', borderLeft: '1px solid var(--color-border)' }}>
      <header className="h-[52px] flex items-center justify-between px-5 shrink-0" style={{ borderBottom: '1px solid var(--color-border)', background: 'var(--color-surface-alt)' }}>
        <span className="font-mono text-xs font-semibold" style={{ color: 'var(--color-muted-foreground)' }}>{task.id.split('-')[0]}-{task.id.split('-')[1]?.substring(0,4)}</span>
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
        {!task.parent_task_id && !isEditing ? (
          <div className="flex items-center justify-between mb-4">
             <div className="flex items-center gap-2 text-xs" style={{ color: 'var(--color-muted-foreground)' }}>
               <MapPin size={12}/> Project: 
               {task.project ? <button onClick={() => navigate(`/projects?id=${task.project.id}`)} className="hover:underline hover:text-blue-500 font-medium">{task.project.title}</button> : 'None'}
             </div>
             {task.team && <span className="text-xs font-medium px-2 py-0.5 rounded" style={{ background: 'var(--color-muted)', color: 'var(--color-muted-foreground)' }}>{task.team.name}</span>}
          </div>
        ) : task.parent_task_id && !isEditing ? (
          <div className="flex items-center gap-2 mb-4 text-xs" style={{ color: 'var(--color-muted-foreground)' }}>
            <CornerDownRight size={12}/> Subtask linkage active
          </div>
        ) : null}
        
        {!isEditing ? (
          <h2 className="text-lg font-semibold leading-tight mb-6" onDoubleClick={() => setIsEditing(true)}>{task.title}</h2>
        ) : (
          <input className="input-field text-lg font-semibold mb-6 font-sans" value={form.title} onChange={e => setForm({...form, title: e.target.value})} />
        )}

        <div className="space-y-4 mb-6 p-4 rounded-xl" style={{ background: 'var(--color-surface-alt)', border: '1px solid var(--color-border)' }}>
          {isEditing && !task.parent_task_id && (
            <div className="grid grid-cols-[120px_1fr] items-center text-sm">
              <span className="font-medium flex items-center gap-2" style={{ color: 'var(--color-muted-foreground)' }}><FolderKanban size={14}/> Project</span>
              <select className="input-field h-7 text-xs w-full" value={form.parent_project_id || ''} onChange={e => setForm({...form, parent_project_id: e.target.value})}>
                <option value="">None</option>
                {projects.map((p: any) => <option key={p.id} value={p.id}>{p.title}</option>)}
              </select>
            </div>
          )}
          {isEditing && (
            <div className="grid grid-cols-[120px_1fr] items-center text-sm">
              <span className="font-medium flex items-center gap-2" style={{ color: 'var(--color-muted-foreground)' }}>Assigned Team</span>
              <select className="input-field h-7 text-xs w-full" value={form.team_id || ''} onChange={e => setForm({...form, team_id: e.target.value})}>
                <option value="">Unassigned</option>
                {teams.map((t: any) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </div>
          )}
          <div className="grid grid-cols-[120px_1fr] items-center text-sm">
            <span className="font-medium flex items-center gap-2" style={{ color: 'var(--color-muted-foreground)' }}><Clock size={14}/> Due Date</span>
            {!isEditing ? (
              <span className="font-medium">{task.due_date ? format(new Date(task.due_date), 'PPP') : 'None'}</span>
            ) : (
              <input type="date" className="input-field h-7 text-xs" value={form.due_date || ''} onChange={e => setForm({...form, due_date: e.target.value})} />
            )}
          </div>
          <div className="grid grid-cols-[120px_1fr] items-center text-sm">
            <span className="font-medium flex items-center gap-2" style={{ color: 'var(--color-muted-foreground)' }}><Activity size={14}/> Status</span>
            {!isEditing ? (
              <span className="font-medium">{task.status}</span>
            ) : (
              <select className="input-field h-7 text-xs w-auto" value={form.status} onChange={e => setForm({...form, status: e.target.value})}>
                <option>Todo</option><option>In Progress</option><option>Review</option><option>Blocked</option><option>Done</option>
              </select>
            )}
          </div>
          <div className="grid grid-cols-[120px_1fr] items-center text-sm">
            <span className="font-medium flex items-center gap-2" style={{ color: 'var(--color-muted-foreground)' }}>Priority</span>
            {!isEditing ? (
              <span className="font-medium">{task.priority}</span>
            ) : (
              <select className="input-field h-7 text-xs w-auto" value={form.priority} onChange={e => setForm({...form, priority: e.target.value})}>
                <option>Low</option><option>Medium</option><option>High</option><option>Critical</option>
              </select>
            )}
          </div>
        </div>

        <div className="py-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider mb-3" style={{ color: 'var(--color-muted-foreground)' }}>Description</h3>
          {!isEditing ? (
            <p className="text-sm leading-relaxed p-3 rounded-lg min-h-[60px] whitespace-pre-wrap" style={{ background: 'var(--color-muted)', border: '1px solid var(--color-border)' }} onDoubleClick={() => setIsEditing(true)}>
              {task.description || <span style={{ color: 'var(--color-muted-foreground)' }} className="italic">No description provided.</span>}
            </p>
          ) : (
            <textarea className="input-field min-h-[100px] text-sm" value={form.description || ''} onChange={e => setForm({...form, description: e.target.value})} />
          )}
        </div>

        {!task.parent_task_id && task.subtasks && task.subtasks.length > 0 && !isEditing && (
          <div className="py-4 mt-6" style={{ borderTop: '1px solid var(--color-border)' }}>
            <h3 className="text-xs font-semibold uppercase tracking-wider mb-3" style={{ color: 'var(--color-muted-foreground)' }}>Linked Subtasks ({task.subtasks.length})</h3>
            <div className="space-y-2">
              {task.subtasks.map((sub: any) => (
                <div key={sub.id} className="flex items-center gap-3 p-2 rounded text-sm" style={{ background: 'var(--color-surface-alt)', border: '1px solid var(--color-border)' }}>
                  <div className={`w-3 h-3 rounded border-2 flex items-center justify-center ${sub.status === 'Done' ? 'bg-emerald-500 border-emerald-500' : ''}`} style={sub.status !== 'Done' ? { borderColor: 'var(--color-border)' } : {}} />
                  <span className={sub.status === 'Done' ? 'line-through opacity-60' : ''}>{sub.title}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {!isEditing && (
        <div className="p-5 flex flex-col gap-3 sticky bottom-0" style={{ background: 'var(--color-surface-alt)', borderTop: '1px solid var(--color-border)' }}>
          <button disabled={converting} onClick={onConvert} className="btn-secondary w-full flex items-center justify-center gap-2 py-2 text-sm disabled:opacity-50">
            {converting ? 'Converting...' : 'Promote to Project'} <ArrowRight size={14}/>
          </button>
        </div>
      )}
    </div>
  );
}
