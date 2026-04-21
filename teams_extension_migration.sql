-- Add explicit Team association to requests and tasks

-- 1. Add team_id to tasks
ALTER TABLE public.tasks ADD COLUMN IF NOT EXISTS team_id UUID REFERENCES public.teams(id) ON DELETE SET NULL;

-- 2. Add team_id to requests
ALTER TABLE public.requests ADD COLUMN IF NOT EXISTS team_id UUID REFERENCES public.teams(id) ON DELETE SET NULL;
