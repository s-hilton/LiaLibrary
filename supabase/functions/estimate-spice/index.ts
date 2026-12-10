// Estimates how spicy (sexually explicit) a book is, 0–5, from what readers and reviewers say about it online.
// Any genre: romance, fantasy, thrillers, horror, literary fiction... A book with no sex scenes is 0.
// Called by the app (lib/spice.ts) for books Readark hasn't rated. Needs the ANTHROPIC_API_KEY secret.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import Anthropic from "npm:@anthropic-ai/sdk@1.19.0";

const MODEL = "claude-opus-5-5";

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
Search the web for what readers and reviewers say about this specific book's spice or sexual content (romance.io, Goodreads reviews, StoryGraph, blogs, the author's own spice notes). If it's part of a series, rate this book, not the series. Don't confuse it with other books of the same title.
If you can't find enough about the book to judge, use null rather than guessing. For a book that is plainly not sexual (a classic, a children's book, a cozy mystery), 0 is fine without much searching.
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

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "Use POST" }, 405);

  const key = Deno.env.get("ANTHROPIC_API_KEY");
  if (!key) return json({ error: "Spice estimates aren't set up yet (no ANTHROPIC_API_KEY secret)." }, 503);

  let title = "", author = "";
  try {
    const body = await req.json();
    title = String(body?.title ?? "").trim().slice(0, 300);
    author = String(body?.author ?? "").trim().slice(0, 200);
  } catch {
    return json({ error: "Send JSON with a title and author." }, 400);
  }
  if (!title) return json({ error: "A title is needed." }, 400);

  const client = new Anthropic({ apiKey: key });
  const messages: Anthropic.Beta.BetaMessageParam[] = [
    { role: "user", content: `Book: "${title}"${author ? ` by ${author}` : ""}` },
  ];
  try {
    let text = "";
    // The server pauses long search runs (pause_turn); send the reply back to let it finish.
    for (let round = 0; round < 3; round++) {
      const res = await client.beta.messages.create({
        model: MODEL,
        max_tokens: 4000,
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        output_config: { effort: "low" },
        system: SYSTEM,
        tools: [{ type: "web_search_20260318", name: "web_search", max_uses: 3 }],
        messages,
      });
      if (res.stop_reason === "refusal") return json({ spice: null, note: "Couldn't rate this one." });
      text += res.content.map((b) => (b.type === "text" ? b.text : "")).join("");
      if (res.stop_reason !== "pause_turn") break;
      messages.push({ role: "assistant", content: res.content });
    }
    const verdict = readVerdict(text);
    return json(verdict ?? { spice: null });
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return json({ error: "Busy, try again shortly." }, 429);
    if (e instanceof Anthropic.AuthenticationError) return json({ error: "The ANTHROPIC_API_KEY secret isn't valid." }, 503);
    if (e instanceof Anthropic.APIError) return json({ error: `Claude API error ${e.status}` }, 502);
    return json({ error: "Couldn't reach Claude." }, 502);
  }
});
