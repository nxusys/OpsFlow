import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/AuthContext';
import { Layers, ArrowRight, Loader2 } from 'lucide-react';

export default function Login() {
  const { session } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (session) {
      navigate('/');
    }
  }, [session, navigate]);

  const handleDemoLogin = async () => {
    setLoading(true);
    setError(null);
    const { error } = await supabase.auth.signInWithPassword({
      email: 'admin@opsflow.com',
      password: 'OpsFlowDemo123!',
    });
    if (error) {
       setError(error.message);
       setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-center py-12 sm:px-6 lg:px-8" style={{ background: 'var(--color-background)' }}>
      <div className="sm:mx-auto sm:w-full sm:max-w-md flex flex-col items-center">
        <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-4 shadow-lg" style={{ background: 'var(--color-primary)', color: 'var(--color-primary-foreground)' }}>
          <Layers size={24} />
        </div>
        <h2 className="text-center text-2xl font-bold tracking-tight">
          Sign in to your workspace
        </h2>
        <p className="mt-2 text-center text-sm" style={{ color: 'var(--color-muted-foreground)' }}>
          Operations triage for business systems teams.
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-[400px]">
        <div className="py-8 px-4 sm:rounded-2xl sm:px-10" style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', boxShadow: 'var(--shadow-premium)' }}>
          
          <div className="space-y-6">
            <div>
               <h3 className="text-sm font-semibold mb-2">Internal Testing Mode</h3>
               <p className="text-xs mb-4 leading-relaxed" style={{ color: 'var(--color-muted-foreground)' }}>
                 Use the preset demo organization to access the application. Your workspace schema and foreign keys have been configured for this identity.
               </p>
               
               {error && (
                 <div className="p-3 mb-4 rounded-md bg-red-50 border border-red-100 text-red-600 text-xs font-medium">
                   {error === 'Invalid login credentials' ? 'Organization user not seeded! Please run the seed_organization.js script.' : error}
                 </div>
               )}

               <button
                 onClick={handleDemoLogin}
                 disabled={loading}
                 className="btn-primary w-full py-2.5 gap-2"
               >
                 {loading ? <Loader2 size={16} className="animate-spin"/> : 'Login as Demo Admin'}
                 {!loading && <ArrowRight size={14} className="opacity-70" />}
               </button>
            </div>
            
            <div className="relative mt-8">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full" style={{ borderTop: '1px solid var(--color-border)' }} />
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-2 text-xs uppercase tracking-wider font-semibold" style={{ background: 'var(--color-surface)', color: 'var(--color-muted-foreground)' }}>
                  Or enter manually
                </span>
              </div>
            </div>

            <form className="space-y-4" onSubmit={(e) => e.preventDefault()}>
              <div>
                 <label className="block text-xs font-medium" style={{ color: 'var(--color-muted-foreground)' }}>Email</label>
                 <div className="mt-1">
                   <input type="email" disabled placeholder="admin@opsflow.com" className="input-field" />
                 </div>
              </div>
              <div>
                 <label className="block text-xs font-medium" style={{ color: 'var(--color-muted-foreground)' }}>Password</label>
                 <div className="mt-1">
                   <input type="password" disabled placeholder="••••••••" className="input-field" />
                 </div>
              </div>
            </form>
          </div>

        </div>
      </div>
    </div>
  );
}
