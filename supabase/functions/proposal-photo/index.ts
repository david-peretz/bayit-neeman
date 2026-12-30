// מחזיר לצד בהצעה קישור חתום (10 דקות) לתמונה של הצד השני, רק כששני הצדדים ענו "יש עניין".
// האימות והמצב מגיעים מ-public.proposal_view, אותה פונקציה שמשרתת את דף החשיפה:
// בלי קישור חשיפה תקף, או כשההצעה אינה הדדית, אין תמונה.
import { createClient } from 'jsr:@supabase/supabase-js@2';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const TOKEN = /^[A-Za-z0-9_-]{20,200}$/;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  if (req.method !== 'POST') return json({ error: 'method' }, 405);

  let id: unknown, token: unknown;
  try {
    ({ id, token } = await req.json());
  } catch {
    return json({ error: 'body' }, 400);
  }
  if (typeof id !== 'string' || typeof token !== 'string' || !UUID.test(id) || !TOKEN.test(token)) {
    return json({ url: null });
  }

  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: view, error } = await admin.rpc('proposal_view', { p_id: id, p_token: token });
  if (error) return json({ error: 'lookup' }, 500);
  const v = view as { side?: 'man' | 'woman'; state?: string } | null;
  if (!v || v.state !== 'mutual' || (v.side !== 'man' && v.side !== 'woman')) return json({ url: null });

  const { data: proposal } = await admin.from('proposals').select('man_id, woman_id').eq('id', id).maybeSingle();
  if (!proposal) return json({ url: null });
  const otherId = v.side === 'man' ? proposal.woman_id : proposal.man_id;
  const { data: other } = await admin.from('registrations').select('photo_path').eq('id', otherId).maybeSingle();
  if (!other?.photo_path) return json({ url: null });

  const { data, error: signError } = await admin.storage.from('photos').createSignedUrl(other.photo_path, 600);
  return json({ url: signError ? null : data.signedUrl });
});
