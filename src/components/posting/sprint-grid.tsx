import type { CellState, GridCell } from "@/lib/posting";

// filled = complete, outlined = incomplete/missed, muted = rest, faint = future.
const CELL_STYLE: Record<CellState, string> = {
  complete: "bg-amber border-amber",
  incomplete: "bg-transparent border-border-strong",
  rest: "bg-raised border-border",
  future: "bg-transparent border-border/40",
};

const STATE_LABEL: Record<CellState, string> = {
  complete: "complete",
  incomplete: "incomplete",
  rest: "rest day",
  future: "upcoming",
};

export function SprintGrid({ cells }: { cells: GridCell[] }) {
  return (
    <section aria-label="Sprint progress" className="flex flex-col gap-3">
      <div className="grid grid-cols-7 gap-1.5">
        {cells.map((c) => (
          <div
            key={c.ymd}
            title={`Day ${c.dayNumber} · ${c.ymd} · ${STATE_LABEL[c.state]}`}
            aria-label={`Day ${c.dayNumber}, ${STATE_LABEL[c.state]}`}
            className={`aspect-square rounded-[5px] border ${CELL_STYLE[c.state]} ${
              c.isToday ? "ring-2 ring-fg ring-offset-2 ring-offset-ink" : ""
            }`}
          />
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 font-mono text-[11px] text-muted">
        <Legend className="bg-amber border-amber" label="posted" />
        <Legend className="bg-transparent border-border-strong" label="missed" />
        <Legend className="bg-raised border-border" label="rest" />
        <Legend className="bg-transparent border-border/40" label="upcoming" />
      </div>
    </section>
  );
}

function Legend({ className, label }: { className: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className={`h-3 w-3 rounded-[3px] border ${className}`} aria-hidden="true" />
      {label}
    </span>
  );
}
