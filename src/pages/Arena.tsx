import { useEffect, useMemo, useRef, useState } from "react";
import { BOSSES, itemById, parseCapital, parseRunOn, type Item } from "../data/arena";
import {
  GAME_CAP,
  PTS_PER_MIN,
  arenaDay,
  buildQueue,
  checkHook,
  checkLife,
  checkProof,
  checkProve,
  checkRunOn,
  gameMinutes,
  owedToday,
  ownPassage,
  recordAnswer,
  saveOwn,
  sendReport,
  slips,
} from "../lib/arena";
import { currentBlock } from "../lib/schedule";
import { sfx } from "../lib/sfx";
import { getState, useStore } from "../lib/store";

// Fix-It Arena: fast boss rounds on the mistakes Dev keeps making.
// Keyboard first: he types every fix, picks choices with 1/2/3, and
// presses Enter to check or go on. A big meter shows game minutes earned.

const ELLIE = ["Woof! Nailed it! 🐾", "Ellie does a happy spin! 🐶", "Tail wags: MAX! 🐕", "Ellie says: that's my boy! 🦴", "Boom! Boss hit! 💥", "Perfect fix! Ellie brings you a stick. 🪵"];
const PATROL = ["Read ONE sentence at a time.", "One idea? Stop at the second \"and\".", "Capital start. Capital I, AI, and names.", "End mark: . ? or !", "Word check: know/now, a/an, more fun."];

type Phase = "pick" | "type" | "result";
type Result = { ok: boolean; title: string; body?: string; fixed?: string; gained: number; bonus: boolean };

export default function Arena() {
  const s = useStore();
  const queue = useMemo(() => buildQueue(getState()), []);
  const [qi, setQi] = useState(0);
  const [own, setOwn] = useState<string | null>(null);
  const [ownDone, setOwnDone] = useState(() => !!arenaDay(getState()).own);
  const d = arenaDay(s);
  const mins = gameMinutes(d);
  const onPath = currentBlock(s)?.id === "arena";

  useEffect(() => () => void sendReport(true), []);

  // Own Writing Patrol: once a day, after 15 answers, fix a passage from his own essays.
  const answered = d.right + d.miss;
  useEffect(() => {
    if (!ownDone && own === null && answered >= 15) {
      const p = ownPassage(getState());
      if (p) setOwn(p);
      else setOwnDone(true);
    }
  }, [answered, ownDone, own]);

  const item = itemById(queue[qi % queue.length])!;
  const next = () => setQi((n) => n + 1);
  const owed = owedToday(s).length;

  return (
    <div className="arena">
      <GameMeter mins={mins} pts={d.pts} bonuses={d.bonuses} />
      <div className="arena-stats">
        <span className="chip">🔥 {d.streak} in a row {d.streak > 0 && <small>{10 - (d.streak % 10)} more for +5 min!</small>}</span>
        <span className="chip">✅ {d.right} right · ❌ {d.miss}</span>
        {owed > 0 && <span className="chip owed">🔁 {owed} comeback {owed === 1 ? "boss" : "bosses"} today</span>}
        <span className="chip">⏱️ {Math.floor(d.secs / 60)} min played{onPath ? " / 45" : ""}</span>
      </div>
      {own !== null && !ownDone ? (
        <OwnPatrol
          key="own"
          passage={own}
          onDone={() => {
            setOwnDone(true);
            setOwn(null);
          }}
        />
      ) : (
        <Round key={qi} item={item} owed={owedToday(getState()).includes(item.id)} onNext={next} />
      )}
    </div>
  );
}

/* ---------------- The game-time meter ---------------- */

