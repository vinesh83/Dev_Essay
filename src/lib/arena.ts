import { ITEMS, type Item, type Kind } from "../data/arena";
import { getState, logEvent, today, update, type State } from "./store";

// Fix-It Arena engine: what comes next, spaced repetition for misses,
// game-time pay, checks for typed answers, and the daily report.
//
// Pay: 1 game minute per 5 points. A tap answer is 1 point; a typed answer
// (Prove It, Life Example, Hook Forge, Proofread Patrol) is 2. Every 10 in a
// row adds a 5-minute bonus. Game time is capped at 40 minutes a day.
// A miss comes back the next day, and keeps coming back daily until he has
// gotten it right 3 times.

export const GAME_CAP = 40;
export const PTS_PER_MIN = 5;
export const STREAK_BONUS = 5;
export const NEED_RIGHT = 3;

export type ItemRec = { seen: number; right: number; miss: number; owe: number; due: number; last: number };
export type KindStat = { right: number; miss: number };
export type ArenaDay = {
  day: number;
  pts: number;
  streak: number;
  best: number;
  bonuses: number;
  secs: number;
  right: number;
  miss: number;
  byKind: Partial<Record<Kind | "own", KindStat>>;
  missed: string[]; // item ids missed today
  typed: { k: string; q: string; a: string; ok: boolean }[]; // his typed answers, for the Parents page
  own?: { before: string; after: string; ok: boolean };
};
export type ArenaState = { items: Record<string, ItemRec>; day?: ArenaDay; history?: Omit<ArenaDay, "typed" | "missed">[]; device?: string };

export const freshDay = (): ArenaDay => ({ day: today(), pts: 0, streak: 0, best: 0, bonuses: 0, secs: 0, right: 0, miss: 0, byKind: {}, missed: [], typed: [] });
export const arenaDay = (s: State): ArenaDay => (s.arena?.day?.day === today() ? s.arena.day : freshDay());
export const gameMinutes = (d: ArenaDay) => Math.min(GAME_CAP, Math.floor(d.pts / PTS_PER_MIN) + d.bonuses * STREAK_BONUS);

/** Items he owes today (missed before, not yet right 3 times). */
export const owedToday = (s: State) => Object.entries(s.arena?.items ?? {}).filter(([, r]) => r.owe > 0 && r.due <= today()).map(([id]) => id);
export const mastered = (s: State) => Object.values(s.arena?.items ?? {}).filter((r) => r.right > 0 && r.owe === 0).length;

// About 70% conventions: run-ons, capitals, proofreading. The rest is word
// choice and the writing moves (explain the quote, life example, hook).
const PATTERN: (Kind | "write")[] = ["runon", "capital", "duel", "runon", "proof", "capital", "write", "runon", "capital", "write"];
const WRITE: Kind[] = ["prove", "realfake", "prove", "hook", "realfake", "life"];

/** Build a run of item ids: owed items first, then the pattern, least-recently-seen first. */
export function buildQueue(s: State, n = 400): string[] {
  const recs = s.arena?.items ?? {};
  const owed = owedToday(s);
  const used = new Set<string>(owed);
  const byKind = (k: Kind) =>
    ITEMS.filter((i) => i.kind === k).sort((a, b) => (recs[a.id]?.last ?? -1) - (recs[b.id]?.last ?? -1) || (recs[a.id]?.seen ?? 0) - (recs[b.id]?.seen ?? 0));
  const pools = new Map<Kind, Item[]>();
  const take = (k: Kind): string => {
    let p = pools.get(k);
    if (!p || !p.length) {
      p = byKind(k).filter((i) => !used.has(i.id));
      if (!p.length) p = byKind(k);
      pools.set(k, p);
    }
    const it = p.shift()!;
    used.add(it.id);
    return it.id;
  };
  const out = [...owed];
  let w = today() % WRITE.length;
  for (let i = 0; out.length < n; i++) {
    const k = PATTERN[i % PATTERN.length];
    out.push(take(k === "write" ? WRITE[w++ % WRITE.length] : k));
  }
  return out;
}

