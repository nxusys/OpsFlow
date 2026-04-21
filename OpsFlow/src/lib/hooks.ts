import { useEffect, useState, useCallback } from 'react';
import { supabase } from './supabase';
import { useWorkspace } from './WorkspaceContext';
import { useAuth } from './AuthContext';
import type { Request, Project, Task, TimeEntry, System, Team } from './types';

// ─── Requests ────────────────────────────────────────────────────────────────

export function useRequests() {
  const { workspace } = useWorkspace();
  const { user } = useAuth();
  const [requests, setRequests] = useState<Request[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!workspace) return;
    setLoading(true);
    const { data } = await supabase
      .from('requests')
      .select('*, system:systems(*), requester:users!requested_by(*), approver:users!approver_id(*), team:teams(*)')
      .eq('workspace_id', workspace.id)
      .order('created_at', { ascending: false });
    setRequests((data as Request[]) ?? []);
    setLoading(false);
  }, [workspace]);

  useEffect(() => { load(); }, [load]);

  const createRequest = async (req: Partial<Request>) => {
    const { error } = await supabase.from('requests').insert({ ...req, workspace_id: workspace!.id, owner_id: user?.id, requested_by: user?.id });
    if (error) console.error("Postgres Error creating Request:", error);
    else await load();
    return error;
  };

  const updateRequest = async (id: string, fields: Partial<Request>) => {
    const { error } = await supabase.from('requests').update(fields).eq('id', id);
    if (error) console.error("Postgres Error updating Request:", error);
    else await load();
    return error;
  };

  const convertRequestToProject = async (request: Request) => {
    const { data: project, error } = await supabase
      .from('projects')
      .insert({
        title: request.title,
        description: request.description,
        workspace_id: request.workspace_id,
        owner_id: user?.id,
        status: 'Planning',
        priority: request.priority,
        converted_from_type: 'Request',
        converted_from_id: request.id,
        source_request_id: request.id,
        notes: request.notes,
        tags: request.tags,
      })
      .select()
      .single();
    if (!error && project) {
      await supabase.from('requests').update({ conversion_status: 'Converted', status: 'Completed' }).eq('id', request.id);
      await load();
    }
    return { project, error };
  };

  const convertRequestToTask = async (request: Request, projectId?: string) => {
    const { data: task, error } = await supabase
      .from('tasks')
      .insert({
        title: request.title,
        description: request.description,
        workspace_id: request.workspace_id,
        owner_id: user?.id,
        status: 'Todo',
        priority: request.priority,
        parent_project_id: projectId ?? null,
        converted_from_type: 'Request',
        converted_from_id: request.id,
        source_request_id: request.id,
      })
      .select()
      .single();
    if (!error && task) {
      await supabase.from('requests').update({ conversion_status: 'Converted', status: 'Completed' }).eq('id', request.id);
      await load();
    }
    return { task, error };
  };

  return { requests, loading, createRequest, updateRequest, convertRequestToProject, convertRequestToTask, reload: load };
}

// ─── Projects ────────────────────────────────────────────────────────────────

export function useProjects() {
  const { workspace } = useWorkspace();
  const { user } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!workspace) return;
    setLoading(true);
    const { data } = await supabase
      .from('projects')
      .select('*, owner:users!owner_id(*), sponsor:users!sponsor_id(*)')
      .eq('workspace_id', workspace.id)
      .order('created_at', { ascending: false });
    setProjects((data as Project[]) ?? []);
    setLoading(false);
  }, [workspace]);

  useEffect(() => { load(); }, [load]);

  const createProject = async (proj: Partial<Project>) => {
    const { error } = await supabase.from('projects').insert({ ...proj, workspace_id: workspace!.id, owner_id: user?.id });
    if (error) console.error("Postgres Error creating Project:", error);
    else await load();
    return error;
  };

  const updateProject = async (id: string, fields: Partial<Project>) => {
    const { error } = await supabase.from('projects').update(fields).eq('id', id);
    if (error) console.error("Postgres Error updating Project:", error);
    else await load();
    return error;
  };

  return { projects, loading, createProject, updateProject, reload: load };
}

// ─── Tasks ───────────────────────────────────────────────────────────────────