function GameMeter({ mins, pts, bonuses }: { mins: number; pts: number; bonuses: number }) {
  const [pop, setPop] = useState<string | null>(null);
  const prev = useRef(mins);
  useEffect(() => {
    if (mins > prev.current) {
      setPop(`+${mins - prev.current} min!`);
      sfx.coin();
      const t = setTimeout(() => setPop(null), 1600);
      prev.current = mins;
      return () => clearTimeout(t);
    }
    prev.current = mins;
  }, [mins]);
  const capped = mins >= GAME_CAP;
  const toNext = pts % PTS_PER_MIN;
  return (
    <div className={`game-meter ${capped ? "full" : ""}`}>
      <div className="gm-top">
        <div className="gm-label">🎮 GAME TIME EARNED</div>
        <div className="gm-num">
          {mins}
          <span> / {GAME_CAP} min</span>
        </div>
      </div>
      <div className="gm-bar">
        <div className="gm-fill" style={{ width: `${(mins / GAME_CAP) * 100}%` }} />
        {[5, 10, 15, 20, 25, 30, 35].map((m) => (
          <i key={m} style={{ left: `${(m / GAME_CAP) * 100}%` }} />
        ))}
        {pop && <b className="gm-pop">{pop}</b>}
      </div>
      <div className="gm-next">
        {capped ? (
          <b>🏆 MAX GAME TIME! Keep fixing to train your brain and grow your streak.</b>
        ) : (
          <>
            Next minute:
            {Array.from({ length: PTS_PER_MIN }, (_, i) => (
              <span key={i} className={`gm-dot ${i < toNext ? "on" : ""}`} />
            ))}
            <small>Typed answers fill 2 dots. 10 in a row = +5 min{bonuses ? ` (you got ${bonuses}!)` : ""}</small>
          </>
        )}
      </div>
    </div>
  );
}

/* ---------------- One round ---------------- */

const shuffled = <T,>(xs: T[], seed: string) => {
  let h = 0;
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) | 0;
  return xs.map((x, i) => ({ x, i, k: Math.sin(h + i * 99) })).sort((a, b) => a.k - b.k);
};

function Round({ item, owed: owed0, onNext }: { item: Item; owed: boolean; onNext: () => void }) {
  const [owed] = useState(owed0);
  const boss = BOSSES[item.kind];
  const [phase, setPhase] = useState<Phase>(item.kind === "prove" || item.kind === "hook" || item.kind === "duel" || item.kind === "realfake" ? "pick" : "type");
  const [res, setRes] = useState<Result | null>(null);

  const finish = (ok: boolean, typed: boolean, extra: Partial<Result>, note?: { q: string; a: string }, srs = true) => {
    const r = recordAnswer(srs ? item : { id: item.id + "-t", kind: item.kind }, ok, typed, note, srs);
    if (ok) sfx.right();
    else sfx.wrong();
    if (r.bonus) setTimeout(() => sfx.fanfare(), 300);
    void sendReport();
    setRes({ ok, title: ok ? ELLIE[Math.floor(Math.random() * ELLIE.length)] : "Not quite!", gained: r.gained, bonus: r.bonus, ...extra });
    setPhase("result");
  };

  return (
    <div className="card arena-card" style={{ ["--boss" as string]: boss.color }}>
      <div className="boss-head">
        <span className="boss-icon" aria-hidden>
          {boss.icon}
        </span>
        <div>
          <div className="boss-name">
            {boss.name} {owed && <span className="pill owed">🔁 Comeback boss</span>}
          </div>
          <div className="boss-job">{boss.job}</div>
        </div>
      </div>
      {phase !== "result" && <Body item={item} phase={phase} setPhase={setPhase} finish={finish} />}
      {phase === "result" && res && <ResultPanel res={res} onNext={onNext} />}
    </div>
  );
}

type Finish = (ok: boolean, typed: boolean, extra: Partial<Result>, note?: { q: string; a: string }, srs?: boolean) => void;