/** Record one answer. Returns the minutes and bonus earned by it. */
export function recordAnswer(item: { id: string; kind: Kind | "own" }, ok: boolean, typed: boolean, note?: { q: string; a: string }, srs = true) {
  const before = gameMinutes(arenaDay(getState()));
  let bonus = false;
  update((s) => {
    const a: ArenaState = (s.arena ??= { items: {} });
    const d = (a.day = arenaDay(s));
    const st = (d.byKind[item.kind] ??= { right: 0, miss: 0 });
    if (ok) {
      d.pts += typed ? 2 : 1;
      d.right++;
      st.right++;
      d.streak++;
      d.best = Math.max(d.best, d.streak);
      if (d.streak % 10 === 0) {
        d.bonuses++;
        bonus = true;
      }
    } else {
      d.miss++;
      st.miss++;
      d.streak = 0;
      if (!d.missed.includes(item.id)) d.missed.push(item.id);
    }
    if (note) d.typed = [...d.typed, { k: item.kind, q: note.q, a: note.a, ok }].slice(-40);
    if (srs && item.kind !== "own") {
      const r = (a.items[item.id] ??= { seen: 0, right: 0, miss: 0, owe: 0, due: 0, last: 0 });
      r.seen++;
      r.last = Date.now();
      if (ok) {
        r.right++;
        if (r.owe > 0 && r.due <= today()) {
          r.owe--;
          r.due = today() + 1;
        }
      } else {
        r.miss++;
        r.owe = NEED_RIGHT;
        r.due = today() + 1;
      }
    }
  });
  const after = gameMinutes(arenaDay(getState()));
  if (!ok) logEvent("arena-miss", item.id, "arena");
  return { gained: after - before, bonus, capped: after >= GAME_CAP };
}

export function saveOwn(before: string, after: string, ok: boolean) {
  update((s) => {
    const a = (s.arena ??= { items: {} });
    a.day = { ...arenaDay(s), own: { before, after, ok } };
  });
}

export function addArenaSecs(secs: number) {
  update((s) => {
    const a = (s.arena ??= { items: {} });
    const d = (a.day = arenaDay(s));
    d.secs += secs;
    const h = (a.history ?? []).filter((x) => x.day !== d.day);
    const { typed: _t, missed: _m, ...rest } = d;
    a.history = [...h, rest].slice(-60);
  });
}

/* ---------------- Checks for typed answers ---------------- */