export function useTasks(projectId?: string) {
  const { workspace } = useWorkspace();
  const { user } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!workspace) return;
    setLoading(true);
    let query = supabase
      .from('tasks')
      .select('*, assignee:users!assignee_id(*), project:projects!parent_project_id(*), team:teams(*)')
      .eq('workspace_id', workspace.id)
      .order('sort_order', { ascending: true });

    if (projectId) {
      query = query.eq('parent_project_id', projectId);
    }

    const { data } = await query;
    const all = (data as Task[]) ?? [];

    // Build hierarchy: attach subtasks to parent tasks
    const rootTasks = all.filter((t) => !t.parent_task_id);
    const subtaskMap = new Map<string, Task[]>();
    for (const t of all.filter((t) => t.parent_task_id)) {
      const arr = subtaskMap.get(t.parent_task_id!) ?? [];
      arr.push(t);
      subtaskMap.set(t.parent_task_id!, arr);
    }
    for (const root of rootTasks) {
      root.subtasks = subtaskMap.get(root.id) ?? [];
    }

    setTasks(rootTasks);
    setLoading(false);
  }, [workspace, projectId]);

  useEffect(() => { load(); }, [load]);

  const createTask = async (t: Partial<Task>) => {
    const { error } = await supabase.from('tasks').insert({ ...t, workspace_id: workspace!.id, owner_id: user?.id, assignee_id: user?.id });
    if (error) console.error("Postgres Error creating Task:", error);
    else await load();
    return error;
  };

  const updateTask = async (id: string, fields: Partial<Task>) => {
    const { error } = await supabase.from('tasks').update(fields).eq('id', id);
    if (error) console.error("Postgres Error updating Task:", error);
    else await load();
    return error;
  };

  const convertTaskToProject = async (task: Task) => {
    const { data: project, error } = await supabase
      .from('projects')
      .insert({
        title: task.title,
        description: task.description,
        workspace_id: task.workspace_id,
        owner_id: user?.id,
        status: 'Planning',
        priority: task.priority,
        converted_from_type: 'Task',
        converted_from_id: task.id,
        source_task_id: task.id,
        source_request_id: task.source_request_id,
      })
      .select()
      .single();

    if (!error && project) {
      // Promote subtasks to root tasks under the new project
      if (task.subtasks && task.subtasks.length > 0) {
        const subtaskIds = task.subtasks.map((s) => s.id);
        await supabase
          .from('tasks')
          .update({ parent_project_id: project.id, parent_task_id: null })
          .in('id', subtaskIds);
      }
      // Mark original task as Done
      await supabase.from('tasks').update({ status: 'Done' }).eq('id', task.id);
      await load();
    }
    return { project, error };
  };

  return { tasks, loading, createTask, updateTask, convertTaskToProject, reload: load };
}

// ─── Time Entries ────────────────────────────────────────────────────────────

export function useTimeEntries() {
  const { workspace } = useWorkspace();
  const { user } = useAuth();
  const [entries, setEntries] = useState<TimeEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!workspace) return;
    setLoading(true);
    const { data } = await supabase
      .from('time_entries')
      .select('*, task:tasks(*)')
      .eq('workspace_id', workspace.id)
      .order('date', { ascending: false })
      .limit(50);
    setEntries((data as TimeEntry[]) ?? []);
    setLoading(false);
  }, [workspace]);

  useEffect(() => { load(); }, [load]);

  const logTime = async (entry: Partial<TimeEntry>) => {
    const { error } = await supabase.from('time_entries').insert({ ...entry, workspace_id: workspace!.id, user_id: user?.id });
    if (error) console.error("Postgres Error logging time:", error);
    else await load();
    return error;
  };

  return { entries, loading, logTime, reload: load };
}

// ─── Systems ─────────────────────────────────────────────────────────────────

export function useSystems() {
  const { workspace } = useWorkspace();
  const [systems, setSystems] = useState<System[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!workspace) return;
    setLoading(true);
    const { data } = await supabase
      .from('systems')
      .select('*')
      .eq('workspace_id', workspace.id)
      .order('name');
    setSystems((data as System[]) ?? []);
    setLoading(false);
  }, [workspace]);

  useEffect(() => { load(); }, [load]);

  return { systems, loading, reload: load };
}

// ─── Teams ───────────────────────────────────────────────────────────────────