function Body({ item, phase, setPhase, finish }: { item: Item; phase: Phase; setPhase: (p: Phase) => void; finish: Finish }) {
  switch (item.kind) {
    case "runon": {
      const p = parseRunOn(item.t);
      return (
        <TypeFix
          prompt={<p className="arena-q">Fix the run-on. Put a period where one thought ends, and capitalize the next word.{p.cuts.length > 1 ? ` (${p.cuts.length} cuts hiding!)` : ""}</p>}
          start={p.words.join(" ")}
          check={(a) => {
            const r = checkRunOn(a, p.words, p.cuts, p.drop);
            return r.ok ? [] : [r.hint!];
          }}
          onPass={(tries, a) => finish(tries <= 2, false, { fixed: p.fixed, body: tries > 2 ? "You got there, but it took 3 tries. This one comes back tomorrow." : undefined }, { q: item.t, a })}
          onGiveUp={(a) => finish(false, false, { fixed: p.fixed, body: "One thought per sentence. When a new thought starts, end the old one with a period." }, { q: item.t, a })}
        />
      );
    }
    case "capital": {
      const p = parseCapital(item.t);
      return (
        <TypeFix
          prompt={<p className="arena-q">Type the capitals in. Find EVERY word that needs one.</p>}
          start={p.words.join(" ")}
          check={(a) => {
            const r = checkProof(a, p.fixed);
            if (r.ok) return [];
            const got = a.trim().split(/\s+/)[r.firstWrong];
            return [got ? `Look again at "${got}".` : "Something is missing at the end."];
          }}
          onPass={(tries, a) => finish(tries <= 2, false, { fixed: p.fixed, body: item.why }, { q: item.t, a })}
          onGiveUp={(a) => finish(false, false, { fixed: p.fixed, body: item.why }, { q: item.t, a })}
        />
      );
    }
    case "duel":
      return (
        <Choices
          q={<p className="arena-q big">{item.s.split("___").map((part, i, arr) => (
            <span key={i}>
              {part}
              {i < arr.length - 1 && <span className="blank">____</span>}
            </span>
          ))}</p>}
          options={item.o}
          seed={item.id}
          onPick={(i) => finish(i === 0, false, { fixed: item.s.replace("___", item.o[0]), body: item.why })}
        />
      );
    case "realfake":
      return (
        <Choices
          q={
            <>
              <p className="arena-q">Is this a REAL life example or a FAKE one?</p>
              <blockquote className="arena-quote">{item.t}</blockquote>
            </>
          }
          options={["REAL: a moment from my life", "FAKE: a general statement"]}
          seed="fixed"
          noShuffle
          onPick={(i) => finish((i === 0) === item.real, false, { body: item.why })}
        />
      );
    case "prove":
      return phase === "pick" ? (
        <Choices
          q={
            <>
              <p className="arena-q">
                <b>Reason:</b> {item.reason}
              </p>
              <blockquote className="arena-quote">{item.quote}</blockquote>
              <p className="arena-q">Which one EXPLAINS what the quote means for a kid?</p>
            </>
          }
          options={item.o}
          seed={item.id}
          onPick={(i) => {
            if (i !== item.a) return finish(false, false, { body: item.why, fixed: item.o[item.a] });
            recordAnswer(item, true, false);
            void sendReport();
            sfx.right();
            setPhase("type");
          }}
        />
      ) : (
        <TypeFix
          prompt={
            <>
              <p className="arena-q good-note">✅ Right! Now write YOUR OWN. Don't copy. Say what it means for a kid. (2 dots!)</p>
              <blockquote className="arena-quote">{item.quote}</blockquote>
            </>
          }
          start="This proves that "
          check={(a) => checkProve(a, item.quote)}
          onPass={(tries, a) => finish(tries <= 2, true, { body: "That's how you explain a quote!" }, { q: item.quote, a }, false)}
          onGiveUp={(a) => finish(false, true, { fixed: item.o[item.a] }, { q: item.quote, a }, false)}
          multi
        />
      );
    case "life":
      return (
        <TypeFix
          prompt={
            <>
              <p className="arena-q">
                <b>Reason:</b> {item.reason}
              </p>
              <p className="arena-q">Write a REAL moment from your life (when, what happened), then connect it with "This shows that..." (2 dots!)</p>
              <p className="muted small">💡 {item.hint}</p>
            </>
          }
          start=""
          check={checkLife}
          onPass={(tries, a) => finish(tries <= 2, true, { body: "Real moment + \"This shows that\" = a strong example." }, { q: item.reason, a })}
          onGiveUp={(a) => finish(false, true, { fixed: "Last summer, I beat every level of my game in two weeks and then got bored. This shows that games need new worlds to stay fun." }, { q: item.reason, a })}
          multi
        />
      );
    case "hook":
      return phase === "pick" ? (
        <Choices
          q={
            <>
              <p className="arena-q">
                <b>Topic:</b> {item.topic}
              </p>
              <blockquote className="arena-quote bad">❌ {item.bad}</blockquote>
              <p className="arena-q">Which opener HOOKS the reader?</p>
            </>
          }
          options={item.o}
          seed={item.id}
          onPick={(i) => {
            if (i !== item.a) return finish(false, false, { body: item.why, fixed: item.o[item.a] });
            recordAnswer(item, true, false);
            void sendReport();
            sfx.right();
            setPhase("type");
          }}
        />
      ) : (
        <TypeFix
          prompt={
            <>
              <p className="arena-q good-note">✅ Right! Now forge YOUR OWN hook for: {item.topic} Ask a question, or start with "Imagine" or "Picture". (2 dots!)</p>
            </>
          }
          start=""
          check={checkHook}
          onPass={(tries, a) => finish(tries <= 2, true, { body: "That hook grabs the reader!" }, { q: item.topic, a }, false)}
          onGiveUp={(a) => finish(false, true, { fixed: item.o[item.a] }, { q: item.topic, a }, false)}
          multi
        />
      );
    case "proof":
      return (
        <TypeFix
          prompt={
            <>
              <p className="arena-q">
                <b>{item.n} mistakes</b> are hiding. Fix them ALL, right in the box. (2 dots!)
              </p>
              <PatrolList />
            </>
          }
          start={item.bad}
          check={(a) => {
            const r = checkProof(a, item.good);
            if (r.ok) return [];
            const got = a.trim().split(/\s+/)[r.firstWrong];
            return [got ? `Keep patrolling. There's still a mistake at or near "${got}".` : "Look at the end. Is there an end mark?"];
          }}
          onPass={(tries, a) => finish(tries <= 2, true, { fixed: item.good, body: "Patrol complete! That's the routine for your own essay too." }, { q: item.bad, a })}
          onGiveUp={(a) => finish(false, true, { fixed: item.good }, { q: item.bad, a })}
          multi
        />
      );
  }
}

