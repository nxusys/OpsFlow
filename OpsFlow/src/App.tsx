import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './lib/AuthContext';
import { WorkspaceProvider } from './lib/WorkspaceContext';
import Shell from './components/layout/Shell';

import Dashboard from './pages/Dashboard';
import Requests from './pages/Requests';
import Projects from './pages/Projects';
import Tasks from './pages/Tasks';
import TimeTracking from './pages/TimeTracking';
import Login from './pages/Login';
import Calendar from './pages/Calendar';
import Teams from './pages/Teams';
import { Loader2 } from 'lucide-react';
import { ThemeProvider } from './lib/ThemeProvider';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  
  if (loading) {
    return <div className="h-screen flex items-center justify-center"><Loader2 size={24} className="animate-spin text-muted-foreground" /></div>;
  }
  
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  
  return <>{children}</>;
}

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <WorkspaceProvider>
          <HashRouter>
            <Routes>
              <Route path="/login" element={<Login />} />
              
              <Route path="/" element={<ProtectedRoute><Shell /></ProtectedRoute>}>
                <Route index element={<Dashboard />} />
                <Route path="requests" element={<Requests />} />
                <Route path="projects" element={<Projects />} />
                <Route path="tasks" element={<Tasks />} />
                <Route path="calendar" element={<Calendar />} />
                <Route path="teams" element={<Teams />} />
                <Route path="time" element={<TimeTracking />} />
                <Route path="settings" element={<div className="p-8 text-sm text-muted-foreground">Settings &amp; Workspace Management</div>} />
              </Route>
            </Routes>
          </HashRouter>
        </WorkspaceProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