const words = (t: string) => t.toLowerCase().match(/[a-z']+/g) ?? [];
const endsRight = (t: string) => /[.!?]["”']?$/.test(t.trim());
const startsCap = (t: string) => /^["“]?[A-Z]/.test(t.trim());

/** Common slips in his writing, as short fixes. Used for every typed answer and his own-writing patrol. */
export function slips(t: string): string[] {
  const out: string[] = [];
  const text = t.trim();
  if (!text) return ["Write something first!"];
  if (!startsCap(text)) out.push("Start with a capital letter.");
  if (!endsRight(text)) out.push("End with a period, question mark, or exclamation mark.");
  if (/\bi\b/.test(text)) out.push("\"I\" is always a capital.");
  if (/\bai\b|\bAi\b/.test(text)) out.push("Write AI in all capitals.");
  if (/\bfunner\b|\bfunnest\b/i.test(text)) out.push("Say \"more fun\" or \"most fun\", not funner/funnest.");
  if (/\ba [aeiou]/i.test(text) && !/\ba (one|uni|use|eu)/i.test(text)) out.push("Use \"an\" before a vowel sound (an experience).");
  if (/\bnow (that|how|what|why|where|who|the answer)\b/i.test(text) && /\b(i|you|we|they) now\b/i.test(text)) out.push("Check know/now: knowing is in your brain.");
  if (/\bcould of\b|\bwould of\b|\bshould of\b/i.test(text)) out.push("Write \"could have\", not \"could of\".");
  if (/[.!?]\s+[a-z]/.test(text.replace(/\b([ap])\.m\./gi, "$1m"))) out.push("Every new sentence needs a capital.");
  for (const sen of text.split(/[.!?]+/)) {
    const ands = (sen.match(/\band\b/gi) ?? []).length;
    if (ands >= 2) {
      out.push("Run-on alert: you used \"and\" twice in one sentence. Stop at the second \"and\" and start a new sentence.");
      break;
    }
    if (words(sen).length > 28) {
      out.push("Run-on alert: one sentence is very long. Split it where one idea ends.");
      break;
    }
  }
  return out;
}

/** "This proves that..." must explain, not repeat the quote. */
export function checkProve(answer: string, quote: string): string[] {
  const t = answer.trim();
  const out: string[] = [];
  if (!/^this proves that\b/i.test(t)) out.push("Start with \"This proves that\".");
  const after = words(t).slice(3);
  if (after.length < 7) out.push("Say more. Tell what it MEANS for a kid (at least 7 words after \"This proves that\").");
  const q = new Set(words(quote));
  const fresh = after.filter((w) => !q.has(w) && w.length > 2).length;
  if (after.length >= 7 && fresh < 4) out.push("That mostly repeats the quote. Use your OWN words: so what does it mean for a kid?");
  return [...out, ...slips(t)];
}

const TIME = /\b(last|yesterday|once|one time|when i was|ago|summer|winter|weekend|birthday|morning|night|today|this year|in (first|second|third|kindergarten)|grade)\b/i;
export function checkLife(answer: string): string[] {
  const t = answer.trim();
  const out: string[] = [];
  const [story, link] = t.split(/this shows that/i);
  if (!link) out.push("Finish with \"This shows that...\" to connect it to your reason.");
  if (words(story ?? "").length < 10) out.push("Tell the moment with more detail (at least 10 words).");
  if (!/\b(i|my|me|we)\b/i.test(story ?? "")) out.push("A real life example is about YOU: use I or my.");
  if (!TIME.test(story ?? "")) out.push("Say WHEN it happened (last summer, one time, yesterday...).");
  if (link !== undefined && words(link).length < 4) out.push("After \"This shows that\", say what it proves.");
  return [...out, ...slips(t)];
}

export function checkHook(answer: string): string[] {
  const t = answer.trim();
  const out: string[] = [];
  if (/^(first|firstly|second|secondly|in this essay|this essay|my essay|i am going to|i will)\b/i.test(t)) out.push("No \"Firstly\" or \"In this essay\". Start with a question or a scene.");
  const question = /\?["”']?$/.test(t);
  const scene = /^(imagine|picture|close your eyes|what if|have you ever|did you know|boom|crash|whoosh|it's|it was|every (morning|night|day)|one (day|night|morning)|last (summer|year|week|night)|when i)/i.test(t) || /["“]/.test(t);
  if (!question && !scene) out.push("Make it a question (end with ?) or a mini-scene (start with Imagine or Picture).");
  if (words(t).length < 7) out.push("Make it longer: at least 7 words.");
  return [...out, ...slips(t)];
}

/** Proofread Patrol: match the fixed paragraph (spaces and curly quotes don't matter). */
const norm = (t: string) => t.replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/\s+/g, " ").trim();
export function checkProof(answer: string, good: string): { ok: boolean; firstWrong: number } {
  const a = norm(answer).split(" ");
  const g = norm(good).split(" ");
  if (a.join(" ") === g.join(" ")) return { ok: true, firstWrong: -1 };
  // Allow either a comma or none before "and" when joining (both are fine for a 4th grader).
  if (a.join(" ").replace(/,(\s+and\b)/g, "$1") === g.join(" ").replace(/,(\s+and\b)/g, "$1")) return { ok: true, firstWrong: -1 };
  let i = 0;
  while (i < g.length && a[i] === g[i]) i++;
  return { ok: false, firstWrong: i };
}

/** A short passage from his own saved essays, for Own Writing Patrol. */
export function ownPassage(s: State): string | null {
  const texts = [s.draft?.text || (s.draft?.paras ?? []).join(" "), ...[...s.essays].reverse().map((e) => e.text)].filter((t) => t && t.trim().length > 80);
  if (!texts.length) return null;
  const pick = texts[today() % Math.min(texts.length, 4)];
  const sens = pick.replace(/\s+/g, " ").match(/[^.!?]+[.!?]*/g) ?? [pick];
  // Prefer the stretch with the most slips: that's where the run-ons live.
  let best = 0;
  let bestScore = -1;
  for (let i = 0; i < sens.length; i++) {
    const chunk = sens.slice(i, i + 3).join(" ");
    const sc = slips(chunk).length + chunk.length / 400;
    if (sc > bestScore) {
      bestScore = sc;
      best = i;
    }
  }
  return sens.slice(best, best + 3).join(" ").trim().slice(0, 600);
}

/* ---------------- Report to the family's database ---------------- */

const SB_URL = "https://vpxljiunwlnjsndtstxk.supabase.co";
// Publishable (anon) key: it can only call dev_quest_report, which writes one row.
const SB_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZweGxqaXVud2xuanNuZHRzdHhrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Mzc5OTI5MDQsImV4cCI6MjA1MzU2ODkwNH0.2W1qtFNC8z2ZyLrgfFK3_zNJLo23zPi52nY-lMOuqt4";

const isoDay = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

let lastSent = 0;
/** Send today's Arena summary (at most every 30 seconds unless forced). Fails quietly when offline. */
export async function sendReport(force = false) {
  if (typeof navigator !== "undefined" && (navigator as Navigator & { webdriver?: boolean }).webdriver && !force) return;
  if (!force && Date.now() - lastSent < 30_000) return;
  lastSent = Date.now();
  const s = getState();
  let device = s.arena?.device;
  if (!device) {
    device = Math.random().toString(36).slice(2, 8);
    update((st) => void ((st.arena ??= { items: {} }).device = device));
  }
  const d = arenaDay(s);
  const owed = owedToday(s);
  const data = {
    minutesPlayed: Math.round(d.secs / 60),
    gameMinutesEarned: gameMinutes(d),
    points: d.pts,
    right: d.right,
    missed: d.miss,
    accuracy: d.right + d.miss ? Math.round((d.right / (d.right + d.miss)) * 100) : null,
    bestStreak: d.best,
    byRound: d.byKind,
    missedToday: d.missed,
    owedTomorrow: Object.entries(s.arena?.items ?? {}).filter(([, r]) => r.owe > 0).length,
    owedLeftToday: owed.length,
    mastered: mastered(s),
    typedAnswers: d.typed,
    ownWriting: d.own ?? null,
    lastEssayScore: [...s.essays].reverse().find((e) => e.score)?.score?.total ?? null,
    sentAt: new Date().toISOString(),
  };
  try {
    await fetch(`${SB_URL}/rest/v1/rpc/dev_quest_report`, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}` },
      body: JSON.stringify({ p_id: `arena-${isoDay()}-${device}`, p_day: isoDay(), p_kind: "arena", p_data: data }),
      keepalive: true,
    });
  } catch {
    /* offline: the next answer will try again */
  }
}

/** Run-On check by typing: same words, a sentence end + capital at every cut, nothing else changed but the cut. */
export function checkRunOn(answer: string, words: string[], cuts: number[], drop: Set<number>): { ok: boolean; hint?: string } {
  const strip = (w: string) => w.replace(/[^A-Za-z0-9']/g, "");
  const same = (a?: string, b?: string) => !!a && !!b && strip(a).toLowerCase() === strip(b).toLowerCase();
  const got = norm(answer).split(" ").filter(Boolean);
  let j = 0;
  let fresh = true;
  for (let i = 0; i < words.length; i++) {
    const want = words[i];
    const g = got[j];
    if (drop.has(i) && !same(g, want)) continue; // he dropped the extra "and": good
    if (!same(g, want)) return { ok: false, hint: `Keep the same words. Check near "${strip(want)}".` };
    if (fresh) {
      if (!/^["“]?[A-Z]/.test(g)) return { ok: false, hint: `A new sentence starts at "${strip(g)}". It needs a capital.` };
    } else if (strip(g) !== strip(want)) return { ok: false, hint: `Check the capital on "${strip(g)}".` };
    fresh = false;
    if (cuts.includes(i)) {
      if (!/[.!?]["”']?$/.test(g)) return { ok: false, hint: `Still a run-on! One thought ends after "${strip(want)}".` };
      fresh = true;
    } else if (i < words.length - 1 && /[.!?]["”']?$/.test(g) && !/[.!?]$/.test(want)) return { ok: false, hint: `Don't stop after "${strip(g)}". That thought isn't finished yet.` };
    j++;
  }
  if (j < got.length) return { ok: false, hint: "You added extra words." };
  if (!/[.!?]["”']?$/.test(got[got.length - 1] ?? "")) return { ok: false, hint: "End with a period." };
  return { ok: true };
}