export function useTeams() {
  const { workspace } = useWorkspace();
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!workspace) return;
    setLoading(true);
    const { data } = await supabase
      .from('teams')
      .select('*, lead:users!lead_id(*), members:team_members(*, resource:resources(*)), project_teams(*, project:projects(*))')
      .eq('workspace_id', workspace.id)
      .order('name');
    setTeams((data as Team[]) ?? []);
    setLoading(false);
  }, [workspace]);

  useEffect(() => { load(); }, [load]);

  const createTeam = async (team: Partial<Team>) => {
    const { error } = await supabase.from('teams').insert({ ...team, workspace_id: workspace!.id });
    if (error) console.error('Error creating team:', error);
    else await load();
    return error;
  };

  const updateTeam = async (id: string, fields: Partial<Team>) => {
    const { error } = await supabase.from('teams').update(fields).eq('id', id);
    if (error) console.error('Error updating team:', error);
    else await load();
    return error;
  };

  const deleteTeam = async (id: string) => {
    const { error } = await supabase.from('teams').delete().eq('id', id);
    if (error) console.error('Error deleting team:', error);
    else await load();
    return error;
  };

  const assignTeamToProject = async (teamId: string, projectId: string) => {
    const { error } = await supabase.from('project_teams').insert({ team_id: teamId, project_id: projectId });
    if (error) console.error('Error assigning team:', error);
    else await load();
    return error;
  };

  const removeTeamFromProject = async (teamId: string, projectId: string) => {
    const { error } = await supabase.from('project_teams').delete().match({ team_id: teamId, project_id: projectId });
    if (error) console.error('Error removing team:', error);
    else await load();
    return error;
  };

  const addMember = async (teamId: string, resourceId: string, role: string = 'Member') => {
    const { error } = await supabase.from('team_members').insert({ team_id: teamId, resource_id: resourceId, role });
    if (error) console.error('Error adding member:', error);
    else await load();
    return error;
  };

  const removeMember = async (teamId: string, resourceId: string) => {
    const { error } = await supabase.from('team_members').delete().match({ team_id: teamId, resource_id: resourceId });
    if (error) console.error('Error removing member:', error);
    else await load();
    return error;
  };

  return { teams, loading, createTeam, updateTeam, deleteTeam, assignTeamToProject, removeTeamFromProject, addMember, removeMember, reload: load };
}

// ─── Resources ───────────────────────────────────────────────────────────────

export function useResources() {
  const { workspace } = useWorkspace();
  const [resources, setResources] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!workspace) return;
    setLoading(true);
    const { data } = await supabase
      .from('resources')
      .select('*')
      .eq('workspace_id', workspace.id)
      .order('name');
    setResources(data ?? []);
    setLoading(false);
  }, [workspace]);

  useEffect(() => { load(); }, [load]);

  const createResource = async (r: any) => {
    const { error } = await supabase.from('resources').insert({ ...r, workspace_id: workspace!.id });
    if (error) console.error('Error creating resource:', error);
    else await load();
    return error;
  };

  return { resources, loading, createResource, reload: load };
}

// ─── Dashboard Stats ─────────────────────────────────────────────────────────

export interface DashboardStats {
  openRequests: number;
  criticalRequests: number;
  activeProjects: number;
  blockedProjects: number;
  overdueTasks: number;
  completedProjects30d: number;
}

export function useDashboardStats() {
  const { workspace } = useWorkspace();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!workspace) return;
    (async () => {
      setLoading(true);
      const wid = workspace.id;

      const [reqRes, projRes, taskRes, completedRes] = await Promise.all([
        supabase.from('requests').select('id, priority, status').eq('workspace_id', wid).in('status', ['Open', 'Under Review', 'Approved']),
        supabase.from('projects').select('id, blocked_flag, health_status, status').eq('workspace_id', wid).eq('status', 'Active'),
        supabase.from('tasks').select('id, due_date, status').eq('workspace_id', wid).not('status', 'eq', 'Done'),
        supabase.from('projects').select('id').eq('workspace_id', wid).eq('status', 'Completed'),
      ]);

      const requests = reqRes.data ?? [];
      const projects = projRes.data ?? [];
      const activeTasks = taskRes.data ?? [];
      const today = new Date().toISOString().split('T')[0];

      setStats({
        openRequests: requests.length,
        criticalRequests: requests.filter((r: any) => r.priority === 'Critical').length,
        activeProjects: projects.length,
        blockedProjects: projects.filter((p: any) => p.blocked_flag || p.health_status === 'Off Track').length,
        overdueTasks: activeTasks.filter((t: any) => t.due_date && t.due_date < today).length,
        completedProjects30d: (completedRes.data ?? []).length,
      });
      setLoading(false);
    })();
  }, [workspace]);

  return { stats, loading };
}
