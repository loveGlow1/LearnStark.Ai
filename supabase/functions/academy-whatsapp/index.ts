// LearnStark WhatsApp assistant (WhatsApp Business Cloud API webhook).
//   GET  /  Meta's webhook check (hub.verify_token)
//   POST /  incoming messages, signed with X-Hub-Signature-256; answers with rule-based replies from the live plan prices
// Secrets: WHATSAPP_TOKEN, WHATSAPP_PHONE_ID, WHATSAPP_VERIFY_TOKEN, WHATSAPP_APP_SECRET; optional SITE_URL, SUPPORT_EMAIL, ADMIN_ALERT_EMAIL.
import { createClient } from "npm:@supabase/supabase-js@2";
import { reply, parseIncoming, MENU } from "./bot.ts";

const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false, autoRefreshToken: false } });
const env = (k: string) => Deno.env.get(k) || "";
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { "Content-Type": "application/json" } });

async function hmacHex(secret: string, body: string) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return Array.from(new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(body))), (b) => b.toString(16).padStart(2, "0")).join("");
}
const same = (a: string, b: string) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };

async function send(to: string, text: string) {
  const res = await fetch(`https://graph.facebook.com/v21.0/${env("WHATSAPP_PHONE_ID")}/messages`, {
    method: "POST", headers: { Authorization: `Bearer ${env("WHATSAPP_TOKEN")}`, "Content-Type": "application/json" },
    body: JSON.stringify({ messaging_product: "whatsapp", to, type: "text", text: { body: text.slice(0, 3800), preview_url: true } })
  });
  if (!res.ok) console.error("whatsapp send failed", res.status);
}

async function ctx(first?: string) {
  const { data: ready } = await sb.rpc("academy_ready_packages");
  const { data: pk } = await sb.from("academy_packages").select("id, title, price_ngn, access_days, viewing_days, scope").eq("published", true).order("price_ngn");
  return {
    plans: (pk || []).filter((p: any) => (ready || []).includes(p.id)),
    site: (env("SITE_URL") || "https://aivid-aca.vercel.app").replace(/\/$/, ""),
    supportEmail: env("SUPPORT_EMAIL") || "support@quickstark.tech", company: "LearnStark Technologies Limited", first
  };
}

Deno.serve(async (req) => {
  if (!env("WHATSAPP_VERIFY_TOKEN") || !env("WHATSAPP_APP_SECRET")) return json({ error: "WhatsApp is not set up yet." }, 503);
  const url = new URL(req.url);
  if (req.method === "GET") {
    const ok = url.searchParams.get("hub.mode") === "subscribe" && same(url.searchParams.get("hub.verify_token") || "", env("WHATSAPP_VERIFY_TOKEN"));
    return ok ? new Response(url.searchParams.get("hub.challenge") || "", { status: 200 }) : json({ error: "Forbidden" }, 403);
  }
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const raw = await req.text();
  const sig = (req.headers.get("x-hub-signature-256") || "").replace(/^sha256=/, "");
  if (!same(sig, await hmacHex(env("WHATSAPP_APP_SECRET"), raw))) return json({ error: "Bad signature" }, 401);

  try {
    const msgs = parseIncoming(JSON.parse(raw));
    for (const m of msgs) {
      // Meta re-delivers: answer each message once
      const { error: dup } = await sb.from("academy_wa_messages").insert({ wa_message_id: m.id, phone: m.from, body: m.text.slice(0, 1000) });
      if (dup) continue;
      if (!m.text) { await send(m.from, `I can only read text messages for now. 🙂\n\n${MENU(await ctx(m.name?.split(" ")[0]))}`); continue; }
      const r = reply(m.text, await ctx(m.name?.split(" ")[0]));
      await send(m.from, r.text);
      if (r.handoff) await sb.from("academy_wa_messages").update({ needs_human: true }).eq("wa_message_id", m.id);
    }
  } catch (e) { console.error("whatsapp webhook error", e); }
  return json({ ok: true }); // always 200 so Meta doesn't keep retrying
});
