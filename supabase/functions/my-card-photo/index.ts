// מחזיר לבעל הקישור האישי קישור חתום (10 דקות) לתמונה של הכרטיס שלו.
// האימות נעשה במסד, באותה פונקציה שמשרתת את מסך "הכרטיס שלי" (public.my_card_get):
// בלי מזהה וסוד תקפים אין תמונה. מפתח ה-service role משמש רק לחתימת הקישור.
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
  const { data: card, error } = await admin.rpc('my_card_get', { p_id: id, p_token: token });
  if (error) return json({ error: 'lookup' }, 500);
  const path = (card as { photo_path?: string | null } | null)?.photo_path;
  if (!path) return json({ url: null });

  const { data, error: signError } = await admin.storage.from('photos').createSignedUrl(path, 600);
  return json({ url: signError ? null : data.signedUrl });
});
