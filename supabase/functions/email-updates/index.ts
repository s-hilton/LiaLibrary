// Emails readers their book news: a book they were waiting for is out, or Discover's "Waiting for
// what's next" found the next book after one they're watching. What's due comes from the database
// (public.email_notices(), supabase/migrations/20270101000000_email_updates.sql), one email per reader.
//
// POST, from the scheduled job (pg_cron, every 15 minutes), with header x-cron-secret (the Vault
// secret 'email_updates_secret', checked with public.is_email_cron_secret)
//   → sends what's due through Resend, marks those books as emailed  →  { "sent": n, "failed": n }
// POST { "unsubscribe": "<token>" } from the app's /unsubscribe page (the link in every email), or
// POST ?unsubscribe=<token> from a mail app's one-click unsubscribe (List-Unsubscribe-Post)
//   → turns the reader's email updates off  →  { "ok": true } or { "error": "<readable reason>" }
// (Not on GET: mail scanners open links in emails, and that mustn't unsubscribe anyone.)
//
// Secrets: RESEND_API_KEY, EMAIL_FROM ("Lore <updates@yourdomain.com>"),
// APP_URL (optional: the web app, for links). Without RESEND_API_KEY nothing is sent or marked, so
// nothing is lost while email is being set up.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

type Next = { title?: string; author?: string; released?: string | null; cover?: string | null; series?: string | null; position?: number | null; key?: string };
type Notice = {
  user_id: string;
  email: string;
  library_name: string;
  token: string | null;
  kind: "release" | "sequel";
  book_id: string;
  title: string;
  author: string;
  release_date: string | null;
  next: Next | null;
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** "4 Mar 2027", "Mar 2027" or "2027", as the app shows dates (lib/releases.ts). */
function formatDate(date: string) {
  const [y, m, d] = date.split("-");
  if (!m) return y;
  const month = MONTHS[Number(m) - 1] ?? m;
  return d ? `${Number(d)} ${month} ${y}` : `${month} ${y}`;
}
const today = () => new Date().toISOString().slice(0, 10);

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false },
});

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });

/** Turns the reader's email updates off. */
async function unsubscribe(token: string) {
  if (!/^[0-9a-f-]{36}$/i.test(token)) return json({ error: "This unsubscribe link isn't valid." });
  const { data } = await supabase.from("email_tokens").select("user_id").eq("token", token).maybeSingle();
  if (!data) return json({ error: "This unsubscribe link isn't valid any more." });
  const { error } = await supabase.from("libraries").update({ email_updates: false }).eq("user_id", data.user_id);
  if (error) return json({ error: "Something went wrong. Try again, or turn email updates off in Customize." });
  return json({ ok: true });
}

/** The reader's unsubscribe token, made the first time they're emailed. */
async function tokenFor(userId: string, known: string | null) {
  if (known) return known;
  const { data, error } = await supabase.from("email_tokens").upsert({ user_id: userId }, { onConflict: "user_id" }).select("token").single();
  if (error) throw error;
  return data.token as string;
}

