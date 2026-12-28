/** Simple HTML bars. Every value is printed beside its bar, so the chart also works as a table. */
export interface Bar { label: string; value: number | null; color?: string; note?: string }
export function Bars({ data, unit = 'records', onPick }: { data: Bar[]; unit?: string; onPick?: (i: number) => void }) {
  const max = Math.max(1, ...data.map((d) => d.value ?? 0));
  return (
    <ul className="grid gap-2">
      {data.map((d, i) => {
        const row = (
          <>
            <span className="w-[38%] shrink-0 text-left text-[14px]">{d.label}</span>
            <span className="h-5 min-w-0 flex-1 rounded-r bg-[#f1eee3]"><span className="block h-5 rounded-r" style={{ width: `${((d.value ?? 0) / max) * 100}%`, background: d.color ?? '#1f6f78' }} /></span>
            <span className="w-16 shrink-0 text-right font-semibold tabular-nums">{d.value ?? '<5'}</span>
          </>
        );
        const tip = `${d.label}: ${d.value === null ? 'fewer than 5 or withheld' : `${d.value} ${unit}`}${d.note ? `. ${d.note}` : ''}`;
        return <li key={d.label} title={tip}>{onPick ? <button className="flex w-full items-center gap-2 rounded hover:bg-ivory" onClick={() => onPick(i)}>{row}</button> : <div className="flex items-center gap-2">{row}</div>}</li>;
      })}
    </ul>
  );
}
export function Columns({ data, unit }: { data: Bar[]; unit: string }) {
  const max = Math.max(1, ...data.map((d) => d.value ?? 0));
  return (
    <div className="flex h-44 items-end gap-3 border-b border-line">
      {data.map((d) => (
        <div key={d.label} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end" title={`${d.label}: ${d.value ?? 'withheld'} ${unit}`}>
          <span className="font-semibold tabular-nums">{d.value ?? '<5'}</span>
          <span className="w-full max-w-12 rounded-t bg-teal" style={{ height: `${((d.value ?? 0) / max) * 68}%` }} />
          <span className="py-1 text-center text-[13px] text-mute">{d.label}</span>
        </div>
      ))}
    </div>
  );
}
