-- Teams & Many-to-Many Project↔Team relationship for OpsFlow

-- 1. Teams table
CREATE TABLE IF NOT EXISTS public.teams (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID REFERENCES public.workspaces(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  lead_id UUID REFERENCES public.users(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Junction table: many-to-many Projects ↔ Teams
CREATE TABLE IF NOT EXISTS public.project_teams (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE,
  team_id UUID REFERENCES public.teams(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(project_id, team_id)
);

-- 3. Junction table: Team ↔ Members (resources)
CREATE TABLE IF NOT EXISTS public.team_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id UUID REFERENCES public.teams(id) ON DELETE CASCADE,
  resource_id UUID REFERENCES public.resources(id) ON DELETE CASCADE,
  role TEXT DEFAULT 'Member',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(team_id, resource_id)
);

-- Triggers
DROP TRIGGER IF EXISTS update_teams_modtime ON public.teams;
CREATE TRIGGER update_teams_modtime BEFORE UPDATE ON public.teams FOR EACH ROW EXECUTE PROCEDURE update_modified_column();

-- RLS (permissive for now)
ALTER TABLE public.teams ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Workspace members can manage teams" ON public.teams FOR ALL USING (true);

ALTER TABLE public.project_teams ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Workspace members can manage project_teams" ON public.project_teams FOR ALL USING (true);

ALTER TABLE public.team_members ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Workspace members can manage team_members" ON public.team_members FOR ALL USING (true);
