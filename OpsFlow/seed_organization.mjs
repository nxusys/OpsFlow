import { createClient } from '@supabase/supabase-js';

// Uses standard Vite env vars
const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://dpxlisxxoeijsrtojaqj.supabase.co';
const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_NmeONcrSQAyKyCqOy36_Vw_CmvCnumd';

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function seed() {
  console.log('Seeding OpsFlow Organization...');

  // 1. Create the Demo User
  console.log('1. Constructing User credentials...');
  const { data: authData, error: authErr } = await supabase.auth.signUp({
    email: 'admin@opsflow.com',
    password: 'OpsFlowDemo123!',
  });

  if (authErr && authErr.message !== 'User already registered') {
    throw new Error('Could not create user: ' + authErr.message);
  }

  // To run this securely and multiple times, authenticate as them
  await supabase.auth.signInWithPassword({
    email: 'admin@opsflow.com',
    password: 'OpsFlowDemo123!',
  });

  const { data: userSession } = await supabase.auth.getSession();
  const userId = userSession.session?.user?.id;

  if (!userId) {
     console.error('\n!!! AUTHENTICATION FAILED !!!\nDid you forget to disable "Confirm Email" in Supabase Dashboard -> Authentication -> Providers -> Email?\nYou must turn off email confirmations to auto-seed dummy users.\n');
     throw new Error('Could not authenticate as seeded user.');
  }

  // 2. Add them to public.users (will fail gracefully if exists)
  console.log('2. Inserting public.users record...');
  const { error: userErr } = await supabase.from('users').insert({
    id: userId,
    full_name: 'Demo Admin',
    role: 'Admin',
    department: 'Business Systems',
  });
  if (userErr && !userErr.message.includes('duplicate key')) {
    console.error('Warning creating public user:', userErr.message);
  }

  // 3. Create Demo Workspace
  console.log('3. Registering Demo Workspace...');
  const { data: wkspData, error: wkspErr } = await supabase.from('workspaces').insert({
    name: 'OpsFlow Demo Org',
    description: 'Auto-seeded for testing purposes',
    owner_id: userId,
  }).select().single();

  if (wkspErr) throw new Error('Workspace Error: ' + wkspErr.message);
  const workspaceId = wkspData.id;

  // 4. Create Standard Systems
  console.log('4. Building Systems Catalog...');
  await supabase.from('systems').insert([
    { workspace_id: workspaceId, name: 'NetSuite', type: 'ERP', owner_id: userId },
    { workspace_id: workspaceId, name: 'Salesforce', type: 'CRM', owner_id: userId },
    { workspace_id: workspaceId, name: 'Workday', type: 'HRIS', owner_id: userId },
    { workspace_id: workspaceId, name: 'Jira', type: 'ITSM', owner_id: userId },
    { workspace_id: workspaceId, name: 'Boomi', type: 'iPaaS', owner_id: userId },
  ]);

  console.log('-------------------------------------------');
  console.log('✓ Successfully seeded the OpsFlow database!');
  console.log('Workspace ID:', workspaceId);
  console.log('User UUID:', userId);
  console.log('You can now log in using Demo Admin button!');
}

seed().catch(err => console.error(err));
