"use client";
import { useEffect, useRef } from "react";

/** 주기적으로 fn을 실행한다(처음 한 번 즉시). 화면이 숨겨져 있으면 쉰다. */
export function usePoll(fn: () => void | Promise<void>, ms: number, enabled = true) {
  const ref = useRef(fn);
  ref.current = fn;
  useEffect(() => {
    if (!enabled) return;
    let stop = false;
    const tick = async () => {
      if (stop || document.hidden) return;
      try { await ref.current(); } catch { /* 일시적 네트워크 오류는 다음 주기에 다시 */ }
    };
    tick();
    const id = setInterval(tick, ms);
    const vis = () => { if (!document.hidden) tick(); };
    document.addEventListener("visibilitychange", vis);
    return () => { stop = true; clearInterval(id); document.removeEventListener("visibilitychange", vis); };
  }, [ms, enabled]);
}

/** 남은 시간(초). deadline이 없거나 지났으면 null/0. */
export function useCountdown(deadline: string | null): number | null {
  const [, force] = useStateTick();
  useEffect(() => {
    if (!deadline) return;
    const id = setInterval(force, 500);
    return () => clearInterval(id);
  }, [deadline, force]);
  if (!deadline) return null;
  return Math.max(0, Math.ceil((Date.parse(deadline) - Date.now()) / 1000));
}

import { useCallback, useState } from "react";
function useStateTick(): [number, () => void] {
  const [n, set] = useState(0);
  return [n, useCallback(() => set((x) => x + 1), [])];
}

export const fmtClock = (sec: number) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
