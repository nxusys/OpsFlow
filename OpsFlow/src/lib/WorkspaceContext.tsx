import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import { supabase } from './supabase';
import { useAuth } from './AuthContext';
import type { Workspace } from './types';

interface WorkspaceContextValue {
  workspace: Workspace | null;
  workspaces: Workspace[];
  setWorkspaceId: (id: string) => void;
  loading: boolean;
}

const WorkspaceContext = createContext<WorkspaceContextValue>({
  workspace: null,
  workspaces: [],
  setWorkspaceId: () => {},
  loading: true,
});

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
       setWorkspaces([]);
       setActiveId(null);
       setLoading(false);
       return;
    }
    
    (async () => {
      const { data, error } = await supabase
        .from('workspaces')
        .select('*')
        .order('created_at', { ascending: true });

      if (!error && data && data.length > 0) {
        setWorkspaces(data);
        setActiveId(data[0].id);
      } else {
        // Auto-create a default workspace to bypass the empty state concept
        // and maintain foreign-key constraints for other tables.
        const { data: newWksp } = await supabase
          .from('workspaces')
          .insert({ name: 'Default Workspace', description: 'Auto-generated for testing', owner_id: user.id })
          .select()
          .single();
          
        if (newWksp) {
          setWorkspaces([newWksp as Workspace]);
          setActiveId((newWksp as Workspace).id);
        }
      }
      setLoading(false);
    })();
  }, [user]);

  const workspace = workspaces.find((w) => w.id === activeId) ?? null;

  return (
    <WorkspaceContext.Provider
      value={{
        workspace,
        workspaces,
        setWorkspaceId: setActiveId,
        loading,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  return useContext(WorkspaceContext);
}
