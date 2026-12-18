"use client";
import type { ReactNode } from "react";

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="fld">
      <span className="fld-l">{label}{hint && <small>{hint}</small>}</span>
      {children}
    </label>
  );
}

export function Txt({ label, hint, value, onChange, rows }: { label: string; hint?: string; value: string; onChange: (v: string) => void; rows?: number }) {
  return (
    <Field label={label} hint={hint}>
      {rows ? (
        <textarea rows={rows} value={value} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input type="text" value={value} onChange={(e) => onChange(e.target.value)} />
      )}
    </Field>
  );
}

/** 문자열 목록: 한 줄씩 추가·삭제·순서 이동 */
export function StrList({ label, hint, items, onChange, addLabel = "+ 추가" }: { label: string; hint?: string; items: string[]; onChange: (v: string[]) => void; addLabel?: string }) {
  const set = (i: number, v: string) => onChange(items.map((x, k) => (k === i ? v : x)));
  return (
    <div className="fld">
      <span className="fld-l">{label}{hint && <small>{hint}</small>}</span>
      {items.map((it, i) => (
        <div className="lrow" key={i}>
          <input type="text" value={it} onChange={(e) => set(i, e.target.value)} />
          <RowTools i={i} n={items.length} items={items} onChange={onChange} />
        </div>
      ))}
      <button type="button" className="btn sm" onClick={() => onChange([...items, ""])}>{addLabel}</button>
    </div>
  );
}

/** [왼쪽, 오른쪽] 쌍 목록 */
export function PairList({ label, hint, items, onChange, kPh, vPh, addLabel = "+ 추가" }: { label: string; hint?: string; items: [string, string][]; onChange: (v: [string, string][]) => void; kPh?: string; vPh?: string; addLabel?: string }) {
  const set = (i: number, j: 0 | 1, v: string) => onChange(items.map((x, k) => (k === i ? (j === 0 ? [v, x[1]] : [x[0], v]) : x) as [string, string]));
  return (
    <div className="fld">
      <span className="fld-l">{label}{hint && <small>{hint}</small>}</span>
      {items.map((it, i) => (
        <div className="prow" key={i}>
          <input type="text" placeholder={kPh} value={it[0]} onChange={(e) => set(i, 0, e.target.value)} />
          <textarea rows={2} placeholder={vPh} value={it[1]} onChange={(e) => set(i, 1, e.target.value)} />
          <RowTools i={i} n={items.length} items={items} onChange={onChange} />
        </div>
      ))}
      <button type="button" className="btn sm" onClick={() => onChange([...items, ["", ""]])}>{addLabel}</button>
    </div>
  );
}

export function RowTools<T>({ i, n, items, onChange }: { i: number; n: number; items: T[]; onChange: (v: T[]) => void }) {
  const move = (d: -1 | 1) => {
    const a = [...items]; const j = i + d;
    [a[i], a[j]] = [a[j], a[i]];
    onChange(a);
  };
  return (
    <span className="tools">
      <button type="button" className="ib" disabled={i === 0} onClick={() => move(-1)} aria-label="위로">↑</button>
      <button type="button" className="ib" disabled={i === n - 1} onClick={() => move(1)} aria-label="아래로">↓</button>
      <button type="button" className="ib danger" onClick={() => onChange(items.filter((_, k) => k !== i))} aria-label="삭제">×</button>
    </span>
  );
}
