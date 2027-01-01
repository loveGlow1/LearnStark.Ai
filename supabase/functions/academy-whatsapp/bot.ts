// The WhatsApp assistant's brain: plain rules, no AI cost, no guessing. Pure functions so they are easy to test.
export type Plan = { title: string; price_ngn: number; access_days: number | null; viewing_days: number | null; scope?: string };
export type Ctx = { plans: Plan[]; site: string; supportEmail: string; company: string; first?: string };

const naira = (n: number) => "₦" + n.toLocaleString("en-NG");

function accessText(p: Plan) {
  if ((p.access_days ?? 0) >= 36500) return "lifetime access";
  if (p.viewing_days) return `${p.viewing_days} viewing days within ${p.access_days ?? 31} days`;
  return `${p.access_days ?? 31}-day access`;
}

export const MENU = (c: Ctx) =>
  `Hi${c.first ? " " + c.first : ""}! 👋 Welcome to *Learn Stark AI Video Academy*.\n\nReply with a number:\n1️⃣ Courses & prices\n2️⃣ How it works\n3️⃣ Payment help\n4️⃣ Refunds\n5️⃣ Watch offline / data\n6️⃣ Talk to a person\n\nOr just type a question. Type *menu* any time.`;

export function plansText(c: Ctx) {
  if (!c.plans.length) return `Our plans are being updated. Please check ${c.site} or reply *6* to talk to a person.`;
  const lines = c.plans.map((p) => `• *${p.title}*: ${naira(p.price_ngn)} (${accessText(p)})`);
  return `Here are our plans (prices in Naira):\n\n${lines.join("\n")}\n\nSee details and pay securely: ${c.site}/#pricing\n\nReply *menu* for more.`;
}

export function reply(textIn: string, c: Ctx): { text: string; handoff?: boolean } {
  const t = (textIn || "").trim().toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();
  const has = (...w: string[]) => w.some((x) => t.includes(x));

  if (!t || /^(hi|hello|hey|hola|good (morning|afternoon|evening)|menu|start|help|0)$/.test(t)) return { text: MENU(c) };
  if (t === "6" || has("human", "person", "agent", "talk to", "speak to", "call me", "complaint")) {
    return { handoff: true, text: `Thanks! A real person from ${c.company} will reply here as soon as they can. You can also email ${c.supportEmail}.\n\nTo help us, please send your *email used on the site* and a short description of the issue.` };
  }
  if (t === "1" || has("price", "cost", "how much", "naira", "plan", "course", "package", "bundle", "discovery", "starter", "mastery")) return { text: plansText(c) };
  if (t === "2" || has("how does", "how it works", "how do i", "start learning", "what will i learn", "who is it for")) {
    return { text: `How it works:\n1. Choose a plan at ${c.site}/#pricing\n2. Pay securely with Paystack (card, bank transfer or USSD)\n3. Your account is created automatically and your courses unlock\n4. Watch the lessons, download the PDFs, and save lessons for offline viewing\n\nNo payment, no account: you only pay for what you choose. Reply *menu* for more.` };
  }
  if (t === "3" || has("pay", "paid", "payment", "transfer", "debit", "charged", "receipt", "didn t get", "not unlocked", "can t log", "cant log", "password", "login", "log in", "sign in")) {
    return { handoff: has("paid", "charged", "debited", "not unlocked", "didn t get"), text: `Payment & sign-in help:\n• Pay at ${c.site}/#pricing with card, bank transfer or USSD through Paystack.\n• After paying, your account opens automatically. Use the same email you paid with.\n• Forgot your password? Open ${c.site}/login and tap *Forgot password?* (check spam too).\n• Paid but not unlocked? Reply *6* with your email and payment reference and we will fix it.\n\nNever share your card PIN or OTP with anyone, including us.` };
  }
  if (t === "4" || has("refund", "money back", "cancel")) {
    return { text: `Our refund terms are in the Refund Policy: ${c.site}/refunds\n\nIf you have a problem with a payment or want to ask about a refund, reply *6* and a person will help.` };
  }
  if (t === "5" || has("offline", "data", "download", "no network", "mb", "gb")) {
    return { text: `Data-friendly learning:\n• You can *save lessons for offline viewing* inside your dashboard and watch them later without internet.\n• Video files themselves can't be downloaded to your phone gallery. PDFs and study files can.\n\nReply *menu* for more.` };
  }
  if (has("thank", "thanks", "thx", "ok great", "nice")) return { text: `You're welcome! 🙏 Reply *menu* any time you need anything.` };
  if (has("certificate", "job", "income", "earn", "guarantee")) {
    return { text: `We teach the skill. We can't promise income or jobs, because results depend on your effort. You can read what each course covers at ${c.site}.\n\nReply *menu* for more or *6* to talk to a person.` };
  }
  return { text: `Sorry, I didn't quite get that. 🙈\n\n${MENU(c)}` };
}

/** Pulls the text, sender and message id out of a WhatsApp Cloud API webhook body. */
export function parseIncoming(body: any): { id: string; from: string; name?: string; type: string; text: string }[] {
  const out: { id: string; from: string; name?: string; type: string; text: string }[] = [];
  for (const entry of body?.entry || []) for (const ch of entry?.changes || []) {
    const v = ch?.value; if (!v?.messages) continue;
    for (const m of v.messages) {
      const name = v.contacts?.find((c: any) => c.wa_id === m.from)?.profile?.name;
      const text = m.type === "text" ? m.text?.body || "" : m.type === "interactive" ? m.interactive?.button_reply?.title || m.interactive?.list_reply?.title || "" : "";
      out.push({ id: String(m.id), from: String(m.from), name, type: String(m.type), text });
    }
  }
  return out;
}
