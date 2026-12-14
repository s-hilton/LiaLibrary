// Keeps a copy of a cover picture someone found on the web (for a book the catalogues don't have), so
// it never disappears when the website it came from changes. Called by the app (lib/customCover.ts).
//
// POST JSON { "url": "https://…/cover.jpg" } with the reader's sign-in  →  { "url": "<public link to the copy>" }
//                                                                        or { "error": "<readable reason>" } (also with status 200, so the app can show it)
//
// The picture is fetched here (the browser can't, for most websites), checked to really be a JPEG,
// PNG, WebP or GIF of at most 5 MB, and stored in the public book-covers bucket in the reader's own
// folder (named after the user id their sign-in proves), under a random name.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });

const MAX_BYTES = 5 * 1024 * 1024;
const BUCKET = "book-covers";

/** What kind of picture the bytes are, by their first few bytes; null if not one we keep. */
function kindOf(b: Uint8Array): { type: string; ext: string } | null {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { type: "image/jpeg", ext: "jpg" };
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return { type: "image/png", ext: "png" };
  if (b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46) return { type: "image/gif", ext: "gif" };
  if (String.fromCharCode(...b.slice(0, 4)) === "RIFF" && String.fromCharCode(...b.slice(8, 12)) === "WEBP") {
    return { type: "image/webp", ext: "webp" };
  }
  return null;
}

/** Reads the response body, giving up past the size limit. */
async function readCapped(res: Response): Promise<Uint8Array | null> {
  const reader = res.body?.getReader();
  if (!reader) return null;
  const parts: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > MAX_BYTES) {
      await reader.cancel();
      return null;
    }
    parts.push(value);
  }
  const out = new Uint8Array(size);
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "Use POST." }, 405);

  const auth = req.headers.get("authorization") ?? "";
  const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: who } = await supabase.auth.getUser(auth.replace(/^Bearer\s+/i, ""));
  const userId = who?.user?.id;
  if (!userId) return json({ error: "Sign in to add a cover." });

  let url: URL;
  try {
    const body = await req.json();
    url = new URL(String(body?.url ?? "").trim());
  } catch {
    return json({ error: "That doesn’t look like a link." });
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return json({ error: "That doesn’t look like a link to a picture." });

  let bytes: Uint8Array | null;
  try {
    const res = await fetch(url, {
      redirect: "follow",
      signal: AbortSignal.timeout(15000),
      headers: { accept: "image/avif,image/webp,image/png,image/jpeg,image/*;q=0.8", "user-agent": "Mozilla/5.0 (Lore reading app cover saver)" },
    });
    if (!res.ok) return json({ error: "That website wouldn’t give us the picture. Try another one, or save it to your photos and choose it from there." });
    const length = Number(res.headers.get("content-length") ?? 0);
    if (length > MAX_BYTES) return json({ error: "That picture is too big (over 5 MB). Try a smaller one." });
    bytes = await readCapped(res);
  } catch {
    return json({ error: "That picture couldn’t be reached. Check the link, or save it to your photos and choose it from there." });
  }
  if (!bytes) return json({ error: "That picture is too big (over 5 MB). Try a smaller one." });

  const kind = kindOf(bytes);
  if (!kind) {
    return json({ error: "That link isn’t a picture. In Google Images, open the cover, then copy the picture itself (or its image address), not the page." });
  }

  const path = `${userId}/${crypto.randomUUID()}.${kind.ext}`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, bytes, { contentType: kind.type });
  if (error) return json({ error: `The cover couldn’t be saved: ${error.message}` });
  return json({ url: supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl });
});
