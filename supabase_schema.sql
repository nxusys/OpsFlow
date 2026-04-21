-- OpsFlow Schema v3 (Deep Operations & Universal Field Framework)

-- 1. Workspaces & Users
CREATE TABLE IF NOT EXISTS public.users (
  id UUID REFERENCES auth.users(id) PRIMARY KEY,
  full_name TEXT NOT NULL,
  role TEXT CHECK (role IN ('Admin', 'Manager', 'Contributor', 'Executive', 'End User')),
  department TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  metadata JSONB DEFAULT '{}'::JSONB
);

CREATE TABLE IF NOT EXISTS public.workspaces (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  owner_id UUID REFERENCES public.users(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Structured Systems Target
CREATE TABLE IF NOT EXISTS public.systems (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID REFERENCES public.workspaces(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  type TEXT CHECK (type IN ('ERP', 'CRM', 'HRIS', 'ITSM', 'iPaaS', 'Other')),
  owner_id UUID REFERENCES public.users(id),
  description TEXT,
  vendor_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  tags JSONB DEFAULT '[]'::JSONB
);

-- 3. Projects 
CREATE TABLE IF NOT EXISTS public.projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  workspace_id UUID REFERENCES public.workspaces(id) ON DELETE CASCADE,
  status TEXT CHECK (status IN ('Planning', 'Active', 'On Hold', 'Completed', 'Archived')),
  owner_id UUID REFERENCES public.users(id),
  priority TEXT CHECK (priority IN ('Low', 'Medium', 'High', 'Critical')),
  
  project_type TEXT,
  sponsor_id UUID REFERENCES public.users(id),
  current_phase TEXT,
  health_status TEXT CHECK (health_status IN ('On Track', 'At Risk', 'Off Track')),
  start_date DATE,
  target_completion_date DATE,
  go_live_date DATE,
  percent_complete INTEGER DEFAULT 0,
  blocked_flag BOOLEAN DEFAULT FALSE,
  blocked_reason TEXT,
  
  -- Lineage & Logic
  converted_from_type TEXT CHECK (converted_from_type IN ('Request', 'Task')),
  converted_from_id UUID,
  source_request_id UUID, -- For recursive tracking of origin
  source_task_id UUID,
  
  -- Universal Fields
  notes TEXT,
  tags JSONB DEFAULT '[]'::JSONB,
  linked_requests JSONB DEFAULT '[]'::JSONB,
  linked_meetings JSONB DEFAULT '[]'::JSONB,
  attachment_urls JSONB DEFAULT '[]'::JSONB,
  metadata JSONB DEFAULT '{}'::JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Tasks (Unified Model)
CREATE TABLE IF NOT EXISTS public.tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  workspace_id UUID REFERENCES public.workspaces(id) ON DELETE CASCADE,
  status TEXT CHECK (status IN ('Todo', 'In Progress', 'Review', 'Blocked', 'Done')),
  owner_id UUID REFERENCES public.users(id),
  assignee_id UUID REFERENCES public.users(id),
  priority TEXT CHECK (priority IN ('Low', 'Medium', 'High', 'Critical')),
  
  -- Relationship
  parent_project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE,
  parent_task_id UUID REFERENCES public.tasks(id) ON DELETE CASCADE, -- Subtask support
  dependency_task_id UUID REFERENCES public.tasks(id) ON DELETE SET NULL,
  
  task_type TEXT,
  estimated_hours NUMERIC(10,2),
  actual_hours NUMERIC(10,2) DEFAULT 0,
  blocked_flag BOOLEAN DEFAULT FALSE,
  blocked_reason TEXT,
  start_date DATE,
  due_date DATE,
  completion_date DATE,
  sort_order INTEGER DEFAULT 0,
  
  -- Lineage
  converted_from_type TEXT CHECK (converted_from_type IN ('Request')),
  converted_from_id UUID,
  source_request_id UUID,
  
  -- Universal Fields
  notes TEXT,
  tags JSONB DEFAULT '[]'::JSONB,
  attachment_urls JSONB DEFAULT '[]'::JSONB,
  metadata JSONB DEFAULT '{}'::JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Requests (Deep Triage Intake)
CREATE TABLE IF NOT EXISTS public.requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  workspace_id UUID REFERENCES public.workspaces(id) ON DELETE CASCADE,
  status TEXT CHECK (status IN ('Open', 'Under Review', 'Approved', 'Rejected', 'Completed')),
  owner_id UUID REFERENCES public.users(id),
  priority TEXT CHECK (priority IN ('Low', 'Medium', 'High', 'Critical')),

  request_type TEXT,
  system_id UUID REFERENCES public.systems(id) ON DELETE SET NULL, -- Structured System Link
  business_impact TEXT,
  requested_by UUID REFERENCES public.users(id),
  approver_id UUID REFERENCES public.users(id),
  intake_source TEXT,
  target_date DATE,
  dependencies JSONB DEFAULT '[]'::JSONB,
  approval_status TEXT CHECK (approval_status IN ('Pending', 'Approved', 'Denied')),
  conversion_status TEXT CHECK (conversion_status IN ('Pending', 'Converted', 'Closed')),

  -- Universal Fields
  notes TEXT,
  tags JSONB DEFAULT '[]'::JSONB,
  attachment_urls JSONB DEFAULT '[]'::JSONB,
  metadata JSONB DEFAULT '{}'::JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. Resources (Deep Capacity/Personnel Model)
CREATE TABLE IF NOT EXISTS public.resources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  workspace_id UUID REFERENCES public.workspaces(id) ON DELETE CASCADE,
  role TEXT,
  team_name TEXT,
  capacity_hours NUMERIC(10,2),
  is_active BOOLEAN DEFAULT TRUE,
  skills_systems_json JSONB DEFAULT '[]'::JSONB, -- Array of ids or strings matching systems
  manager_id UUID REFERENCES public.users(id),
  availability_notes TEXT,
  
  -- Universal Fields
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Utility Tables for Extensibility
CREATE TABLE IF NOT EXISTS public.time_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID REFERENCES public.workspaces(id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.users(id),
  task_id UUID REFERENCES public.tasks(id) ON DELETE CASCADE,
  hours NUMERIC(10,2) NOT NULL,
  notes TEXT,
  date DATE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Triggers 
CREATE OR REPLACE FUNCTION update_modified_column()   
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;   
END;
$$ language 'plpgsql';

DROP TRIGGER IF EXISTS update_projects_modtime ON public.projects;
CREATE TRIGGER update_projects_modtime BEFORE UPDATE ON public.projects FOR EACH ROW EXECUTE PROCEDURE update_modified_column();

DROP TRIGGER IF EXISTS update_tasks_modtime ON public.tasks;
CREATE TRIGGER update_tasks_modtime BEFORE UPDATE ON public.tasks FOR EACH ROW EXECUTE PROCEDURE update_modified_column();

DROP TRIGGER IF EXISTS update_requests_modtime ON public.requests;
CREATE TRIGGER update_requests_modtime BEFORE UPDATE ON public.requests FOR EACH ROW EXECUTE PROCEDURE update_modified_column();

DROP TRIGGER IF EXISTS update_systems_modtime ON public.systems;
CREATE TRIGGER update_systems_modtime BEFORE UPDATE ON public.systems FOR EACH ROW EXECUTE PROCEDURE update_modified_column();

-- Project Completion Trigger (Adjusted for self-referencing Tasks)
-- It calculates completion only against ROOT tasks of a project, OR all tasks.
-- For simplicity, it calculates against ALL tasks belonging to the project.
CREATE OR REPLACE FUNCTION calculate_project_completion()
RETURNS TRIGGER AS $$
DECLARE
    total_tasks NUMERIC;
    completed_tasks NUMERIC;
    new_percent INTEGER;
    proj_id UUID;
BEGIN
    IF (TG_OP = 'DELETE') THEN
        proj_id := OLD.parent_project_id;
    ELSE
        proj_id := NEW.parent_project_id;
    END IF;

    IF proj_id IS NOT NULL THEN
      SELECT COUNT(id) INTO total_tasks FROM public.tasks WHERE parent_project_id = proj_id;
      SELECT COUNT(id) INTO completed_tasks FROM public.tasks WHERE parent_project_id = proj_id AND status = 'Done';
      
      IF total_tasks > 0 THEN
          new_percent := ROUND((completed_tasks / total_tasks) * 100);
      ELSE
          new_percent := 0;
      END IF;

      UPDATE public.projects SET percent_complete = new_percent WHERE id = proj_id;
    END IF;

    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_project_percent_on_task_change ON public.tasks;
CREATE TRIGGER update_project_percent_on_task_change
AFTER INSERT OR UPDATE OR DELETE ON public.tasks
FOR EACH ROW
EXECUTE PROCEDURE calculate_project_completion();
