// Lead alarm: polls Meta lead forms every minute and pushes new leads to Telegram.
// Secrets: TELEGRAM_BOT_TOKEN, META_TOKEN. Binding: DB (D1). See README.md.

const OVERLAP = 3600; // re-check the last hour, in case Meta lists a lead late
const FAILS_BEFORE_WARNING = 3;
const WARNING_INTERVAL = 6 * 3600;
const HEARTBEAT_HOUR = 9; // Singapore time
const SGT = 8 * 3600;
// Cloudflare's free plan allows 50 requests and 50 database queries per run. The newest
// forms are checked every minute; older ones take turns, and still lose no leads.
const NEWEST_FORMS = 20;
const OLDER_FORMS_PER_RUN = 8;

export default {
  async scheduled(_event, env) {
    await run(env);
  },
};

export async function run(env, now = Math.floor(Date.now() / 1000)) {
  if (!env.TELEGRAM_BOT_TOKEN) return console.log("Waiting for TELEGRAM_BOT_TOKEN");
  const chat = (await getState(env, "chat_id")) ?? (await pair(env));
  if (!chat) return console.log("Waiting for Telegram pairing");
  if (!env.META_TOKEN) return console.log("Waiting for META_TOKEN");

  let start = await getState(env, "started_at");
  if (!start) {
    start = String(now);
    await setState(env, "started_at", start);
  }

  let result;
  try {
    result = await checkLeads(env, chat, Number(start), now);
  } catch (e) {
    result = { errors: [e.message] };
  }
  await reportHealth(env, chat, result.errors.map((e) => redact(env, e)), result.watching, now);
}

// --- Leads ---

async function checkLeads(env, chat, start, now) {
  const errors = [];
  const pages = await graphAll(env.META_TOKEN, "me/accounts", { fields: "id,name,access_token" });
  if (!pages.length) throw new Error("Meta token has no Facebook Page assigned to it");

  const forms = [];
  const watching = [];
  for (const page of pages) {
    try {
      const all = await graphAll(page.access_token, `${page.id}/leadgen_forms`, { fields: "id,name,status,created_time" });
      const active = all.filter((f) => f.status === "ACTIVE");
      forms.push(...active.map((form) => ({ page, form })));
      watching.push(`${page.name}: ${active.length} active form${active.length === 1 ? "" : "s"}`);
    } catch (e) {
      errors.push(`Page "${page.name}": ${e.message}`);
    }
  }

  const saved = await env.DB.prepare("SELECT key, value FROM state WHERE key LIKE ?").bind("form:%").all();
  const checked = new Map(saved.results.map((row) => [row.key, Number(row.value)]));
  for (const { page, form } of pickForms(forms, now)) {
    try {
      await checkForm(env, chat, page, form, checked.get(`form:${form.id}`) ?? start, start, now);
    } catch (e) {
      errors.push(`Form "${form.name}": ${e.message}`);
    }
  }
  return { errors, watching };
}

export function pickForms(forms, now) {
  const sorted = forms.toSorted((a, b) => Date.parse(b.form.created_time) - Date.parse(a.form.created_time));
  const older = sorted.slice(NEWEST_FORMS);
  const turns = Math.ceil(older.length / OLDER_FORMS_PER_RUN) || 1;
  const from = (Math.floor(now / 60) % turns) * OLDER_FORMS_PER_RUN;
  return [...sorted.slice(0, NEWEST_FORMS), ...older.slice(from, from + OLDER_FORMS_PER_RUN)];
}

async function checkForm(env, chat, page, form, checked, start, now) {
  const since = Math.max(start, checked - OVERLAP) - 1;
  const leads = await graphAll(page.access_token, `${form.id}/leads`, {
    fields: "id,created_time,field_data",
    filtering: JSON.stringify([{ field: "time_created", operator: "GREATER_THAN", value: since }]),
  });

  for (const lead of leads.reverse()) {
    const seen = await env.DB.prepare("SELECT 1 FROM seen WHERE lead_id = ?").bind(lead.id).first();
    if (seen) continue;
    // Send before recording: a rare duplicate alert is better than a lost lead.
    await sendLead(env, chat, form, lead);
    await env.DB.prepare("INSERT OR IGNORE INTO seen VALUES (?, ?)").bind(lead.id, now).run();
  }
  // Only write when it matters, to stay well inside the free tier.
  if (now - checked >= 600) await setState(env, `form:${form.id}`, String(now));
}

async function sendLead(env, chat, form, lead) {
  const { text, whatsapp } = formatLead(form, lead);
  const message = { chat_id: chat, text };
  if (whatsapp) {
    message.reply_markup = { inline_keyboard: [[{ text: "WhatsApp now", url: whatsapp }]] };
  }
  await telegram(env, "sendMessage", message);
}

