import { itemById } from "../data/arena";
import { GAME_CAP, arenaDay, gameMinutes, mastered } from "../lib/arena";
import { isArenaDay } from "../lib/schedule";
import { today, update, useStore } from "../lib/store";

// Parents page: which days are Arena days, and how the Arena is going.

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const NAMES: Record<string, string> = { runon: "Run-On Monster", capital: "Capital Catch", duel: "Word Duel", prove: "Prove It", realfake: "Real or Fake", life: "Life Example", hook: "Hook Forge", proof: "Proofread Patrol", own: "Own Writing Patrol" };

export default function ArenaParents() {
  const s = useStore();
  const d = arenaDay(s);
  const arenaNow = isArenaDay(s);
  const owe = Object.entries(s.arena?.items ?? {}).filter(([, r]) => r.owe > 0);
  const hist = [...(s.arena?.history ?? [])].reverse().slice(0, 14);
  const setToday = (on: boolean) =>
    update((st) => {
      st.arenaToday = on ? today() : undefined;
      st.arenaOffToday = on ? undefined : today();
    });
  return (
    <div className="card">
      <h2>🏟️ Fix-It Arena</h2>
      <p className="muted small">
        On an Arena day, the essay is replaced by up to 45 minutes of Arena (then free explore). Pay: 1 game minute per 5 points (tap answers 1 point, typed answers 2), +5 minutes for every 10 in a row, {GAME_CAP} minutes max per day. A missed item comes back every day until he gets it right 3 times. Results are saved to your Supabase so Claude can report them in the project chat.
      </p>
      <div className="row" style={{ marginBottom: 10 }}>
        <b>Arena days:</b>
        {DAYS.map((name, i) => (
          <label key={name} className="row" style={{ gap: 4 }}>
            <input
              type="checkbox"
              checked={!!s.arenaDays?.includes(i)}
              onChange={(e) =>
                update((st) => {
                  const set = new Set(st.arenaDays ?? []);
                  if (e.target.checked) set.add(i);
                  else set.delete(i);
                  st.arenaDays = [...set].sort();
                })
              }
            />
            {name}
          </label>
        ))}
      </div>
      <div className="row" style={{ marginBottom: 14 }}>
        <b>Today is {arenaNow ? "an Arena day 🏟️" : "an essay day ✍️"}.</b>
        <button className="btn ghost" onClick={() => setToday(!arenaNow)}>
          {arenaNow ? "Make today an essay day" : "Make today an Arena day"}
        </button>
      </div>
      <div className="grid three">
        <div><div className="muted small">Game time earned today</div><h2>{gameMinutes(d)} / {GAME_CAP} min</h2></div>
        <div><div className="muted small">Arena time today</div><h2>{Math.round(d.secs / 60)} min</h2></div>
        <div><div className="muted small">Accuracy today</div><h2>{d.right + d.miss ? Math.round((d.right / (d.right + d.miss)) * 100) : "–"}%</h2></div>
        <div><div className="muted small">Best streak today</div><h2>{d.best}</h2></div>
        <div><div className="muted small">Items mastered</div><h2>{mastered(s)}</h2></div>
        <div><div className="muted small">Still owed (missed)</div><h2>{owe.length}</h2></div>
      </div>
      {Object.keys(d.byKind).length > 0 && (
        <>
          <h3>Today by round</h3>
          <table className="small" style={{ width: "100%" }}>
            <tbody>
              {Object.entries(d.byKind).map(([k, v]) => (
                <tr key={k}>
                  <td>{NAMES[k] ?? k}</td>
                  <td>{v!.right} right</td>
                  <td>{v!.miss} missed</td>
                  <td>{Math.round((v!.right / Math.max(1, v!.right + v!.miss)) * 100)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
      {owe.length > 0 && (
        <details style={{ marginTop: 10 }}>
          <summary><b>Items he still owes ({owe.length})</b></summary>
          <ul className="small">
            {owe.slice(0, 30).map(([id, r]) => {
              const it = itemById(id);
              const txt = it ? ("t" in it ? it.t : "s" in it ? it.s : "bad" in it ? it.bad : "quote" in it ? it.quote : "reason" in it ? it.reason : id) : id;
              return <li key={id}>{NAMES[it?.kind ?? ""]}: {txt.replace(/ \/-? /g, " ").replace(/\*/g, "")} <span className="muted">({r.owe} more right)</span></li>;
            })}
          </ul>
        </details>
      )}
      {d.typed.length > 0 && (
        <details style={{ marginTop: 10 }}>
          <summary><b>What he typed today ({d.typed.length})</b></summary>
          <ul className="small">
            {[...d.typed].reverse().map((t, i) => (
              <li key={i}>{t.ok ? "✅" : "❌"} <b>{NAMES[t.k]}:</b> {t.a}</li>
            ))}
          </ul>
        </details>
      )}
      {d.own && (
        <div style={{ marginTop: 10 }}>
          <b>Own Writing Patrol {d.own.ok ? "✅" : "❌"}</b>
          <p className="small muted">Before: {d.own.before}</p>
          <p className="small">After: {d.own.after}</p>
        </div>
      )}
      {hist.length > 0 && (
        <>
          <h3 style={{ marginTop: 12 }}>Last {hist.length} Arena days</h3>
          <table className="small" style={{ width: "100%" }}>
            <tbody>
              {hist.map((h) => (
                <tr key={h.day}>
                  <td>{new Date(h.day * 86400000).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" })}</td>
                  <td>{Math.round(h.secs / 60)} min</td>
                  <td>🎮 {gameMinutes({ ...h, typed: [], missed: [] })} min earned</td>
                  <td>{h.right + h.miss ? Math.round((h.right / (h.right + h.miss)) * 100) : 0}% right</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </div>
  );
}
