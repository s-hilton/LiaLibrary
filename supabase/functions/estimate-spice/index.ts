// Estimates how spicy (sexually explicit) a book is, 0–5, from what readers and reviewers say about it online.
// Any genre: romance, fantasy, thrillers, horror, literary fiction... A book with no sex scenes is 0.
// Called by the app (lib/spice.ts) for books Readark hasn't rated.
//
// Uses Google's Gemini API on its free tier: needs the GEMINI_API_KEY secret, a free key from Google AI
// Studio. The free tier allows only so many requests a minute and a day, per model, so this tries the
// Flash models the key can use in turn (newest first), each with Google Search to read what readers say,
// and without it if that model's free tier doesn't include search. GEMINI_MODEL picks one model instead.
// When every model is used up for the day it answers 429, and the app tries again on a later visit.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const API = "https://generativelanguage.googleapis.com/v1beta";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const SYSTEM = `You rate how spicy books are: how much sexual content they have and how explicit it is.
Use this scale, whatever the genre:
0 = none: no sex scenes at all (kissing at most), or fully closed-door with nothing on the page
1 = mild: kissing and tension, sex only implied or fade-to-black
2 = warm: a few brief sex scenes, not very explicit
3 = steamy: several open-door scenes with some explicit detail
4 = hot: frequent, explicit scenes
5 = scorching: very explicit and frequent; sex is central to the book, often with kink
Look up what readers and reviewers say about this specific book's spice or sexual content (romance.io, Goodreads reviews, StoryGraph, blogs, the author's own spice notes). If it's part of a series, rate this book, not the series. Don't confuse it with other books of the same title.
If you can't find enough about the book to judge, use null rather than guessing. For a book that is plainly not sexual (a classic, a children's book, a cozy mystery), 0 is fine.
End your reply with one line of JSON and nothing after it: {"spice": <0-5 or null>, "note": "<one short sentence on why>"}`;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });

/** The last {...} in the reply that parses and has a spice field. */
function readVerdict(text: string): { spice: number | null; note?: string } | null {
  const found = text.match(/\{[^{}]*"spice"[^{}]*\}/g) ?? [];
  for (const raw of found.reverse()) {
    try {
      const v = JSON.parse(raw);
      if (v.spice === null) return { spice: null, note: v.note };
      const n = Number(v.spice);
      if (Number.isFinite(n)) return { spice: Math.max(0, Math.min(5, Math.round(n))), note: typeof v.note === "string" ? v.note.slice(0, 200) : undefined };
    } catch {
      // try the one before
    }
  }
  return null;
}

// deno-lint-ignore no-explicit-any
type Any = any;

/** "models/gemini-2.5-flash" → [2, 5]: for putting newer models first. */
const version = (name: string) => (name.match(/(\d+(?:\.\d+)*)/)?.[1] ?? "0").split(".").map(Number);
const newerFirst = (a: string, b: string) => {
  const [x, y] = [version(a), version(b)];
  for (let i = 0; i < Math.max(x.length, y.length); i++) if ((y[i] ?? 0) !== (x[i] ?? 0)) return (y[i] ?? 0) - (x[i] ?? 0);
  return a.length - b.length; // "gemini-2.5-flash" before "gemini-2.5-flash-lite"
};

/** The Flash text models this key can call, newest first; remembered while this instance is warm. */
let modelList: { names: string[]; at: number } | null = null;
async function flashModels(key: string): Promise<string[]> {
  const chosen = Deno.env.get("GEMINI_MODEL");
  if (chosen) return [chosen.replace(/^models\//, "")];
  if (modelList && Date.now() - modelList.at < 6 * 60 * 60 * 1000) return modelList.names;
  const res = await fetch(`${API}/models?pageSize=200`, { headers: { "x-goog-api-key": key }, signal: AbortSignal.timeout(10000) });
  if (res.status === 400 || res.status === 401 || res.status === 403) throw Object.assign(new Error("bad key"), { status: 503 });
  if (!res.ok) throw Object.assign(new Error(`models ${res.status}`), { status: 502 });
  const body = await res.json();
  const names: string[] = (body.models ?? [])
    .filter((m: Any) => (m.supportedGenerationMethods ?? []).includes("generateContent"))
    .map((m: Any) => String(m.name).replace(/^models\//, ""))
    // Plain text Flash models: not image, speech, live, embedding or experimental ones.
    .filter((n: string) => /^gemini-[\d.]+-flash(-lite)?$/.test(n));
  names.sort(newerFirst);
  modelList = { names, at: Date.now() };
  return names;
}

type Outcome = { verdict: { spice: number | null; note?: string } } | { retry: "next-model" | "no-search" } | { fail: number };

async function ask(key: string, model: string, book: string, search: boolean): Promise<Outcome> {
  const res = await fetch(`${API}/models/${model}:generateContent`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: SYSTEM }] },
      contents: [{ role: "user", parts: [{ text: book }] }],
      ...(search ? { tools: [{ google_search: {} }] } : {}),
      generationConfig: { temperature: 0.2 },
    }),
    signal: AbortSignal.timeout(60000),
  });
  if (res.status === 429) return { retry: "next-model" }; // this model's free allowance is used up for now
  if (res.status === 404) return { retry: "next-model" };
  if (res.status === 401 || res.status === 403) {
    const text = await res.text();
    // Search not in this model's free tier: ask without it. Otherwise the key itself is the problem.
    return search && /search|ground|tool/i.test(text) ? { retry: "no-search" } : { fail: 503 };
  }
  if (res.status === 400) {
    const text = await res.text();
    if (/API_KEY_INVALID|API key not valid/i.test(text)) return { fail: 503 };
    return search ? { retry: "no-search" } : { retry: "next-model" };
  }
  if (!res.ok) return { fail: 502 };
  const body = await res.json();
  if (body.promptFeedback?.blockReason) return { verdict: { spice: null, note: "Couldn't rate this one." } };
  const text = (body.candidates?.[0]?.content?.parts ?? []).map((p: Any) => (typeof p.text === "string" ? p.text : "")).join("");
  return { verdict: readVerdict(text) ?? { spice: null } };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "Use POST" }, 405);

  const key = Deno.env.get("GEMINI_API_KEY");
  if (!key) return json({ error: "Spice estimates aren't set up yet (no GEMINI_API_KEY secret)." }, 503);

  let title = "", author = "";
  try {
    const body = await req.json();
    title = String(body?.title ?? "").trim().slice(0, 300);
    author = String(body?.author ?? "").trim().slice(0, 200);
  } catch {
    return json({ error: "Send JSON with a title and author." }, 400);
  }
  if (!title) return json({ error: "A title is needed." }, 400);
  const book = `Book: "${title}"${author ? ` by ${author}` : ""}`;

  try {
    const models = await flashModels(key);
    if (!models.length) return json({ error: "No Gemini Flash model is available to this key." }, 503);
    for (const model of models) {
      for (const search of [true, false]) {
        const out = await ask(key, model, book, search);
        if ("verdict" in out) return json(out.verdict);
        if ("fail" in out) return json({ error: out.fail === 503 ? "The GEMINI_API_KEY secret isn't valid." : "Gemini couldn't answer." }, out.fail);
        if (out.retry === "next-model") break;
        // "no-search": ask the same model again without Google Search
      }
    }
    return json({ error: "Today's free Gemini allowance is used up; try again later." }, 429);
  } catch (e) {
    const status = (e as { status?: number }).status ?? 502;
    console.error("estimate-spice:", (e as Error).message);
    return json({ error: status === 503 ? "The GEMINI_API_KEY secret isn't valid." : "Couldn't reach Gemini." }, status);
  }
});