function compose(notices: Notice[], unsubscribeUrl: string, appUrl: string | null) {
  const released = notices.filter((n) => n.kind === "release");
  const sequels = notices.filter((n) => n.kind === "sequel");
  const items: { html: string; text: string }[] = [];

  for (const n of released) {
    const by = n.author ? ` by ${n.author}` : "";
    const when = n.release_date === today() ? "is out today" : `came out ${formatDate(n.release_date!)}`;
    items.push({
      html: `<p style="margin:0 0 14px">🎉 <b>${esc(n.title)}</b>${esc(by)} ${esc(when)}. It's waiting on your shelf.</p>`,
      text: `- ${n.title}${by} ${when}. It's waiting on your shelf.`,
    });
  }
  for (const n of sequels) {
    const f = n.next ?? {};
    const title = f.title ?? "The next book";
    const by = f.author ? ` by ${f.author}` : "";
    const series = f.series ? ` (${f.series}${f.position != null ? ` #${f.position}` : ""})` : "";
    const date = !f.released
      ? "It's been announced, no date yet."
      : f.released <= today()
      ? `It's out now (${formatDate(f.released)}).`
      : `It comes out ${formatDate(f.released)}.`;
    const cover = f.cover && /^https:\/\//.test(f.cover)
      ? `<img src="${esc(f.cover)}" alt="" width="60" style="float:left;margin:0 12px 8px 0;border-radius:3px">`
      : "";
    items.push({
      html: `<div style="margin:0 0 14px;overflow:hidden">${cover}<p style="margin:0">📚 The next book after <b>${esc(n.title)}</b>: <b>${esc(title)}</b>${esc(by)}${esc(series)}. ${esc(date)}</p></div>`,
      text: `- The next book after ${n.title}: ${title}${by}${series}. ${date}`,
    });
  }

  const subject = notices.length > 1
    ? `${notices.length} updates for your library`
    : released.length
    ? `${released[0].title} is out!`
    : `The next book after ${sequels[0].title} is here`;
  const name = notices[0].library_name;
  const open = appUrl ? `<p style="margin:20px 0"><a href="${esc(appUrl)}" style="color:#B8763E">Open your library</a></p>` : "";
  const html =
    `<div style="font-family:Georgia,serif;max-width:520px;margin:0 auto;padding:20px;color:#2A1F18">` +
    `<p style="margin:0 0 18px">News for ${esc(name)}:</p>${items.map((i) => i.html).join("")}${open}` +
    `<p style="margin:28px 0 0;font-size:12px;color:#8A7A6C">You get these because email updates are on in Lore (Customize → Email updates). ` +
    `<a href="${esc(unsubscribeUrl)}" style="color:#8A7A6C">Unsubscribe</a></p></div>`;
  const text = `News for ${name}:\n\n${items.map((i) => i.text).join("\n")}\n\n` +
    (appUrl ? `Open your library: ${appUrl}\n\n` : "") +
    `Unsubscribe: ${unsubscribeUrl}\n`;
  return { subject, html, text };
}

async function send() {
  const apiKey = Deno.env.get("RESEND_API_KEY");
  const from = Deno.env.get("EMAIL_FROM");
  if (!apiKey || !from) return { skipped: "RESEND_API_KEY or EMAIL_FROM not set" };
  const appUrl = Deno.env.get("APP_URL") || null;
  const self = `${Deno.env.get("SUPABASE_URL")}/functions/v1/email-updates`;
  const base = appUrl?.replace(/\/+$/, "") ?? null;

  const { data, error } = await supabase.rpc("email_notices");
  if (error) throw error;
  const byUser = new Map<string, Notice[]>();
  for (const n of (data ?? []) as Notice[]) byUser.set(n.user_id, [...(byUser.get(n.user_id) ?? []), n]);

  let sent = 0;
  let failed = 0;
  for (const [userId, notices] of byUser) {
    try {
      const token = await tokenFor(userId, notices[0].token);
      const oneClick = `${self}?unsubscribe=${token}`;
      const unsubscribeUrl = base ? `${base}/unsubscribe?token=${token}` : oneClick;
      const { subject, html, text } = compose(notices, unsubscribeUrl, appUrl);
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          from,
          to: [notices[0].email],
          subject,
          html,
          text,
          headers: { "List-Unsubscribe": `<${oneClick}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
        }),
      });
      if (!res.ok) throw new Error(`Resend ${res.status}: ${await res.text()}`);
      sent++;

      // Marked only once sent, so a failure is tried again on the next run.
      const now = new Date().toISOString();
      const releases = notices.filter((n) => n.kind === "release").map((n) => n.book_id);
      if (releases.length) await supabase.from("books").update({ release_emailed_at: now }).in("id", releases);
      for (const n of notices.filter((n) => n.kind === "sequel")) {
        await supabase.from("books").update({ sequel_emailed_key: n.next?.key ?? null }).eq("id", n.book_id);
      }
    } catch (e) {
      failed++;
      console.error(`email to ${userId} failed:`, (e as Error).message);
    }
    await new Promise((r) => setTimeout(r, 250)); // inside Resend's rate limit
  }
  return { sent, failed };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") {
    return new Response("To stop these emails, turn off Email updates in the app, under Customize.", { status: 200 });
  }
  const url = new URL(req.url);
  const asked = url.searchParams.get("unsubscribe") ??
    ((await req.clone().json().catch(() => null)) as { unsubscribe?: unknown } | null)?.unsubscribe;
  if (typeof asked === "string") return unsubscribe(asked);

  const secret = req.headers.get("x-cron-secret");
  const { data: ok } = secret ? await supabase.rpc("is_email_cron_secret", { secret }) : { data: false };
  if (ok !== true) return new Response("Forbidden", { status: 403 });
  try {
    return Response.json(await send());
  } catch (e) {
    console.error(e);
    return Response.json({ error: (e as Error).message }, { status: 500 });
  }
});
