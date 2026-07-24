export function TodayProgress({ done, total }: { done: number; total: number }) {
  const pct = total === 0 ? 0 : Math.round((done / total) * 100);
  const complete = total > 0 && done === total;

  return (
    <section aria-label="Today's progress" className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between">
        <h2 className="font-mono text-xs uppercase tracking-widest text-muted">
          Progress
        </h2>
        <p className="font-mono text-sm tabular-nums text-muted">
          {total === 0 ? (
            "—"
          ) : (
            <>
              <span className="text-fg">{done}</span>/{total}
              <span className="ml-2">{pct}%</span>
              {complete && (
                <span className="ml-2 text-good" aria-label="all done">
                  ✓
                </span>
              )}
            </>
          )}
        </p>
      </div>
      <div
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        className="h-1.5 overflow-hidden rounded-full bg-raised"
      >
        <div
          className={`h-full rounded-full transition-[width] duration-500 ${
            complete ? "bg-good" : "bg-amber"
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </section>
  );
}
