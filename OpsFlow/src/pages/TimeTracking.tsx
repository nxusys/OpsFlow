import React, { useState } from 'react';
import { useTimeEntries, useTasks } from '../lib/hooks';
import { format } from 'date-fns';
import { Loader2 } from 'lucide-react';

export default function TimeTracking() {
  const { entries, loading, logTime } = useTimeEntries();
  const { tasks, loading: tasksLoading } = useTasks();
  
  const [form, setForm] = useState({ task_id: '', hours: '', notes: '' });
  const [submitting, setSubmitting] = useState(false);

  // Flatten tasks recursively so we can list subtasks in the dropdown too
  const allTasks: any[] = [];
  const flatten = (arr: any[]) => {
    for (const t of arr) {
      allTasks.push(t);
      if (t.subtasks) flatten(t.subtasks);
    }
  };
  flatten(tasks);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.task_id || !form.hours) return;
    setSubmitting(true);
    await logTime({
      task_id: form.task_id,
      hours: parseFloat(form.hours),
      notes: form.notes || null,
      date: new Date().toISOString().split('T')[0],
      user_id: undefined
    });
    setForm({ task_id: '', hours: '', notes: '' });
    setSubmitting(false);
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto w-full p-8 overflow-y-auto h-full custom-scrollbar">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Time Tracking</h1>
          <p className="mt-1 text-sm" style={{ color: 'var(--color-muted-foreground)' }}>Log hours against specific tasks.</p>
        </div>
      </div>

      <div className="p-6 rounded-xl" style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', boxShadow: 'var(--shadow-soft)' }}>
        <h3 className="font-semibold mb-4 text-[13px] uppercase tracking-wider" style={{ color: 'var(--color-muted-foreground)' }}>Log Time Entry</h3>
        <form onSubmit={handleSubmit} className="grid gap-4 md:grid-cols-[1fr_100px_minmax(200px,1fr)_auto] items-end">
          <div>
            <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--color-muted-foreground)' }}>Select Target Task</label>
            <select required disabled={tasksLoading} className="input-field" value={form.task_id} onChange={e => setForm({...form, task_id: e.target.value})}>
              <option value="">Select a task...</option>
              {allTasks.map(t => (
                <option key={t.id} value={t.id}>{t.project ? `[${t.project.title}] ` : ''}{t.title}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--color-muted-foreground)' }}>Hours</label>
            <input required type="number" min="0.25" max="24" step="0.25" className="input-field" placeholder="0.00" value={form.hours} onChange={e => setForm({...form, hours: e.target.value})} />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--color-muted-foreground)' }}>Description Context</label>
            <input type="text" className="input-field" placeholder="Brief notes..." value={form.notes} onChange={e => setForm({...form, notes: e.target.value})} />
          </div>
          <div>
            <button type="submit" disabled={submitting || tasksLoading} className="btn-primary w-full h-[38px] px-6">
              {submitting ? <Loader2 size={16} className="animate-spin" /> : 'Log'}
            </button>
          </div>
        </form>
      </div>

      <div>
        <h3 className="font-medium text-[11px] mb-3 uppercase tracking-wider" style={{ color: 'var(--color-muted-foreground)' }}>Recent Activity Logs</h3>
        <div className="rounded-xl overflow-hidden" style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', boxShadow: 'var(--shadow-soft)' }}>
          {loading ? (
             <div className="p-8 flex items-center justify-center"><Loader2 className="animate-spin" style={{ color: 'var(--color-muted-foreground)' }} /></div>
          ) : entries.length === 0 ? (
             <div className="p-8 text-center text-sm" style={{ color: 'var(--color-muted-foreground)' }}>No time entries recorded for this workspace.</div>
          ) : (
             <div className="divide-y" style={{ borderColor: 'var(--color-border)' }}>
               {entries.map(e => (
                 <div key={e.id} className="p-4 flex items-center justify-between text-sm group transition-colors" style={{ background: 'transparent' }}>
                   <div className="flex flex-col gap-0.5">
                     <span className="font-medium">{e.task?.title || 'Unknown Task'}</span>
                     <div className="flex items-center gap-2 text-xs" style={{ color: 'var(--color-muted-foreground)' }}>
                        <span>{format(new Date(e.date), 'MMMM d, yyyy')}</span>
                        {e.notes && (
                           <>
                             <span className="opacity-30">•</span>
                             <span className="truncate max-w-[300px]">{e.notes}</span>
                           </>
                        )}
                     </div>
                   </div>
                   <div className="font-mono bg-blue-50 text-blue-700 font-semibold border border-blue-100 px-2 py-1 rounded text-xs">
                     {e.hours.toFixed(2)}h
                   </div>
                 </div>
               ))}
             </div>
          )}
        </div>
      </div>
    </div>
  );
}
