import { useState } from 'react';
import { Users, Plus, X, Edit2, Save, Loader2, FolderKanban, UserPlus, Trash2 } from 'lucide-react';
import { useTeams, useProjects, useResources } from '../lib/hooks';

export default function Teams() {
  const { teams, loading, createTeam, updateTeam, deleteTeam, assignTeamToProject, removeTeamFromProject, addMember, removeMember } = useTeams();
  const { projects } = useProjects();
  const { resources } = useResources();
  const [showForm, setShowForm] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const selected = teams.find(t => t.id === selectedId) ?? null;

  return (
    <div className="h-full flex flex-col overflow-hidden" style={{ background: 'var(--color-surface-alt)' }}>
      <header className="h-[52px] flex items-center justify-between px-6 shrink-0" style={{ borderBottom: '1px solid var(--color-border)', background: 'var(--color-surface)' }}>
        <div className="flex items-center gap-4">
          <h1 className="font-semibold text-base">Teams</h1>
          <div className="h-4 w-[1px] mx-2" style={{ background: 'var(--color-border)' }}></div>
          <span className="text-xs font-medium" style={{ color: 'var(--color-muted-foreground)' }}>{teams.length} teams</span>
        </div>
        <button onClick={() => setShowForm(true)} className="btn-primary py-1 h-7 gap-1"><Plus size={14}/> New Team</button>
      </header>

      {showForm && <CreateTeamForm onClose={() => setShowForm(false)} onCreate={createTeam} />}

      <div className="flex-1 flex min-h-0">
        {/* Team List */}
        <div className="flex-1 p-6 overflow-auto">
          {loading ? (
            <div className="flex justify-center p-10"><Loader2 className="animate-spin" style={{ color: 'var(--color-muted-foreground)' }} /></div>
          ) : teams.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center p-10">
              <Users size={36} className="mb-3" style={{ color: 'var(--color-muted-foreground)', opacity: 0.3 }} />
              <h3 className="font-semibold mb-1">No Teams Yet</h3>
              <p className="text-sm max-w-xs" style={{ color: 'var(--color-muted-foreground)' }}>Create your first team and assign them to projects.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {teams.map(team => (
                <div
                  key={team.id}
                  onClick={() => setSelectedId(team.id)}
                  className="p-4 rounded-xl cursor-pointer transition-all hover:shadow-md"
                  style={{
                    background: 'var(--color-surface)',
                    border: `1px solid ${selectedId === team.id ? 'var(--color-primary)' : 'var(--color-border)'}`,
                    boxShadow: selectedId === team.id ? '0 0 0 1px var(--color-primary)' : 'var(--shadow-soft)',
                  }}
                >
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-semibold text-sm">{team.name}</h3>
                    <span className="text-[10px] font-medium px-1.5 py-0.5 rounded" style={{ background: 'var(--color-muted)', color: 'var(--color-muted-foreground)' }}>
                      {team.members?.length || 0} members
                    </span>
                  </div>
                  <p className="text-xs mb-3 line-clamp-2" style={{ color: 'var(--color-muted-foreground)' }}>
                    {team.description || 'No description'}
                  </p>
                  <div className="flex flex-wrap gap-1">
                    {(team.project_teams || []).slice(0, 3).map((pt: any) => (
                      <span key={pt.id} className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded font-medium" style={{ background: 'var(--color-muted)', color: 'var(--color-muted-foreground)' }}>
                        <FolderKanban size={10} /> {pt.project?.title || 'Project'}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Drawer */}
        {selected && (
          <TeamDrawer
            team={selected}
            projects={projects}
            resources={resources}
            onClose={() => setSelectedId(null)}
            onUpdate={updateTeam}
            onDelete={deleteTeam}
            onAssignProject={assignTeamToProject}
            onRemoveProject={removeTeamFromProject}
            onAddMember={addMember}
            onRemoveMember={removeMember}
          />
        )}
      </div>
    </div>
  );
}

function TeamDrawer({ team, projects, resources, onClose, onUpdate, onDelete, onAssignProject, onRemoveProject, onAddMember, onRemoveMember }: any) {
  const [isEditing, setIsEditing] = useState(false);
  const [form, setForm] = useState(team);
  const [saving, setSaving] = useState(false);
  const [showProjectPicker, setShowProjectPicker] = useState(false);
  const [showMemberPicker, setShowMemberPicker] = useState(false);

  const assignedProjectIds = new Set((team.project_teams || []).map((pt: any) => pt.project_id));
  const memberResourceIds = new Set((team.members || []).map((m: any) => m.resource_id));

  const handleSave = async () => {
    setSaving(true);
    await onUpdate(team.id, { title: form.name, name: form.name, description: form.description });
    setSaving(false);
    setIsEditing(false);
  };

  return (
    <div className="w-[450px] flex flex-col shrink-0 relative z-20 transition-colors" style={{ background: 'var(--color-surface-alt)', borderLeft: '1px solid var(--color-border)' }}>
      <header className="h-[52px] flex items-center justify-between px-5 shrink-0" style={{ borderBottom: '1px solid var(--color-border)', background: 'var(--color-surface)' }}>
        <span className="text-xs font-mono font-semibold" style={{ color: 'var(--color-muted-foreground)' }}>Team</span>
        <div className="flex items-center gap-1">
          {!isEditing ? (
            <button className="p-1 rounded transition-colors" style={{ color: 'var(--color-muted-foreground)' }} onClick={() => setIsEditing(true)}><Edit2 size={14} /></button>
          ) : (
            <button className="p-1 rounded text-blue-600" onClick={handleSave} disabled={saving}>
              {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
            </button>
          )}
          <button className="p-1 rounded text-red-500 hover:bg-red-50" onClick={async () => { await onDelete(team.id); onClose(); }}><Trash2 size={14} /></button>
          <button className="p-1 rounded" style={{ color: 'var(--color-muted-foreground)' }} onClick={onClose}><X size={16} /></button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-6 custom-scrollbar">
        {!isEditing ? (
          <h2 className="text-lg font-semibold leading-snug mb-1" onDoubleClick={() => setIsEditing(true)}>{team.name}</h2>
        ) : (
          <input className="input-field text-lg font-semibold mb-1 font-sans" value={form.name} onChange={e => setForm({...form, name: e.target.value})} />
        )}
        {!isEditing ? (
          <p className="text-sm mb-6" style={{ color: 'var(--color-muted-foreground)' }}>{team.description || 'No description provided.'}</p>
        ) : (
          <textarea className="input-field min-h-[60px] text-sm mt-2 mb-6" value={form.description || ''} onChange={e => setForm({...form, description: e.target.value})} />
        )}

        {/* Assigned Projects */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--color-muted-foreground)' }}>Assigned Projects ({team.project_teams?.length || 0})</h3>
            <button onClick={() => setShowProjectPicker(!showProjectPicker)} className="p-0.5 rounded" style={{ color: 'var(--color-muted-foreground)' }}><Plus size={14} /></button>
          </div>
          {showProjectPicker && (
            <div className="mb-3 p-2 rounded-lg" style={{ background: 'var(--color-muted)', border: '1px solid var(--color-border)' }}>
              {projects.filter((p: any) => !assignedProjectIds.has(p.id)).length === 0 ? (
                <p className="text-xs py-1" style={{ color: 'var(--color-muted-foreground)' }}>All projects assigned</p>
              ) : projects.filter((p: any) => !assignedProjectIds.has(p.id)).map((p: any) => (
                <button key={p.id} onClick={async () => { await onAssignProject(team.id, p.id); setShowProjectPicker(false); }} className="w-full text-left text-sm px-2 py-1.5 rounded transition-colors hover:opacity-80">
                  <FolderKanban size={12} className="inline mr-1.5" /> {p.title}
                </button>
              ))}
            </div>
          )}
          <div className="space-y-2">
            {(team.project_teams || []).map((pt: any) => (
              <div key={pt.id} className="flex items-center justify-between p-2 rounded text-sm" style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}>
                <span className="flex items-center gap-2"><FolderKanban size={12} /> {pt.project?.title || 'Unknown'}</span>
                <button onClick={() => onRemoveProject(team.id, pt.project_id)} className="text-red-400 hover:text-red-600 p-0.5"><X size={12} /></button>
              </div>
            ))}
          </div>
        </div>

        {/* Members */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--color-muted-foreground)' }}>Members ({team.members?.length || 0})</h3>
            <button onClick={() => setShowMemberPicker(!showMemberPicker)} className="p-0.5 rounded" style={{ color: 'var(--color-muted-foreground)' }}><UserPlus size={14} /></button>
          </div>
          {showMemberPicker && (
            <div className="mb-3 p-2 rounded-lg" style={{ background: 'var(--color-muted)', border: '1px solid var(--color-border)' }}>
              {resources.filter((r: any) => !memberResourceIds.has(r.id)).length === 0 ? (
                <p className="text-xs py-1" style={{ color: 'var(--color-muted-foreground)' }}>All resources assigned</p>
              ) : resources.filter((r: any) => !memberResourceIds.has(r.id)).map((r: any) => (
                <button key={r.id} onClick={async () => { await onAddMember(team.id, r.id); setShowMemberPicker(false); }} className="w-full text-left text-sm px-2 py-1.5 rounded transition-colors hover:opacity-80">
                  <Users size={12} className="inline mr-1.5" /> {r.name}
                </button>
              ))}
            </div>
          )}
          <div className="space-y-2">
            {(team.members || []).map((m: any) => (
              <div key={m.id} className="flex items-center justify-between p-2 rounded text-sm" style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}>
                <span className="flex items-center gap-2"><Users size={12} /> {m.resource?.name || 'Unknown'}</span>
                <button onClick={() => onRemoveMember(team.id, m.resource_id)} className="text-red-400 hover:text-red-600 p-0.5"><X size={12} /></button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function CreateTeamForm({ onClose, onCreate }: { onClose: () => void; onCreate: (t: any) => Promise<any> }) {
  const [form, setForm] = useState({ name: '', description: '' });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    setSubmitting(true);
    await onCreate(form);
    setSubmitting(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/30 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <form onClick={e => e.stopPropagation()} onSubmit={handleSubmit} className="rounded-xl w-full max-w-sm p-6 space-y-4" style={{ background: 'var(--color-surface)', boxShadow: 'var(--shadow-premium)' }}>
        <h2 className="font-semibold text-base">New Team</h2>
        <div>
          <label className="block text-xs font-medium mb-1" style={{ color: 'var(--color-muted-foreground)' }}>Team Name *</label>
          <input className="input-field" autoFocus value={form.name} onChange={e => setForm({...form, name: e.target.value})} placeholder="Engineering Ops..." required />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1" style={{ color: 'var(--color-muted-foreground)' }}>Description</label>
          <textarea className="input-field min-h-[60px] resize-y" value={form.description} onChange={e => setForm({...form, description: e.target.value})} placeholder="Team responsibilities..." />
        </div>
        <div className="flex gap-3">
          <button type="button" onClick={onClose} className="btn-secondary flex-1">Cancel</button>
          <button type="submit" disabled={submitting} className="btn-primary flex-1">{submitting ? 'Creating...' : 'Create'}</button>
        </div>
      </form>
    </div>
  );
}