function PatrolList() {
  return (
    <ol className="patrol">
      {PATROL.map((p) => (
        <li key={p}>{p}</li>
      ))}
    </ol>
  );
}

/* ---------------- Choices: press 1, 2, 3 ---------------- */

function Choices({ q, options, seed, onPick, noShuffle }: { q: React.ReactNode; options: readonly string[]; seed: string; onPick: (i: number) => void; noShuffle?: boolean }) {
  const order = useMemo(() => (noShuffle ? options.map((x, i) => ({ x, i })) : shuffled([...options], seed)), [options, seed, noShuffle]);
  const done = useRef(false);
  const pick = (i: number) => {
    if (done.current) return;
    done.current = true;
    onPick(i);
  };
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      const n = Number(e.key);
      if (n >= 1 && n <= order.length) {
        e.preventDefault();
        pick(order[n - 1].i);
      }
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  });
  return (
    <>
      {q}
      <div className="arena-choices">
        {order.map((o, n) => (
          <button key={o.i} className="arena-choice" onClick={() => pick(o.i)}>
            <kbd>{n + 1}</kbd> {o.x}
          </button>
        ))}
      </div>
      <p className="muted small center">Press {order.map((_, n) => n + 1).join(", ")} on the keyboard.</p>
    </>
  );
}

/* ---------------- Typed fixes: edit in place, Enter to check ---------------- */

function TypeFix({ prompt, start, check, onPass, onGiveUp, multi }: { prompt: React.ReactNode; start: string; check: (a: string) => string[]; onPass: (tries: number, a: string) => void; onGiveUp: (a: string) => void; multi?: boolean }) {
  const [text, setText] = useState(start);
  const [tries, setTries] = useState(0);
  const [probs, setProbs] = useState<string[]>([]);
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.focus();
    el.setSelectionRange(start.length, start.length);
  }, [start]);
  const submit = () => {
    const p = check(text);
    const t = tries + 1;
    setTries(t);
    if (!p.length) onPass(t, text);
    else {
      sfx.miss();
      setProbs(p);
    }
  };
  return (
    <>
      {prompt}
      <textarea
        ref={ref}
        className={`arena-input ${multi ? "tall" : ""}`}
        value={text}
        spellCheck={false}
        autoCorrect="off"
        autoCapitalize="off"
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            submit();
          }
        }}
      />
      {probs.length > 0 && (
        <div className="arena-probs">
          <b>🐶 Ellie sniffed out {probs.length === 1 ? "a problem" : `${probs.length} problems`}:</b>
          <ul>
            {probs.slice(0, 3).map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </div>
      )}
      <div className="row" style={{ marginTop: 10 }}>
        <button className="btn big" onClick={submit}>
          Check ⏎
        </button>
        {tries >= 3 && (
          <button className="btn ghost" onClick={() => onGiveUp(text)}>
            Show me the answer
          </button>
        )}
        <span className="muted small">Press Enter to check.{tries > 0 && tries < 3 ? ` Try ${tries + 1}.` : ""}</span>
      </div>
    </>
  );
}

