import { useEffect, useRef } from "react";
import { giveChest, getState, today, update } from "./store";
import { addPlanSeconds, tickBreak } from "./schedule";
import { lightStreak } from "./streak";
import { addArenaSecs } from "./arena";

// Daily practice clock. It counts a second only when Dev is on a practice
// screen, the tab is visible, and he pressed a key or clicked in the last
// 60 seconds. Hitting the daily goal (the Daily Plan's work minutes) earns a gold treasure chest.

const PRACTICE_ROUTES = new Set(["typing", "drills", "write", "brainstorm", "mock", "diagnostic", "lessons", "arena"]);
const IDLE_MS = 60_000;

let lastInput = Date.now();
let pendingNow = 0;
/** Active seconds counted but not yet saved (saved every 5 seconds). */
export const pendingSecs = () => pendingNow;
export const markActive = () => (lastInput = Date.now());

export function isCounting(route: string) {
  return PRACTICE_ROUTES.has(route) && document.visibilityState === "visible" && Date.now() - lastInput < IDLE_MS;
}

export function usePracticeClock(route: string, onGoal: () => void) {
  const pending = useRef(0);
  useEffect(() => {
    const on = () => markActive();
    window.addEventListener("keydown", on, true);
    window.addEventListener("pointerdown", on, true);
    window.addEventListener("input", on, true);
    return () => {
      window.removeEventListener("keydown", on, true);
      window.removeEventListener("pointerdown", on, true);
      window.removeEventListener("input", on, true);
    };
  }, []);

  useEffect(() => {
    const flush = () => {
      if (!pending.current) return;
      const add = pending.current;
      pending.current = 0;
      pendingNow = 0;
      addPlanSeconds(route, add);
      if (route === "arena") addArenaSecs(add);
      const day = String(today());
      let hitGoal = false;
      update((s) => {
        const before = s.practice[day] ?? 0;
        s.practice[day] = before + add;
        const goal = s.dailyGoalMin * 60;
        if (before < goal && before + add >= goal && s.goalRewardDay !== today()) {
          s.goalRewardDay = today();
          s.coins += 30;
          s.xp += 30;
          hitGoal = true;
        }
      });
      if (hitGoal) {
        giveChest("gold", `${getState().dailyGoalMin} minutes of practice today`);
        lightStreak();
        onGoal();
      }
    };
    const tick = setInterval(() => {
      if (isCounting(route)) pending.current += 1;
      pendingNow = pending.current;
      tickBreak();
      if (pending.current >= 5) flush();
    }, 1000);
    return () => {
      clearInterval(tick);
      flush();
    };
  }, [route, onGoal]);
}
