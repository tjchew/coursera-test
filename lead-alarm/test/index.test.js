import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { pickForms, run, whatsappNumber } from "../src/index.js";

const T0 = Date.UTC(2026, 11, 26, 4) / 1000; // noon in Singapore

function setup(t) {
  const db = new DatabaseSync(":memory:");
  db.exec(readFileSync(new URL("../schema.sql", import.meta.url), "utf8"));
  db.exec("INSERT INTO state VALUES ('pair_code', 'SECRET')");
  const DB = {
    prepare: (sql) => ({
      bind: (...args) => ({
        first: async () => db.prepare(sql).get(...args) ?? null,
        run: async () => db.prepare(sql).run(...args),
        all: async () => ({ results: db.prepare(sql).all(...args) }),
      }),
    }),
  };
  const w = { env: { DB, TELEGRAM_BOT_TOKEN: "TG", META_TOKEN: "META" }, sent: [], leads: [], updates: [], metaError: null, tgDown: false };
  w.pairNow = () => w.updates.push({ message: { text: "/start SECRET", chat: { id: 7, type: "private" } } });
  t.mock.method(console, "error", () => {});
  t.mock.method(console, "log", () => {});
  t.mock.method(globalThis, "fetch", async (url, opts) => {
    const u = new URL(url);
    const reply = (x) => new Response(JSON.stringify(x));
    if (u.host === "api.telegram.org") {
      if (u.pathname.endsWith("getUpdates")) return reply({ ok: true, result: w.updates });
      if (w.tgDown) return reply({ ok: false, description: "down" });
      w.sent.push(JSON.parse(opts.body));
      return reply({ ok: true, result: {} });
    }
    if (w.metaError) return reply({ error: { message: w.metaError, code: 190 } });
    if (u.pathname.endsWith("me/accounts")) return reply({ data: [{ id: "p", name: "Page", access_token: "PT" }] });
    if (u.pathname.endsWith("leadgen_forms"))
      return reply({ data: [{ id: "f", name: "Condo", status: "ACTIVE" }, { id: "old", name: "Old", status: "ARCHIVED" }] });
    assert.match(u.pathname, /\/f\/leads$/);
    const since = JSON.parse(u.searchParams.get("filtering"))[0].value;
    const hits = w.leads.filter((l) => Date.parse(l.created_time) / 1000 > since).reverse();
    const at = Number(u.searchParams.get("after") ?? 0); // one lead per page, to exercise paging
    return reply({ data: hits.slice(at, at + 1), paging: { cursors: { after: String(at + 1) }, ...(at + 1 < hits.length && { next: "x" }) } });
  });
  return w;
}
const lead = (id, at) => ({
  id, created_time: new Date(at * 1000).toISOString(),
  field_data: [{ name: "full_name", values: ["Ann"] }, { name: "phone_number", values: ["+6591234567"] }],
});
const alerts = (w) => w.sent.filter((m) => m.text.includes("NEW LEAD"));

test("ignores strangers without the pairing code", async (t) => {
  const w = setup(t);
  w.updates.push({ message: { text: "/start", chat: { id: 666, type: "private" } } });
  w.leads.push(lead("1", T0));
  await run(w.env, T0);
  assert.equal(w.sent.length, 0);
});

test("alerts each new lead once, skipping leads from before setup", async (t) => {
  const w = setup(t);
  w.pairNow();
  w.leads.push(lead("old", T0 - 500));
  await run(w.env, T0);
  assert.equal(alerts(w).length, 0);
  assert.ok(w.sent.some((m) => m.text.includes("Page: 1 active form")));
  w.leads.push(lead("1", T0 + 10), lead("2", T0 + 20));
  await run(w.env, T0 + 60);
  await run(w.env, T0 + 120);
  assert.equal(alerts(w).length, 2);
  assert.equal(alerts(w)[0].chat_id, "7");
  assert.match(alerts(w)[0].text, /Condo[\s\S]*full name: Ann/);
  assert.equal(alerts(w)[0].reply_markup.inline_keyboard[0][0].url, "https://wa.me/6591234567");
});

test("retries a lead when Telegram is down", async (t) => {
  const w = setup(t);
  w.pairNow();
  await run(w.env, T0);
  w.leads.push(lead("1", T0 + 10));
  w.tgDown = true;
  await run(w.env, T0 + 60);
  w.tgDown = false;
  await run(w.env, T0 + 120);
  assert.equal(alerts(w).length, 1);
});

test("delivers leads that arrived during a long Meta outage, warns once, then recovers", async (t) => {
  const w = setup(t);
  w.pairNow();
  await run(w.env, T0);
  w.metaError = "token META expired";
  for (let i = 1; i <= 200; i++) await run(w.env, T0 + i * 60);
  const warnings = w.sent.filter((m) => m.text.includes("PROBLEM"));
  assert.equal(warnings.length, 1);
  assert.match(warnings[0].text, /token \[hidden\] expired/);
  w.leads.push(lead("1", T0 + 300));
  w.metaError = null;
  await run(w.env, T0 + 201 * 60);
  assert.equal(alerts(w).length, 1);
  assert.ok(w.sent.some((m) => m.text.includes("working again")));
});

test("sends one daily heartbeat after 9am", async (t) => {
  const w = setup(t);
  w.pairNow();
  await run(w.env, T0);
  await run(w.env, T0 + 20 * 3600); // 8am
  const beats = () => w.sent.filter((m) => m.text.includes("still working")).length;
  assert.equal(beats(), 0);
  await run(w.env, T0 + 21 * 3600);
  await run(w.env, T0 + 22 * 3600);
  assert.equal(beats(), 1);
});

test("normalises phone numbers", () => {
  assert.equal(whatsappNumber("9123 4567"), "6591234567");
  assert.equal(whatsappNumber("+60 12-345 6789"), "60123456789");
  assert.equal(whatsappNumber("123"), null);
  assert.equal(whatsappNumber(undefined), null);
});

test("checks newest forms every minute and all older forms in turn", () => {
  const forms = Array.from({ length: 70 }, (_, i) => ({ form: { id: i, created_time: new Date(i * 1e9).toISOString() } }));
  const seen = new Set();
  for (let minute = 0; minute < 7; minute++) {
    const ids = pickForms(forms, T0 + minute * 60).map((f) => f.form.id);
    assert.ok(ids.length <= 28);
    assert.ok(ids.includes(69) && ids.includes(50));
    ids.forEach((id) => seen.add(id));
  }
  assert.equal(seen.size, 70);
  assert.equal(pickForms(forms.slice(0, 3), T0).length, 3);
});
