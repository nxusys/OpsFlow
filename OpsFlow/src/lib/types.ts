// OpsFlow Domain Types — maps 1:1 to Schema v3

export interface User {
  id: string;
  full_name: string;
  role: 'Admin' | 'Manager' | 'Contributor' | 'Executive' | 'End User';
  department: string | null;
  created_at: string;
  metadata: Record<string, unknown>;
}

export interface Workspace {
  id: string;
  name: string;
  description: string | null;
  owner_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface System {
  id: string;
  workspace_id: string;
  name: string;
  type: 'ERP' | 'CRM' | 'HRIS' | 'ITSM' | 'iPaaS' | 'Other';
  owner_id: string | null;
  description: string | null;
  vendor_url: string | null;
  created_at: string;
  updated_at: string;
  tags: string[];
}

export interface Project {
  id: string;
  title: string;
  description: string | null;
  workspace_id: string;
  status: 'Planning' | 'Active' | 'On Hold' | 'Completed' | 'Archived';
  owner_id: string | null;
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  project_type: string | null;
  sponsor_id: string | null;
  current_phase: string | null;
  health_status: 'On Track' | 'At Risk' | 'Off Track' | null;
  start_date: string | null;
  target_completion_date: string | null;
  go_live_date: string | null;
  percent_complete: number;
  blocked_flag: boolean;
  blocked_reason: string | null;
  converted_from_type: 'Request' | 'Task' | null;
  converted_from_id: string | null;
  source_request_id?: string;
  source_task_id?: string;
  // Universal Fields
  notes?: string;
  tags?: any;
  linked_requests?: any;
  linked_meetings?: any;
  attachment_urls?: any;
  metadata?: any;
  created_at: string;
  updated_at: string;
  // Joined
  owner?: User;
  sponsor?: User;
}

export interface Task {
  id: string;
  title: string;
  description: string | null;
  workspace_id: string;
  status: 'Todo' | 'In Progress' | 'Review' | 'Blocked' | 'Done';
  owner_id: string | null;
  assignee_id: string | null;
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  parent_project_id: string | null;
  parent_task_id: string | null;
  dependency_task_id: string | null;
  task_type: string | null;
  estimated_hours: number | null;
  actual_hours: number;
  blocked_flag: boolean;
  blocked_reason: string | null;
  start_date: string | null;
  due_date: string | null;
  completion_date: string | null;
  sort_order: number;
  // Lineage
  converted_from_type?: string;
  converted_from_id?: string;
  source_request_id?: string;
  team_id?: string;
  // Universal Fields
  notes?: string;
  tags?: any;
  attachment_urls?: any;
  metadata?: any;
  created_at: string;
  updated_at: string;
  // Joined
  owner?: User;
  assignee?: User;
  project?: Project;
  subtasks?: Task[];
  team?: Team;
}

export interface Request {
  id: string;
  title: string;
  description: string | null;
  workspace_id: string;
  status: 'Open' | 'Under Review' | 'Approved' | 'Rejected' | 'Completed';
  owner_id: string | null;
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  request_type: string | null;
  system_id: string | null;
  business_impact: string | null;
  requested_by: string | null;
  approver_id: string | null;
  intake_source: string | null;
  target_date?: string;
  dependencies?: any;
  approval_status: string;
  conversion_status: string;
  team_id?: string;
  // Universal Fields
  notes?: string;
  tags?: any;
  attachment_urls?: any;
  metadata?: any;
  created_at: string;
  updated_at: string;
  // Joined
  system?: System;
  requester?: User;
  approver?: User;
  team?: Team;
}

export interface Resource {
  id: string;
  name: string;
  workspace_id: string;
  role: string | null;
  team_name: string | null;
  capacity_hours: number | null;
  is_active: boolean;
  skills_systems_json: string[];
  manager_id: string | null;
  availability_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface TimeEntry {
  id: string;
  workspace_id: string;
  user_id: string | null;
  task_id: string | null;
  hours: number;
  notes: string | null;
  date: string;
  created_at: string;
  // Joined
  task?: Task;
  user?: User;
}

export interface Team {
  id: string;
  workspace_id: string;
  name: string;
  description: string | null;
  lead_id: string | null;
  created_at: string;
  updated_at: string;
  // Joined
  lead?: User;
  members?: TeamMember[];
  project_teams?: ProjectTeam[];
}

export interface ProjectTeam {
  id: string;
  project_id: string;
  team_id: string;
  created_at: string;
  // Joined
  project?: Project;
  team?: Team;
}

export interface TeamMember {
  id: string;
  team_id: string;
  resource_id: string;
  role: string;
  created_at: string;
  // Joined
  resource?: Resource;
}
