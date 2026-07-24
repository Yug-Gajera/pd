"use client";

import { useRef, useState } from "react";

type Point = { date: string; value: number; pr?: boolean };

const W = 600;
const H = 200;
const PAD = { top: 16, right: 16, bottom: 26, left: 44 };

export function ProgressChart({
  title,
  unit,
  points,
}: {
  title: string;
  unit: string;
  points: Point[];
}) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [hover, setHover] = useState<number | null>(null);

  const xs = points.map((p) => new Date(p.date).getTime());
  const ys = points.map((p) => p.value);
  const xMin = Math.min(...xs);
  const xMax = Math.max(...xs);
  const yMinRaw = Math.min(...ys);
  const yMaxRaw = Math.max(...ys);
  const yPad = (yMaxRaw - yMinRaw || yMaxRaw || 1) * 0.12;
  const yMin = Math.max(0, yMinRaw - yPad);
  const yMax = yMaxRaw + yPad;

  const x = (t: number) =>
    xMax === xMin
      ? (PAD.left + W - PAD.right) / 2
      : PAD.left + ((t - xMin) / (xMax - xMin)) * (W - PAD.left - PAD.right);
  const y = (v: number) =>
    PAD.top + (1 - (v - yMin) / (yMax - yMin)) * (H - PAD.top - PAD.bottom);

  const path = points
    .map((p, i) => `${i === 0 ? "M" : "L"}${x(xs[i]).toFixed(1)},${y(p.value).toFixed(1)}`)
    .join(" ");

  const ticks = [yMinRaw, (yMinRaw + yMaxRaw) / 2, yMaxRaw].map((v) =>
    Math.round(v),
  );

  function onMove(e: React.PointerEvent<SVGSVGElement>) {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return;
    const px = ((e.clientX - rect.left) / rect.width) * W;
    let nearest = 0;
    let best = Infinity;
    xs.forEach((t, i) => {
      const d = Math.abs(x(t) - px);
      if (d < best) {
        best = d;
        nearest = i;
      }
    });
    setHover(nearest);
  }

  const h = hover !== null ? points[hover] : null;
  const last = points[points.length - 1];

  return (
    <figure className="rounded-xl border border-border bg-surface p-4">
      <figcaption className="flex items-baseline justify-between">
        <span className="font-mono text-xs uppercase tracking-widest text-muted">
          {title}
        </span>
        <span className="font-mono text-xs tabular-nums text-muted" aria-live="polite">
          {h ? (
            <>
              {new Date(h.date).toLocaleDateString("en-GB", {
                day: "numeric",
                month: "short",
              })}{" "}
              · <span className="text-fg">{h.value.toLocaleString()}</span> {unit}
              {h.pr && <span className="ml-1 text-amber">PR</span>}
            </>
          ) : (
            <>
              latest <span className="text-fg">{last.value.toLocaleString()}</span>{" "}
              {unit}
            </>
          )}
        </span>
      </figcaption>

      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        className="mt-2 w-full touch-none"
        role="img"
        aria-label={`${title} over ${points.length} sessions, latest ${last.value} ${unit}`}
        onPointerMove={onMove}
        onPointerLeave={() => setHover(null)}
      >
        {/* recessive gridlines + axis labels */}
        {ticks.map((v, i) => (
          <g key={i}>
            <line
              x1={PAD.left}
              x2={W - PAD.right}
              y1={y(v)}
              y2={y(v)}
              stroke="var(--color-border)"
              strokeWidth="1"
            />
            <text
              x={PAD.left - 8}
              y={y(v) + 3}
              textAnchor="end"
              fontSize="10"
              fill="var(--color-faint)"
              fontFamily="var(--font-mono)"
            >
              {v.toLocaleString()}
            </text>
          </g>
        ))}

        {/* first/last date labels */}
        <text x={PAD.left} y={H - 8} fontSize="10" fill="var(--color-faint)" fontFamily="var(--font-mono)">
          {fmtDate(points[0].date)}
        </text>
        {points.length > 1 && (
          <text x={W - PAD.right} y={H - 8} textAnchor="end" fontSize="10" fill="var(--color-faint)" fontFamily="var(--font-mono)">
            {fmtDate(last.date)}
          </text>
        )}

        {/* hover crosshair */}
        {h && (
          <line
            x1={x(new Date(h.date).getTime())}
            x2={x(new Date(h.date).getTime())}
            y1={PAD.top}
            y2={H - PAD.bottom}
            stroke="var(--color-border-strong)"
            strokeWidth="1"
          />
        )}

        {/* the line */}
        {points.length > 1 && (
          <path d={path} fill="none" stroke="var(--color-amber)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        )}

        {/* markers: PRs and endpoints always; all points get a hover target */}
        {points.map((p, i) => {
          const cx = x(xs[i]);
          const cy = y(p.value);
          const visible = p.pr || i === points.length - 1 || points.length <= 8;
          return (
            <g key={i}>
              {visible && (
                <circle
                  cx={cx}
                  cy={cy}
                  r={p.pr ? 4.5 : 3.5}
                  fill={p.pr ? "var(--color-amber)" : "var(--color-surface)"}
                  stroke="var(--color-amber)"
                  strokeWidth="2"
                />
              )}
              {hover === i && !visible && (
                <circle cx={cx} cy={cy} r={3.5} fill="var(--color-surface)" stroke="var(--color-amber)" strokeWidth="2" />
              )}
            </g>
          );
        })}
      </svg>
    </figure>
  );
}

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}
