import { useState, useMemo } from 'react';
import { ChevronLeft, ChevronRight, FolderKanban, CheckSquare } from 'lucide-react';
import { useProjects, useTasks } from '../lib/hooks';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, addMonths, subMonths, isSameMonth, startOfWeek, endOfWeek } from 'date-fns';

export default function Calendar() {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const { projects } = useProjects();
  const { tasks } = useTasks();

  const calendarDays = useMemo(() => {
    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(currentMonth);
    const calStart = startOfWeek(monthStart);
    const calEnd = endOfWeek(monthEnd);
    return eachDayOfInterval({ start: calStart, end: calEnd });
  }, [currentMonth]);

  // Build event map by date
  const events = useMemo(() => {
    const map: Record<string, Array<{ type: 'project' | 'task'; title: string; color: string }>> = {};
    const addEvent = (dateStr: string | null, title: string, type: 'project' | 'task', color: string) => {
      if (!dateStr) return;
      const key = dateStr.split('T')[0];
      if (!map[key]) map[key] = [];
      map[key].push({ type, title, color });
    };
    projects.forEach(p => {
      addEvent(p.go_live_date, p.title, 'project', '#3b82f6');
      addEvent(p.start_date, p.title + ' (Start)', 'project', '#8b5cf6');
      addEvent(p.target_completion_date, p.title + ' (Target)', 'project', '#f59e0b');
    });
    tasks.forEach(t => addEvent(t.due_date, t.title, 'task', '#10b981'));
    return map;
  }, [projects, tasks]);

  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  return (
    <div className="h-full flex flex-col overflow-hidden" style={{ background: 'var(--color-surface-alt)' }}>
      <header className="h-[52px] flex items-center justify-between px-6 shrink-0" style={{ borderBottom: '1px solid var(--color-border)', background: 'var(--color-surface)' }}>
        <div className="flex items-center gap-4">
          <h1 className="font-semibold text-base">Calendar</h1>
          <div className="h-4 w-[1px] mx-2" style={{ background: 'var(--color-border)' }}></div>
          <div className="flex items-center gap-2">
            <button onClick={() => setCurrentMonth(subMonths(currentMonth, 1))} className="p-1 rounded transition-colors" style={{ color: 'var(--color-muted-foreground)' }}><ChevronLeft size={16} /></button>
            <span className="text-sm font-semibold min-w-[140px] text-center">{format(currentMonth, 'MMMM yyyy')}</span>
            <button onClick={() => setCurrentMonth(addMonths(currentMonth, 1))} className="p-1 rounded transition-colors" style={{ color: 'var(--color-muted-foreground)' }}><ChevronRight size={16} /></button>
          </div>
          <button onClick={() => setCurrentMonth(new Date())} className="text-xs font-medium px-2 py-0.5 rounded" style={{ background: 'var(--color-muted)', color: 'var(--color-muted-foreground)' }}>Today</button>
        </div>
        <div className="flex items-center gap-3 text-xs" style={{ color: 'var(--color-muted-foreground)' }}>
          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-blue-500" /> Go‑Live</span>
          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-violet-500" /> Start</span>
          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-amber-500" /> Target</span>
          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500" /> Task Due</span>
        </div>
      </header>

      <div className="flex-1 overflow-auto p-4">
        {/* Day headers */}
        <div className="grid grid-cols-7 mb-1">
          {dayNames.map(d => (
            <div key={d} className="text-center text-[11px] font-semibold uppercase tracking-wider py-2" style={{ color: 'var(--color-muted-foreground)' }}>{d}</div>
          ))}
        </div>
        {/* Calendar grid */}
        <div className="grid grid-cols-7 auto-rows-[minmax(100px,1fr)] gap-px rounded-xl overflow-hidden" style={{ background: 'var(--color-border)' }}>
          {calendarDays.map(day => {
            const key = format(day, 'yyyy-MM-dd');
            const dayEvents = events[key] || [];
            const isCurrentMonth = isSameMonth(day, currentMonth);
            const isToday = isSameDay(day, new Date());

            return (
              <div
                key={key}
                className="p-1.5 min-h-[100px] transition-colors"
                style={{
                  background: isToday ? 'var(--color-muted)' : 'var(--color-surface)',
                  opacity: isCurrentMonth ? 1 : 0.4,
                }}
              >
                <div className={`text-xs font-medium mb-1 ${isToday ? 'font-bold' : ''}`} style={{ color: isToday ? 'var(--color-primary)' : 'var(--color-muted-foreground)' }}>
                  {format(day, 'd')}
                </div>
                <div className="space-y-0.5">
                  {dayEvents.slice(0, 3).map((ev, i) => (
                    <div key={i} className="text-[10px] leading-tight px-1 py-0.5 rounded truncate font-medium" style={{ background: ev.color + '18', color: ev.color }}>
                      {ev.type === 'project' ? <FolderKanban size={9} className="inline mr-0.5" /> : <CheckSquare size={9} className="inline mr-0.5" />}
                      {ev.title}
                    </div>
                  ))}
                  {dayEvents.length > 3 && (
                    <div className="text-[9px] font-medium pl-1" style={{ color: 'var(--color-muted-foreground)' }}>+{dayEvents.length - 3} more</div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
