import { Outlet, NavLink } from 'react-router-dom';
import { LayoutDashboard, Inbox, FolderKanban, CheckSquare, Clock, Settings, Search, ChevronDown, Users, Calendar, Loader2, Moon, Sun } from 'lucide-react';
import { useWorkspace } from '../../lib/WorkspaceContext';
import { useTheme } from '../../lib/ThemeProvider';

export default function Shell() {
  const { workspace, workspaces, setWorkspaceId, loading } = useWorkspace();
  const { theme, toggleTheme } = useTheme();

  if (loading) {
    return (
      <div className="h-screen w-full flex items-center justify-center" style={{ background: 'var(--color-background)' }}>
        <div className="flex flex-col items-center gap-3">
          <Loader2 size={24} className="animate-spin" style={{ color: 'var(--color-muted-foreground)' }} />
          <span className="text-sm font-medium" style={{ color: 'var(--color-muted-foreground)' }}>Loading workspace…</span>
        </div>
      </div>
    );
  }

  if (!workspace) {
    return (
      <div className="h-screen w-full flex items-center justify-center" style={{ background: 'var(--color-background)' }}>
        <div className="text-center max-w-md">
          <h2 className="text-lg font-semibold mb-2">No Workspace Found</h2>
          <p className="text-sm mb-4" style={{ color: 'var(--color-muted-foreground)' }}>
            Create your first workspace to get started with OpsFlow. You can do this from the Supabase dashboard or the setup flow.
          </p>
        </div>
      </div>
    );
  }

  const initial = workspace.name.charAt(0).toUpperCase();

  return (
    <div className="flex h-screen w-full overflow-hidden text-sm" style={{ background: 'var(--color-background)', color: 'var(--color-foreground)' }}>
      {/* Sidebar */}
      <aside className="w-[260px] flex flex-col shrink-0 transition-colors" style={{ background: 'var(--color-sidebar-bg)', borderRight: '1px solid var(--color-border)' }}>

        {/* Workspace Switcher */}
        <div className="h-12 px-3 flex items-center justify-between cursor-pointer transition-colors group relative" style={{ borderBottom: '1px solid var(--color-border)' }}>
          <div className="flex items-center gap-2 overflow-hidden">
            <div className="w-5 h-5 rounded flex items-center justify-center font-semibold text-[10px]" style={{ background: 'var(--color-primary)', color: 'var(--color-primary-foreground)' }}>
              {initial}
            </div>
            <span className="font-medium truncate">{workspace.name}</span>
          </div>
          <ChevronDown size={14} style={{ color: 'var(--color-muted-foreground)' }} />
          {/* Dropdown */}
          {workspaces.length > 1 && (
            <div className="hidden group-hover:block absolute top-full left-0 w-full rounded-b-md z-50" style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', boxShadow: 'var(--shadow-premium)' }}>
              {workspaces.filter(w => w.id !== workspace.id).map(w => (
                <button key={w.id} onClick={() => setWorkspaceId(w.id)} className="w-full text-left px-3 py-2 text-sm transition-colors hover:opacity-80">
                  {w.name}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Search */}
        <div className="px-3 py-3">
          <button className="flex items-center gap-2 w-full px-2 py-1.5 rounded-md transition-colors text-left" style={{ color: 'var(--color-muted-foreground)' }}>
            <Search size={14} />
            <span className="font-medium">Search…</span>
            <kbd className="ml-auto text-[10px] font-sans rounded px-1" style={{ border: '1px solid var(--color-border)', background: 'var(--color-surface)', color: 'var(--color-muted-foreground)' }}>⌘K</kbd>
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-2 space-y-5 custom-scrollbar">
          <div>
            <div className="px-3 text-[11px] font-semibold uppercase tracking-wider mb-1" style={{ color: 'var(--color-muted-foreground)' }}>Workspace</div>
            <NavItem to="/" icon={<LayoutDashboard size={16} />} label="Overview" end />
            <NavItem to="/requests" icon={<Inbox size={16} />} label="Intake Requests" />
            <NavItem to="/projects" icon={<FolderKanban size={16} />} label="Projects" />
            <NavItem to="/tasks" icon={<CheckSquare size={16} />} label="My Tasks" />
            <NavItem to="/calendar" icon={<Calendar size={16} />} label="Calendar" />
          </div>
          <div>
            <div className="px-3 text-[11px] font-semibold uppercase tracking-wider mb-1" style={{ color: 'var(--color-muted-foreground)' }}>Operations</div>
            <NavItem to="/teams" icon={<Users size={16} />} label="Teams" />
            <NavItem to="/time" icon={<Clock size={16} />} label="Time Tracking" />
          </div>
        </nav>

        <div className="p-2 mt-auto space-y-1" style={{ borderTop: '1px solid var(--color-border)' }}>
          <NavItem to="/settings" icon={<Settings size={16} />} label="Settings" />
          <button onClick={toggleTheme} className="w-full flex items-center gap-2.5 px-3 py-1.5 rounded-md transition-colors font-medium text-left hover:opacity-80" style={{ color: 'var(--color-muted-foreground)' }}>
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            {theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
          </button>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 flex flex-col min-w-0 z-10 rounded-l-lg transition-colors" style={{ background: 'var(--color-surface)', boxShadow: '-1px 0 10px rgba(0,0,0,0.02)', borderLeft: '1px solid var(--color-border)' }}>
        <Outlet />
      </main>
    </div>
  );
}

function NavItem({ to, icon, label, end }: { to: string; icon: React.ReactNode; label: string; end?: boolean }) {
  return (
    <NavLink
      to={to}
      end={end}
      className="flex items-center gap-2.5 px-3 py-1.5 rounded-md transition-colors font-medium select-none"
      style={({ isActive }) => ({
        background: isActive ? 'var(--color-muted)' : 'transparent',
        color: isActive ? 'var(--color-foreground)' : 'var(--color-muted-foreground)',
      })}
    >
      {icon}
      {label}
    </NavLink>
  );
}