export function formatLead(form, lead) {
  const fields = (lead.field_data ?? []).map((f) => [f.name, (f.values ?? []).join(", ")]);
  const phone = fields.find(([name]) => /phone|mobile|whatsapp/i.test(name))?.[1];
  const time = new Date(lead.created_time).toLocaleString("en-SG", {
    timeZone: "Asia/Singapore", dateStyle: "medium", timeStyle: "short",
  });
  const text = [
    "🚨 NEW LEAD",
    `Form: ${form.name}`,
    `Submitted: ${time}`,
    "",
    ...fields.map(([name, value]) => `${name.replaceAll("_", " ")}: ${value}`),
  ].join("\n").slice(0, 4000);
  const number = whatsappNumber(phone);
  return { text, whatsapp: number && `https://wa.me/${number}` };
}

export function whatsappNumber(phone) {
  const digits = (phone ?? "").replace(/\D/g, "");
  if (/^[3689]\d{7}$/.test(digits)) return `65${digits}`; // local Singapore number
  return digits.length >= 10 && digits.length <= 15 ? digits : null;
}

// --- Health ---

async function reportHealth(env, chat, errors, watching, now) {
  const fails = Number((await getState(env, "fails")) ?? 0);
  const warnedAt = Number((await getState(env, "warned_at")) ?? 0);

  if (errors.length) {
    console.error(errors.join(" | "));
    // Stop counting at the threshold, so a long outage does not write every minute.
    const count = Math.min(fails + 1, FAILS_BEFORE_WARNING);
    if (count !== fails) await setState(env, "fails", String(count));
    if (count >= FAILS_BEFORE_WARNING && now - warnedAt >= WARNING_INTERVAL) {
      await telegram(env, "sendMessage", {
        chat_id: chat,
        text: `⚠️ LEAD ALARM PROBLEM\nSome leads may not be reaching you. Check Meta directly.\n\n${errors.join("\n")}`.slice(0, 4000),
      });
      await setState(env, "warned_at", String(now));
    }
    return;
  }

  if (fails) await setState(env, "fails", "0");
  if (warnedAt) {
    await telegram(env, "sendMessage", { chat_id: chat, text: "✅ Lead alarm is working again." });
    await setState(env, "warned_at", "0");
  }

  const local = new Date((now + SGT) * 1000);
  const today = local.toISOString().slice(0, 10);
  const last = await getState(env, "heartbeat");
  if (!last) {
    await telegram(env, "sendMessage", {
      chat_id: chat,
      text: `✅ Connected to Meta. New leads will appear here.\n\nWatching:\n${watching.join("\n")}`.slice(0, 4000),
    });
    await setState(env, "heartbeat", today);
  } else if (last !== today && local.getUTCHours() >= HEARTBEAT_HOUR) {
    const row = await env.DB.prepare("SELECT COUNT(*) AS n FROM seen WHERE alerted_at > ?").bind(now - 86400).first();
    await telegram(env, "sendMessage", {
      chat_id: chat, disable_notification: true,
      text: `✅ Lead alarm is still working. Leads in the last 24 hours: ${row.n}`,
    });
    await setState(env, "heartbeat", today);
  }
}

// --- Telegram ---

// Leads are personal data, so only a chat that sends the pairing code can receive them.
async function pair(env) {
  const code = await getState(env, "pair_code");
  if (!code) return null;
  const updates = await telegram(env, "getUpdates", { allowed_updates: ["message"], offset: -100 });
  const match = updates.find(
    ({ message: m }) => m?.chat?.type === "private" && m.text?.trim().replace(/^\/start\s+/, "") === code,
  );
  if (!match) return null;
  const chat = String(match.message.chat.id);
  await setState(env, "chat_id", chat);
  await telegram(env, "sendMessage", {
    chat_id: chat,
    text: env.META_TOKEN ? "✅ Telegram connected." : "✅ Telegram connected. Next step: add the Meta token.",
  });
  return chat;
}

async function telegram(env, method, body) {
  const res = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/${method}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10000),
  });
  const data = await res.json();
  if (!data.ok) throw new Error(`Telegram: ${data.description}`);
  return data.result;
}

// --- Meta ---

async function graphAll(token, path, params) {
  const out = [];
  let after;
  do {
    const query = new URLSearchParams({ ...params, limit: "100", ...(after && { after }) });
    const res = await fetch(`https://graph.facebook.com/v24.0/${path}?${query}`, {
      headers: { authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(10000),
    });
    const data = await res.json();
    if (data.error) throw new Error(`Meta: ${data.error.message} (code ${data.error.code})`);
    out.push(...(data.data ?? []));
    after = data.paging?.next && data.paging.cursors?.after;
  } while (after);
  return out;
}

// --- Helpers ---

function redact(env, text) {
  return text.replaceAll(env.TELEGRAM_BOT_TOKEN, "[hidden]").replaceAll(env.META_TOKEN, "[hidden]");
}

async function getState(env, key) {
  return (await env.DB.prepare("SELECT value FROM state WHERE key = ?").bind(key).first())?.value ?? null;
}

async function setState(env, key, value) {
  await env.DB.prepare("INSERT OR REPLACE INTO state VALUES (?, ?)").bind(key, value).run();
}
