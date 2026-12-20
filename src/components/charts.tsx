"use client";

import { useState } from "react";
import { formatMoney } from "@/lib/format";

export type WeekDayBar = {
  label: string;
  paid: number;
  unpaid: number;
  isToday?: boolean;
};

/** CSS bar chart: paid (green) under unpaid (amber) for each day of the week. */
export default function WeekChart({ days }: { days: WeekDayBar[] }) {
  const [active, setActive] = useState<number | null>(null);
  const max = Math.max(
    1,
    ...days.map((day) => Math.max(0, day.paid) + Math.max(0, day.unpaid)),
  );

  return (
    <div className="chart" role="group" aria-label="Income for each day this week">
      {days.map((day, index) => {
        const total = Math.max(0, day.paid) + Math.max(0, day.unpaid);
        const height = total > 0 ? Math.max(6, (total / max) * 100) : 0;
        const shown = active === index;
        return (
          <div
            key={day.label}
            className={`chart-col${day.isToday ? " is-today" : ""}${
              shown ? " is-active" : ""
            }`}
          >
            {shown ? (
              <div className="chart-tip" role="status">
                <span className="chart-tip-day">{day.isToday ? `${day.label} · today` : day.label}</span>
                <span>
                  <i className="chart-dot paid" /> Paid {formatMoney(day.paid)}
                </span>
                <span>
                  <i className="chart-dot unpaid" /> Unpaid {formatMoney(day.unpaid)}
                </span>
              </div>
            ) : null}
            <button
              type="button"
              className="chart-plot"
              onMouseEnter={() => setActive(index)}
              onMouseLeave={() => setActive(null)}
              onFocus={() => setActive(index)}
              onBlur={() => setActive(null)}
              aria-label={`${day.label}: paid ${formatMoney(day.paid)}, unpaid ${formatMoney(day.unpaid)}`}
            >
              {total > 0 ? (
                <div className="chart-stack" style={{ height: `${height}%` }}>
                  <span className="seg paid" style={{ flexGrow: Math.max(day.paid, 0) }} />
                  <span className="seg unpaid" style={{ flexGrow: Math.max(day.unpaid, 0) }} />
                </div>
              ) : (
                <div className="chart-zero" />
              )}
            </button>
            <span className="chart-amount">{total > 0 ? formatMoney(total) : "—"}</span>
            <span className="chart-day">{day.label}</span>
          </div>
        );
      })}
    </div>
  );
}

export type TrendPoint = { label: string; value: number };

/** Flat line chart of daily paid income. Hover or focus to read a day. */
export function TrendLine({ points }: { points: TrendPoint[] }) {
  const [active, setActive] = useState<number | null>(null);
  if (points.length < 2) {
    return <p className="trend-empty">Not enough paid bookings yet.</p>;
  }
  const width = 300;
  const height = 64;
  const pad = 5;
  const max = Math.max(1, ...points.map((point) => point.value));
  const step = (width - pad * 2) / (points.length - 1);
  const coords = points.map((point, index) => ({
    x: pad + index * step,
    y: height - pad - (Math.max(0, point.value) / max) * (height - pad * 2),
  }));
  const path = coords
    .map((coord, index) => `${index === 0 ? "M" : "L"}${coord.x.toFixed(1)} ${coord.y.toFixed(1)}`)
    .join(" ");
  const hitWidth = (width - pad * 2) / Math.max(1, points.length - 1);
  const activePoint = active !== null ? points[active] : null;

  return (
    <div className="trend">
      <div className="trend-caption" aria-live="polite">
        {activePoint ? (
          <>
            <strong>{activePoint.label}</strong> · {formatMoney(activePoint.value)} paid
          </>
        ) : (
          "Paid income, last 30 days"
        )}
      </div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="trend-svg"
        role="img"
        aria-label="Paid income for each of the last 30 days"
        onMouseLeave={() => setActive(null)}
      >
        <line
          x1={pad}
          y1={height - pad}
          x2={width - pad}
          y2={height - pad}
          className="trend-base"
        />
        <path d={path} className="trend-line" />
        {coords.map((coord, index) => (
          <g key={points[index].label}>
            {active === index ? (
              <circle cx={coord.x} cy={coord.y} r="3" className="trend-dot active" />
            ) : null}
            <rect
              x={coord.x - hitWidth / 2}
              y={0}
              width={hitWidth}
              height={height}
              className="trend-hit"
              tabIndex={0}
              role="button"
              aria-label={`${points[index].label}: ${formatMoney(points[index].value)} paid`}
              onMouseEnter={() => setActive(index)}
              onFocus={() => setActive(index)}
              onBlur={() => setActive(null)}
            />
          </g>
        ))}
      </svg>
    </div>
  );
}
