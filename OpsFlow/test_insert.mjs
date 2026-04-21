import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://dpxlisxxoeijsrtojaqj.supabase.co';
const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_NmeONcrSQAyKyCqOy36_Vw_CmvCnumd';
const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function test() {
  console.log("Loading user...");
  // Login first
  await supabase.auth.signInWithPassword({
    email: 'admin@opsflow.com',
    password: 'OpsFlowDemo123!',
  });

  const { data: { session } } = await supabase.auth.getSession();
  const userId = session?.user?.id;
  if (!userId) {
     console.error("No user found! Script failed to login.");
     process.exit(1);
  }

  console.log("Loading workspaces...");
  const { data: workspaces, error: wkErr } = await supabase.from('workspaces').select('*');
  if (wkErr || !workspaces || workspaces.length === 0) {
      console.error("Workspace Error:", wkErr || "No workspaces");
      process.exit(1);
  }
  const workspaceId = workspaces[0].id;
  console.log("Found workspace:", workspaceId);

  console.log("Trying to insert Request...");
  const { data, error } = await supabase.from('requests').insert({
    title: 'Test Error Logging',
    workspace_id: workspaceId,
    owner_id: userId,
    requested_by: userId,
    status: 'Open'
  });

  if (error) {
     console.error("FAILED on Insert:", JSON.stringify(error, null, 2));
  } else {
     console.log("SUCCESS! Request inserted.", data);
  }
}
test();