/* ---------------- After each answer ---------------- */

function ResultPanel({ res, onNext }: { res: Result; onNext: () => void }) {
  const btn = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    btn.current?.focus();
    const on = (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        onNext();
      }
    };
    // Wait a beat so the Enter that submitted doesn't skip the result.
    const t = setTimeout(() => window.addEventListener("keydown", on), 350);
    return () => {
      clearTimeout(t);
      window.removeEventListener("keydown", on);
    };
  }, [onNext]);
  return (
    <div className={`arena-result ${res.ok ? "ok" : "no"}`}>
      <div className="ar-title">{res.ok ? "✅ " : "❌ "}{res.title}</div>
      {res.ok && res.gained > 0 && <div className="ar-gain">🎮 +{res.gained} game {res.gained === 1 ? "minute" : "minutes"}!</div>}
      {res.bonus && <div className="ar-gain">🔥 10 IN A ROW! +5 BONUS MINUTES!</div>}
      {res.fixed && (
        <div className="ar-fixed">
          <small>The fix:</small>
          {res.fixed}
        </div>
      )}
      {res.body && <p>{res.body}</p>}
      {!res.ok && <p className="muted small">🔁 This one comes back tomorrow until you get it right 3 times.</p>}
      <button ref={btn} className="btn big" onClick={onNext}>
        Next boss ▶ <small style={{ display: "inline", color: "inherit" }}>(Enter)</small>
      </button>
    </div>
  );
}

/* ---------------- Own Writing Patrol ---------------- */

function OwnPatrol({ passage, onDone }: { passage: string; onDone: () => void }) {
  const before = useMemo(() => slips(passage), [passage]);
  const [res, setRes] = useState<Result | null>(null);
  if (res) return <div className="card arena-card"><ResultPanel res={res} onNext={onDone} /></div>;
  return (
    <div className="card arena-card" style={{ ["--boss" as string]: "#ffd166" }}>
      <div className="boss-head">
        <span className="boss-icon" aria-hidden>
          📜
        </span>
        <div>
          <div className="boss-name">Own Writing Patrol</div>
          <div className="boss-job">This is from YOUR essay. Patrol it like test day: fix every run-on, capital, and end mark. (2 dots!)</div>
        </div>
      </div>
      {before.length > 0 && <p className="arena-q">Ellie smells about <b>{before.length}</b> kinds of mistakes in here.</p>}
      <PatrolList />
      <TypeFix
        start={passage}
        prompt={null}
        multi
        check={(a) => (a.trim() === passage.trim() && before.length ? ["You haven't changed anything yet. Read one sentence at a time."] : slips(a))}
        onPass={(tries, a) => {
          const ok = tries <= 2;
          const r = recordAnswer({ id: "own", kind: "own" }, ok, true, { q: passage, a }, false);
          saveOwn(passage, a, ok);
          void sendReport(true);
          sfx.right();
          setRes({ ok, title: ok ? "Your own writing, patrolled! 🐾" : "Patrolled! Next time, catch them on the first or second check.", gained: r.gained, bonus: r.bonus, body: "Do this exact routine at the end of every essay." });
        }}
        onGiveUp={(a) => {
          recordAnswer({ id: "own", kind: "own" }, false, true, { q: passage, a }, false);
          saveOwn(passage, a, false);
          void sendReport(true);
          setRes({ ok: false, title: "Good try.", gained: 0, bonus: false, body: "Use the 5 patrol steps on your next essay." });
        }}
      />
    </div>
  );
}
