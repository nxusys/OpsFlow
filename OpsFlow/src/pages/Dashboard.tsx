import { AlertCircle, Clock, CheckCircle2, TrendingUp, Loader2, Inbox } from 'lucide-react';
import { useDashboardStats } from '../lib/hooks';
import { useWorkspace } from '../lib/WorkspaceContext';

export default function Dashboard() {
  const { workspace } = useWorkspace();
  const { stats, loading } = useDashboardStats();

  return (
    <div className="h-full flex flex-col relative w-full overflow-y-auto" style={{ background: 'var(--color-surface-alt)' }}>
      <header className="px-8 pt-10 pb-6 shrink-0">
        <h1 className="text-2xl font-semibold tracking-tight">Workspace Overview</h1>
        <p className="mt-1 text-sm" style={{ color: 'var(--color-muted-foreground)' }}>{workspace?.name} — operations and active workloads.</p>
      </header>

      <div className="px-8 pb-10 space-y-8 max-w-6xl">
        {loading || !stats ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 size={20} className="animate-spin" style={{ color: 'var(--color-muted-foreground)' }} />
          </div>
        ) : (
          <>
            {/* KPI Row */}
            <div className="grid gap-4 md:grid-cols-4">
              <StatCard title="Actionable Intake" value={String(stats.openRequests)} subtitle={`${stats.criticalRequests} critical urgency`} icon={<AlertCircle size={18} className="text-orange-500"/>} />
              <StatCard title="Active Projects" value={String(stats.activeProjects)} subtitle={`${stats.blockedProjects} blocked / at risk`} icon={<TrendingUp size={18} className="text-blue-500"/>} />
              <StatCard title="Overdue Tasks" value={String(stats.overdueTasks)} subtitle="Requires immediate attention" icon={<Clock size={18} className="text-red-500"/>} />
              <StatCard title="Completed Projects" value={String(stats.completedProjects30d)} subtitle="All time" icon={<CheckCircle2 size={18} className="text-emerald-500"/>} />
            </div>

            {/* Empty state guidance */}
            {stats.openRequests === 0 && stats.activeProjects === 0 && (
              <div className="rounded-xl p-8 text-center" style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', boxShadow: 'var(--shadow-soft)' }}>
                <Inbox size={32} className="mx-auto mb-3" style={{ color: 'var(--color-muted-foreground)', opacity: 0.3 }} />
                <h3 className="font-semibold mb-1">Get Started</h3>
                <p className="text-sm max-w-md mx-auto" style={{ color: 'var(--color-muted-foreground)' }}>
                  Submit your first intake request, create a project, or add tasks to start managing your operations workflows.
                </p>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function StatCard({ title, value, subtitle, icon }: { title: string; value: string; subtitle: string; icon: React.ReactNode }) {
  return (
    <div className="rounded-xl p-5 shadow-sm" style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}>
      <div className="flex justify-between items-start mb-2">
        <h3 className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--color-muted-foreground)' }}>{title}</h3>
        {icon}
      </div>
      <div className="text-3xl font-bold my-1">{value}</div>
      <div className="text-xs font-medium mt-2" style={{ color: 'var(--color-muted-foreground)' }}>{subtitle}</div>
    </div>
  );
}
