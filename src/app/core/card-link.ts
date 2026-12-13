/** הקישור האישי של נרשם: /my-card#<מזהה הכרטיס>.<סוד>. הסוד נמצא אחרי # ולכן לא נשלח לשרת האתר. */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const TOKEN = /^[A-Za-z0-9_-]{20,200}$/;

const hex = (bytes: Uint8Array) => Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');

/** סוד אקראי של 256 ביט, בקידוד base64url. */
export function newToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** SHA-256 של הסוד בהקסדצימלי. רק הגיבוב נשמר במסד. */
export async function hashToken(token: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
  return hex(new Uint8Array(digest));
}

export function buildCardLink(origin: string, id: string, token: string): string {
  return `${origin}/my-card#${id}.${token}`;
}

export function parseCardLink(fragment: string | null | undefined): { id: string; token: string } | null {
  if (!fragment) return null;
  const dot = fragment.indexOf('.');
  if (dot < 0) return null;
  const id = fragment.slice(0, dot).toLowerCase();
  const token = fragment.slice(dot + 1);
  return UUID.test(id) && TOKEN.test(token) ? { id, token } : null;
}

/**
 * שם קובץ לתמונה שמועלית בעריכה. הסיומת האקראית נדרשת כי אורח אינו יכול לדרוס קובץ קיים.
 */
export function replacementPhotoPath(id: string): string {
  return `${id}-${hex(crypto.getRandomValues(new Uint8Array(4)))}.jpg`;
}
